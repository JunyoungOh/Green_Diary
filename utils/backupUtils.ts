import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';
import { CapacitorZip } from '@capgo/capacitor-zip';
import { AppState } from '../types';

/**
 * Extracts filename from a file path or URI.
 * Handles both regular paths and file:// URIs with proper decoding.
 */
const extractFileName = (pathOrUri: string): string | null => {
  try {
    // Decode URI if needed
    let decoded = pathOrUri;
    if (pathOrUri.startsWith('file://')) {
      decoded = decodeURIComponent(pathOrUri.replace('file://', ''));
    }
    const parts = decoded.split('/');
    return parts[parts.length - 1] || null;
  } catch (e) {
    console.warn('Failed to extract filename from:', pathOrUri, e);
    return null;
  }
};

/**
 * Copies an image file by reading and writing its content.
 * This is more reliable than Filesystem.copy() on Android.
 */
const copyImageFile = async (
  sourceFileName: string,
  sourceDirectory: typeof Directory.Data,
  destPath: string,
  destDirectory: typeof Directory.Cache
): Promise<boolean> => {
  try {
    // Read file as base64 (no encoding = returns base64)
    const readResult = await Filesystem.readFile({
      path: sourceFileName,
      directory: sourceDirectory
    });

    // Write to destination as binary (base64 decoded)
    await Filesystem.writeFile({
      path: destPath,
      data: readResult.data as string,
      directory: destDirectory
      // No encoding = base64 string is decoded to binary
    });

    return true;
  } catch (error) {
    console.error(`Failed to copy image ${sourceFileName}:`, error);
    return false;
  }
};

/**
 * Creates a ZIP backup containing `data.json` and an `images/` folder.
 */
export const createBackupFile = async (
  state: AppState,
  zipFilename: string,
  onProgress?: (progress: number) => void
): Promise<string> => {
  if (!Capacitor.isNativePlatform()) {
    throw new Error('createBackupFile is only for native platforms');
  }

  const STAGING_DIR = 'backup_staging';
  const IMAGES_DIR = `${STAGING_DIR}/images`;

  try {
    // 1. Clean and Create Staging Directory
    try {
      await Filesystem.rmdir({
        path: STAGING_DIR,
        directory: Directory.Cache,
        recursive: true
      });
    } catch (e) {
      // Ignore if doesn't exist
    }

    await Filesystem.mkdir({
      path: IMAGES_DIR,
      directory: Directory.Cache,
      recursive: true
    });

    // 2. Prepare Data for JSON (Metadata only)
    const stateClone = JSON.parse(JSON.stringify(state)) as AppState;
    const totalEntries = stateClone.diaryEntries.length;

    // 3. Process Images: Copy files and update JSON references
    let processedCount = 0;
    let totalImages = 0;

    // First count total images for accurate progress
    for (const entry of stateClone.diaryEntries) {
      if (entry.images) totalImages += entry.images.length;
    }

    let processedImages = 0;

    for (let i = 0; i < totalEntries; i++) {
      const entry = stateClone.diaryEntries[i];
      if (entry.images && entry.images.length > 0) {
        const newImagePaths: string[] = [];

        for (const imgPath of entry.images) {
          if (!imgPath.startsWith('data:') && !imgPath.startsWith('http')) {
            try {
              const fileName = extractFileName(imgPath);
              if (fileName) {
                // Use our reliable copy method instead of Filesystem.copy
                const success = await copyImageFile(
                  fileName,
                  Directory.Data,
                  `${IMAGES_DIR}/${fileName}`,
                  Directory.Cache
                );
                
                if (success) {
                  newImagePaths.push(`images/${fileName}`);
                } else {
                  // If copy failed, include as base64 data directly in JSON
                  console.warn(`Image copy failed for ${fileName}, embedding as base64`);
                  try {
                    const readResult = await Filesystem.readFile({
                      path: fileName,
                      directory: Directory.Data
                    });
                    newImagePaths.push(`data:image/jpeg;base64,${readResult.data}`);
                  } catch (readErr) {
                    console.error('Failed to read image as fallback:', readErr);
                    newImagePaths.push(imgPath);
                  }
                }
              } else {
                newImagePaths.push(imgPath);
              }
            } catch (e) {
              console.warn(`Failed to process image ${imgPath} for backup`, e);
              newImagePaths.push(imgPath);
            }
          } else {
            // For base64 or http images, keep as is
            newImagePaths.push(imgPath);
          }

          processedImages++;
          if (onProgress && totalImages > 0) {
            onProgress(Math.round((processedImages / totalImages) * 80));
          }
        }
        entry.images = newImagePaths;
      }

      // Clear thumbnails from backup (they will be regenerated)
      if (entry.thumbnail) {
        delete entry.thumbnail;
      }

      processedCount++;
    }

    if (onProgress) onProgress(85);

    // 4. Write data.json
    const backupData = {
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      data: stateClone
    };

    await Filesystem.writeFile({
      path: `${STAGING_DIR}/data.json`,
      data: JSON.stringify(backupData),
      directory: Directory.Cache,
      encoding: Encoding.UTF8
    });

    if (onProgress) onProgress(90);

    // 5. Zip the Staging Directory
    const stagingUriResult = await Filesystem.getUri({
      path: STAGING_DIR,
      directory: Directory.Cache
    });

    const cacheDirUri = await Filesystem.getUri({
        path: '',
        directory: Directory.Cache
    });

    // Decode URI components to handle spaces/special chars in paths
    // Filesystem.getUri returns file://... encoded string
    const stagingPath = decodeURIComponent(stagingUriResult.uri.replace('file://', ''));
    const cachePath = decodeURIComponent(cacheDirUri.uri.replace('file://', ''));
    const destPath = `${cachePath}/${zipFilename}`;

    await CapacitorZip.zip({
      source: stagingPath,
      destination: destPath
    });

    if (onProgress) onProgress(100);

    // 6. Clean up Staging
    try {
      await Filesystem.rmdir({
        path: STAGING_DIR,
        directory: Directory.Cache,
        recursive: true
      });
    } catch (e) {
      console.warn('Failed to clean up staging dir', e);
    }

    return `file://${destPath}`;

  } catch (error) {
    console.error('ZIP Backup failed:', error);
    throw error;
  }
};

