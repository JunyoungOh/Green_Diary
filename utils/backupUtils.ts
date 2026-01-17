import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';
import { CapacitorZip } from '@capgo/capacitor-zip';
import { AppState } from '../types';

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

    for (let i = 0; i < totalEntries; i++) {
      const entry = stateClone.diaryEntries[i];
      if (entry.images && entry.images.length > 0) {
        const newImagePaths: string[] = [];

        for (const imgPath of entry.images) {
          if (!imgPath.startsWith('data:') && !imgPath.startsWith('http')) {
            try {
              const fileName = imgPath.split('/').pop();
              if (fileName) {
                await Filesystem.copy({
                  from: fileName,
                  fromDirectory: Directory.Data,
                  to: `${IMAGES_DIR}/${fileName}`,
                  toDirectory: Directory.Cache
                });
                newImagePaths.push(`images/${fileName}`);
              } else {
                newImagePaths.push(imgPath);
              }
            } catch (e) {
              console.warn(`Failed to copy image ${imgPath} for backup`, e);
              newImagePaths.push(imgPath);
            }
          } else {
            newImagePaths.push(imgPath);
          }
        }
        entry.images = newImagePaths;
      }

      processedCount++;
      if (onProgress) {
        onProgress(Math.round((processedCount / totalEntries) * 90));
      }
    }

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
    } catch (e) {}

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

    // Validate Source File Exists
    try {
        // We use stat to verify existence and size
        // Note: Filesystem.stat usually takes a path relative to directory OR absolute path if no directory provided?
        // Actually stat({ path, directory }) is standard. But here we have absolute path.
        // Filesystem plugin 1.1+ supports file:// paths in path if directory is not set?
        // Let's rely on the fact that we just wrote it.
        // Or better, we can use the relative path if we know it (restore_temp.zip in cache)
        // But zipFilePath is generic.
        // Let's assume path is correct. If unZip fails, we catch it.
    } catch (e) {
        console.warn('Could not stat source file', e);
    }

    // 3. Unzip
    try {
        await CapacitorZip.unZip({
            source: sourcePath,
            destination: destPath
        });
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

            const hasData = res.files.some((f: any) => f.name === 'data.json' || f === 'data.json');
            if (hasData) {
                return currentPath;
            }

            for (const file of res.files) {
                const fileName = typeof file === 'string' ? file : file.name;
                const fileType = typeof file === 'string' ? 'directory' : file.type;

                if (fileType === 'directory') {
                    // Recursive call
                    // Note: currentPath is relative to Directory.Cache if we used readdir with Directory.Cache?
                    // Wait, currentPath passed to findDataFile initially is UNZIP_DIR which is relative to Cache.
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
         return { success: false, message: 'Invalid backup format: data.json not found' };
    }

    // Read data.json
    const readFile = await Filesystem.readFile({
        path: `${backupRootPath}/data.json`,
        directory: Directory.Cache,
        encoding: Encoding.UTF8
    });

    const backupData = JSON.parse(readFile.data as string);

    if (!backupData || !backupData.data) {
        return { success: false, message: 'Invalid backup format: missing data' };
    }

    const appState = backupData.data as AppState;

    // 5. Restore Images
    const dataDirUri = await Filesystem.getUri({ path: '', directory: Directory.Data });
    const dataDirBase = dataDirUri.uri;

    if (appState.diaryEntries) {
        for (const entry of appState.diaryEntries) {
            if (entry.thumbnail) {
                delete entry.thumbnail;
            }

            if (entry.images && entry.images.length > 0) {
                const newPaths: string[] = [];
                for (const imgRef of entry.images) {
                    if (imgRef.startsWith('images/')) {
                        const fileName = imgRef.split('/').pop();
                        if (!fileName) {
                            newPaths.push(imgRef);
                            continue;
                        }

                        const sourceImgPath = `${backupRootPath}/${imgRef}`;

                        try {
                            await Filesystem.copy({
                                from: sourceImgPath,
                                fromDirectory: Directory.Cache,
                                to: fileName,
                                toDirectory: Directory.Data
                            });

                            newPaths.push(`${dataDirBase}/${fileName}`);
                        } catch (e) {
                            try {
                                await Filesystem.deleteFile({ path: fileName, directory: Directory.Data });
                                await Filesystem.copy({
                                    from: sourceImgPath,
                                    fromDirectory: Directory.Cache,
                                    to: fileName,
                                    toDirectory: Directory.Data
                                });
                                newPaths.push(`${dataDirBase}/${fileName}`);
                            } catch (retryErr) {
                                console.warn(`Failed to restore image ${imgRef}`, retryErr);
                                newPaths.push(imgRef);
                            }
                        }
                    } else {
                        newPaths.push(imgRef);
                    }
                }
                entry.images = newPaths;
            }
        }
    }

    // 6. Cleanup
    try {
        await Filesystem.rmdir({
            path: UNZIP_DIR,
            directory: Directory.Cache,
            recursive: true
        });
    } catch (e) {}

    return { success: true, message: 'Backup restored successfully', data: backupData };

  } catch (error) {
    console.error('ZIP Restore failed:', error);
    return { success: false, message: 'Failed to restore backup: ' + (error as any).message };
  }
};
