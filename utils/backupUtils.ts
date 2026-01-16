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
    // We clone the state and modify image paths to be relative filenames (e.g., "img_123.jpg")
    // instead of full paths or base64.
    const stateClone = JSON.parse(JSON.stringify(state)) as AppState;
    const totalEntries = stateClone.diaryEntries.length;

    // 3. Process Images: Copy files and update JSON references
    let processedCount = 0;

    // We also need to report progress. Since file copying is the heavy part, we track it.
    // Total operations estimate: entries with images.
    // Let's count total images first for accurate progress?
    // Or just update per entry. Per entry is easier.

    for (let i = 0; i < totalEntries; i++) {
      const entry = stateClone.diaryEntries[i];
      if (entry.images && entry.images.length > 0) {
        const newImagePaths: string[] = [];

        for (const imgPath of entry.images) {
          // If it's a native file URI
          if (!imgPath.startsWith('data:') && !imgPath.startsWith('http')) {
            try {
              // Extract filename
              const fileName = imgPath.split('/').pop();
              if (fileName) {
                // Copy file from Data/fileName to Cache/backup_staging/images/fileName
                await Filesystem.copy({
                  from: fileName,
                  fromDirectory: Directory.Data,
                  to: `${IMAGES_DIR}/${fileName}`,
                  toDirectory: Directory.Cache
                });
                newImagePaths.push(`images/${fileName}`);
              } else {
                newImagePaths.push(imgPath); // Keep original if filename invalid
              }
            } catch (e) {
              console.warn(`Failed to copy image ${imgPath} for backup`, e);
              newImagePaths.push(imgPath);
            }
          } else {
            // It's base64 or http, we can't easily save as file without more work.
            // For now, keep as is (Base64 will bloat JSON, but user said mostly native files).
            // Ideal: Convert Base64 to file.
            newImagePaths.push(imgPath);
          }
        }
        entry.images = newImagePaths;
      }

      processedCount++;
      if (onProgress) {
        // 90% allocated to preparation/copying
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
    // Source: Cache/backup_staging
    // Dest: Cache/zipFilename
    // We need absolute paths for the Zip plugin usually, or at least consistent ones.
    // Filesystem.getUri returns file:// path.
    const stagingUriResult = await Filesystem.getUri({
      path: STAGING_DIR,
      directory: Directory.Cache
    });

    // We need to create the destination folder path? No, Zip plugin creates file.
    // But let's ensure we have a path for destination.
    // We can write a dummy file to get the destination directory URI if needed, but
    // let's try passing the parent dir + filename.
    // Actually, Zip.zip expects `destination` to be a path, likely absolute.

    // Let's get Cache dir URI
    const cacheDirUri = await Filesystem.getUri({
        path: '',
        directory: Directory.Cache
    });

    const sourcePath = stagingUriResult.uri.replace('file://', '');
    const destPath = `${cacheDirUri.uri.replace('file://', '')}/${zipFilename}`;

    await CapacitorZip.zip({
      source: sourcePath,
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

    // 2. Get Absolute Paths
    const cacheDirUri = await Filesystem.getUri({ path: '', directory: Directory.Cache });
    const destPath = `${cacheDirUri.uri.replace('file://', '')}/${UNZIP_DIR}`;
    const sourcePath = zipFilePath.startsWith('file://') ? zipFilePath.replace('file://', '') : zipFilePath;

    // 3. Unzip
    await CapacitorZip.unZip({
        source: sourcePath,
        destination: destPath
    });

    // 4. Find data.json (handle nested folders)
    let backupRootPath = UNZIP_DIR;
    let dataJsonFound = false;

    // Check root first
    const dirContents = await Filesystem.readdir({ path: UNZIP_DIR, directory: Directory.Cache });
    if (dirContents.files.some((f: any) => f.name === 'data.json')) {
        dataJsonFound = true;
    } else {
        // Check subdirectories (one level deep)
        for (const file of dirContents.files) {
            if (file.type === 'directory') {
                const subPath = `${UNZIP_DIR}/${file.name}`;
                const subContents = await Filesystem.readdir({ path: subPath, directory: Directory.Cache });
                if (subContents.files.some((f: any) => f.name === 'data.json')) {
                    backupRootPath = subPath;
                    dataJsonFound = true;
                    break;
                }
            }
        }
    }

    if (!dataJsonFound) {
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
    const dataDirBase = dataDirUri.uri; // file:///.../files/

    // Process Diary Entries
    for (const entry of appState.diaryEntries) {
        if (entry.images && entry.images.length > 0) {
            const newPaths: string[] = [];
            for (const imgRef of entry.images) {
                if (imgRef.startsWith('images/')) {
                    const fileName = imgRef.split('/').pop();
                    if (!fileName) {
                        newPaths.push(imgRef);
                        continue;
                    }

                    // Use discovered root path
                    const sourceImgPath = `${backupRootPath}/${imgRef}`;

                    // Move to Data
                    try {
                        await Filesystem.copy({
                            from: sourceImgPath,
                            fromDirectory: Directory.Cache,
                            to: fileName,
                            toDirectory: Directory.Data
                        });

                        // Construct the new full URI for the app to use
                        newPaths.push(`${dataDirBase}/${fileName}`);
                    } catch (e) {
                        console.warn(`Failed to restore image ${imgRef} from ${sourceImgPath}`, e);
                        // If strict, we might fail here, but best effort:
                        newPaths.push(imgRef);
                    }
                } else {
                    newPaths.push(imgRef);
                }
            }
            entry.images = newPaths;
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