/**
 * Copies an image file from cache to data directory.
 * Uses read/write approach for reliability on Android.
 */
const restoreImageFile = async (
  sourcePath: string,
  sourceDirectory: typeof Directory.Cache,
  destFileName: string,
  destDirectory: typeof Directory.Data
): Promise<string | null> => {
  try {
    // Read the image file as base64
    const readResult = await Filesystem.readFile({
      path: sourcePath,
      directory: sourceDirectory
      // No encoding = returns base64 string of binary content
    });

    // Try to delete existing file first (ignore errors)
    try {
      await Filesystem.deleteFile({
        path: destFileName,
        directory: destDirectory
      });
    } catch (e) {
      // Ignore - file might not exist
    }

    // Write to destination
    const writeResult = await Filesystem.writeFile({
      path: destFileName,
      data: readResult.data as string,
      directory: destDirectory
      // No encoding = base64 is decoded to binary
    });

    return writeResult.uri;
  } catch (error) {
    console.error(`Failed to restore image ${sourcePath} to ${destFileName}:`, error);
    return null;
  }
};

/**
 * Restore from a ZIP backup.
 * @param zipFilePath Full URI to the zip file
 */
export const restoreBackupFile = async (
  zipFilePath: string
): Promise<{ success: boolean; message: string; data?: any }> => {
  if (!Capacitor.isNativePlatform()) {
    return { success: false, message: 'Native platform required' };
  }

  const UNZIP_DIR = 'backup_restore_temp';

  try {
    // 1. Clean Restore Temp Dir
    try {
        await Filesystem.rmdir({
            path: UNZIP_DIR,
            directory: Directory.Cache,
            recursive: true
        });
    } catch (e) {
      // Ignore if doesn't exist
    }

    await Filesystem.mkdir({
        path: UNZIP_DIR,
        directory: Directory.Cache,
        recursive: true
    });

    // 2. Prepare paths and Validate
    const cacheDirUri = await Filesystem.getUri({ path: '', directory: Directory.Cache });

    // Decode paths to handle spaces or special characters correctly
    const cachePath = decodeURIComponent(cacheDirUri.uri.replace('file://', ''));
    const destPath = `${cachePath}/${UNZIP_DIR}`;

    const rawSourcePath = zipFilePath.startsWith('file://') ? zipFilePath.replace('file://', '') : zipFilePath;
    const sourcePath = decodeURIComponent(rawSourcePath);

    console.log(`[Restore] Unzipping from: ${sourcePath} to ${destPath}`);

    // 3. Unzip
    try {
        await CapacitorZip.unZip({
            source: sourcePath,
            destination: destPath
        });
        console.log('[Restore] Unzip completed successfully');
    } catch (unzipError: any) {
        console.error('Unzip failed:', unzipError);
        return {
            success: false,
            message: `Failed to unzip backup file. Please ensure the file is valid. (${unzipError.message || unzipError})`
        };
    }

    // 4. Find data.json (Recursively)
    const findDataFile = async (currentPath: string, depth: number): Promise<string | null> => {
        if (depth > 3) return null;

        try {
            const res = await Filesystem.readdir({ path: currentPath, directory: Directory.Cache });
            console.log(`[Restore] Scanning ${currentPath}, files:`, res.files.map((f: any) => f.name || f));

            const hasData = res.files.some((f: any) => {
              const name = typeof f === 'string' ? f : f.name;
              return name === 'data.json';
            });
            
            if (hasData) {
                return currentPath;
            }

            for (const file of res.files) {
                const fileName = typeof file === 'string' ? file : file.name;
                const fileType = typeof file === 'string' ? 'directory' : file.type;

                if (fileType === 'directory') {
                    const found = await findDataFile(`${currentPath}/${fileName}`, depth + 1);
                    if (found) return found;
                }
            }
        } catch (e) {
            console.warn(`Failed to read dir ${currentPath}`, e);
        }
        return null;
    };

    const backupRootPath = await findDataFile(UNZIP_DIR, 0);

    if (!backupRootPath) {
         console.error('[Restore] data.json not found in extracted archive');
         return { success: false, message: 'Invalid backup format: data.json not found' };
    }

    console.log(`[Restore] Found backup root at: ${backupRootPath}`);

    // Read data.json
    const readFile = await Filesystem.readFile({
        path: `${backupRootPath}/data.json`,
        directory: Directory.Cache,
        encoding: Encoding.UTF8
    });

    let backupData;
    try {
      backupData = JSON.parse(readFile.data as string);
    } catch (parseError) {
      console.error('[Restore] Failed to parse data.json:', parseError);
      return { success: false, message: 'Invalid backup format: data.json is corrupted' };
    }

    if (!backupData || !backupData.data) {
        return { success: false, message: 'Invalid backup format: missing data' };
    }

    const appState = backupData.data as AppState;
    console.log(`[Restore] Loaded ${appState.diaryEntries?.length || 0} diary entries`);

    // 5. Restore Images
    const dataDirUri = await Filesystem.getUri({ path: '', directory: Directory.Data });
    const dataDirBase = dataDirUri.uri;

    let restoredImages = 0;
    let failedImages = 0;

    if (appState.diaryEntries) {
        for (const entry of appState.diaryEntries) {
            // Clear thumbnails - they will be regenerated
            if (entry.thumbnail) {
                delete entry.thumbnail;
            }

            if (entry.images && entry.images.length > 0) {
                const newPaths: string[] = [];
                
                for (const imgRef of entry.images) {
                    // Handle images/ prefix (files from ZIP)
                    if (imgRef.startsWith('images/')) {
                        const fileName = imgRef.split('/').pop();
                        if (!fileName) {
                            console.warn('[Restore] Could not extract filename from:', imgRef);
                            failedImages++;
                            continue;
                        }

                        const sourceImgPath = `${backupRootPath}/${imgRef}`;
                        
                        // Use our reliable restore method
                        const restoredUri = await restoreImageFile(
                          sourceImgPath,
                          Directory.Cache,
                          fileName,
                          Directory.Data
                        );

                        if (restoredUri) {
                            newPaths.push(restoredUri);
                            restoredImages++;
                        } else {
                            console.warn(`[Restore] Failed to restore image: ${imgRef}`);
                            failedImages++;
                            // Don't add to newPaths - image is lost
                        }
                    } else if (imgRef.startsWith('data:')) {
                        // Base64 embedded image - save to filesystem
                        try {
                            const fileName = `img_${Date.now()}_${Math.random().toString(36).substr(2, 9)}.jpeg`;
                            const dataToWrite = imgRef.includes(',') ? imgRef.split(',')[1] : imgRef;
                            
                            const writeResult = await Filesystem.writeFile({
                                path: fileName,
                                data: dataToWrite,
                                directory: Directory.Data
                            });
                            
                            newPaths.push(writeResult.uri);
                            restoredImages++;
                        } catch (e) {
                            console.warn('[Restore] Failed to save base64 image:', e);
                            failedImages++;
                        }
                    } else if (imgRef.startsWith('http')) {
                        // HTTP URLs - keep as is
                        newPaths.push(imgRef);
                    } else {
                        // Unknown format - skip
                        console.warn('[Restore] Unknown image format:', imgRef);
                        failedImages++;
                    }
                }
                
                entry.images = newPaths;
            }
        }
    }

    console.log(`[Restore] Images restored: ${restoredImages}, failed: ${failedImages}`);

    // 6. Cleanup
    try {
        await Filesystem.rmdir({
            path: UNZIP_DIR,
            directory: Directory.Cache,
            recursive: true
        });
    } catch (e) {
      console.warn('[Restore] Failed to cleanup temp directory:', e);
    }

    const message = failedImages > 0 
        ? `Backup restored with ${failedImages} image(s) failed to recover`
        : 'Backup restored successfully';

    return { success: true, message, data: backupData };

  } catch (error) {
    console.error('ZIP Restore failed:', error);
    return { success: false, message: 'Failed to restore backup: ' + (error as any).message };
  }
};
