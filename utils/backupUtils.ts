import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';
import { AppState } from '../types';
import { readImageFromFilesystem } from './imageUtils';

// Helper to append text to file with reduced boilerplate
const appendToFile = async (path: string, data: string) => {
  await Filesystem.appendFile({
    path,
    data,
    directory: Directory.Cache,
    encoding: Encoding.UTF8
  });
};

export const createBackupFile = async (
  state: AppState,
  filename: string,
  onProgress?: (progress: number) => void
): Promise<string> => {
  if (!Capacitor.isNativePlatform()) {
    throw new Error('createBackupFile is only for native platforms');
  }

  // 1. Prepare Header
  // We manually construct the JSON structure to avoid loading all images into memory at once.
  // Structure: { "version": "...", "exportedAt": "...", "data": { "scheduleEvents": [...], "notes": [...], "userProfile": {...}, "diaryEntries": [ ... ] } }

  const headerObj = {
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    data: {
      scheduleEvents: state.scheduleEvents,
      notes: state.notes,
      userProfile: state.userProfile
      // diaryEntries will be appended manually
    }
  };

  // Convert header to string
  // headerString will look like {"version":"...","data":{"scheduleEvents":[...],"notes":[...],"userProfile":{...}}}
  const headerString = JSON.stringify(headerObj);

  // We need to inject "diaryEntries": [ inside the "data" object.
  // The headerString ends with `}}`. We remove the last `}}` to keep "data" open.
  const startContent = headerString.slice(0, -2) + ',"diaryEntries":[';

  // 2. Write Initial Content (Overwrite existing file)
  // We use Cache directory as a temporary staging area before sharing
  await Filesystem.writeFile({
    path: filename,
    data: startContent,
    directory: Directory.Cache,
    encoding: Encoding.UTF8,
    recursive: true
  });

  const totalEntries = state.diaryEntries.length;

  // 3. Process and Append Diary Entries One by One
  for (let i = 0; i < totalEntries; i++) {
    const entry = state.diaryEntries[i];

    // Add comma separator if not the first entry
    if (i > 0) {
      await appendToFile(filename, ',');
    }

    // Split entry into metadata and images to stream images efficiently.
    const { images, ...metadata } = entry;

    // Serialize metadata (e.g. {"id":"...", "content":"..."})
    let metadataString = JSON.stringify(metadata);

    // We want to insert images at the end of this object.
    // metadataString ends with `}`. We remove it to append the images array.
    metadataString = metadataString.slice(0, -1);

    // Append metadata and start of images array
    await appendToFile(filename, metadataString + ',"images":[');

    // Stream Images
    if (images && images.length > 0) {
      for (let j = 0; j < images.length; j++) {
        const img = images[j];
        let base64 = img;

        // If it's a file path (not base64/http), read it from filesystem
        if (!img.startsWith('data:') && !img.startsWith('http')) {
          try {
            const read = await readImageFromFilesystem(img);
            if (read) base64 = read;
          } catch (e) {
            console.warn(`Failed to read image ${img} for backup`, e);
          }
        }

        // Add comma if not the first image
        if (j > 0) {
          await appendToFile(filename, ',');
        }

        // Write the image string.
        await appendToFile(filename, JSON.stringify(base64));
      }
    }

    // Close images array and entry object
    await appendToFile(filename, ']}');

    // Report Progress
    if (onProgress) {
      const percent = Math.round(((i + 1) / totalEntries) * 100);
      onProgress(percent);
    }
  }

  // 4. Close the JSON Structure
  // We opened `,"diaryEntries":[` so we need to close with `]}}` (closing array, then closing data obj, then closing root obj)
  await appendToFile(filename, ']}}');

  // 5. Get and Return the File URI
  const result = await Filesystem.getUri({
    path: filename,
    directory: Directory.Cache
  });

  return result.uri;
};
