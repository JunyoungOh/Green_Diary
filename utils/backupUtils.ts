import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';
import { AppState } from '../types';
import { readImageFromFilesystem } from './imageUtils';

export const createBackupFile = async (
  state: AppState,
  filename: string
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

  // 3. Process and Append Diary Entries One by One
  for (let i = 0; i < state.diaryEntries.length; i++) {
    const entry = state.diaryEntries[i];

    // Deep clone the entry to modify images without affecting state
    const processedEntry = JSON.parse(JSON.stringify(entry));

    // Convert images to Base64
    if (processedEntry.images && processedEntry.images.length > 0) {
      const newImages: string[] = [];
      for (const img of processedEntry.images) {
        // If it's a file path (not base64/http), read it
        if (!img.startsWith('data:') && !img.startsWith('http')) {
          try {
            const base64 = await readImageFromFilesystem(img);
            newImages.push(base64 || img);
          } catch (e) {
            console.warn(`Failed to read image ${img} for backup`, e);
            newImages.push(img); // Keep path if read fails
          }
        } else {
          newImages.push(img);
        }
      }
      processedEntry.images = newImages;
    }

    // Convert entry to JSON string
    let entryString = JSON.stringify(processedEntry);

    // Add comma if not the first entry
    if (i > 0) {
      entryString = ',' + entryString;
    }

    // Append to file
    await Filesystem.appendFile({
      path: filename,
      data: entryString,
      directory: Directory.Cache,
      encoding: Encoding.UTF8
    });
  }

  // 4. Close the JSON Structure
  // We opened `,"diaryEntries":[` so we need to close with `]}}` (closing array, then closing data obj, then closing root obj)
  await Filesystem.appendFile({
    path: filename,
    data: ']}}',
    directory: Directory.Cache,
    encoding: Encoding.UTF8
  });

  // 5. Get and Return the File URI
  const result = await Filesystem.getUri({
    path: filename,
    directory: Directory.Cache
  });

  return result.uri;
};
