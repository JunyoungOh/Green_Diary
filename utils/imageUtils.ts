import { Filesystem, Directory } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';

/**
 * Saves a base64 image string to the filesystem (on native) or returns it as is (on web).
 * Returns the file URI if saved to filesystem, or the original base64 string.
 */
export const saveImageToFilesystem = async (base64Data: string): Promise<string> => {
  if (!Capacitor.isNativePlatform()) {
    return base64Data;
  }

  // Generate a unique filename
  const fileName = `img_${Date.now()}_${Math.random().toString(36).substr(2, 9)}.jpeg`;

  try {
    // If base64Data contains the prefix (data:image/jpeg;base64,), strip it for writing
    const dataToWrite = base64Data.includes(',')
      ? base64Data.split(',')[1]
      : base64Data;

    const result = await Filesystem.writeFile({
      path: fileName,
      data: dataToWrite,
      directory: Directory.Data,
      recursive: true
    });

    // Return the full URI to the file
    return result.uri;
  } catch (e) {
    console.error('Error saving image to filesystem:', e);
    // Fallback: return the original base64 string so the app doesn't break immediately
    return base64Data;
  }
};

/**
 * Converts a stored image path (file URI) or base64 string into a source URL usable by <img> tags.
 */
export const getImageSrc = (pathOrBase64: string): string => {
  if (!pathOrBase64) return '';

  // If it's already a data URL or http URL, return as is
  if (pathOrBase64.startsWith('data:') || pathOrBase64.startsWith('http')) {
    return pathOrBase64;
  }

  // If it's a native file URI, convert it for WebView
  if (Capacitor.isNativePlatform()) {
    return Capacitor.convertFileSrc(pathOrBase64);
  }

  // Fallback for web (though web shouldn't have file paths usually with this logic)
  return pathOrBase64;
};
