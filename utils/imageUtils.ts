import { Filesystem, Directory } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource, Photo } from '@capacitor/camera';

/**
 * Captures a photo using the device camera.
 */
export const takePhoto = async (): Promise<string | undefined> => {
  try {
    const photo = await Camera.getPhoto({
      quality: 90,
      allowEditing: false,
      resultType: CameraResultType.Base64,
      source: CameraSource.Camera
    });

    if (photo.base64String) {
      return `data:image/${photo.format};base64,${photo.base64String}`;
    }
  } catch (e) {
    console.error('Camera cancelled or failed', e);
  }
  return undefined;
};

/**
 * Picks images from the device gallery.
 * Returns an array of base64 strings.
 */
export const pickImages = async (): Promise<string[]> => {
  try {
    const result = await Camera.pickImages({
      quality: 90,
      limit: 10, // Reasonable limit
    });

    const images: string[] = [];
    // Convert photos to base64 if possible, but pickImages returns paths/webPath usually.
    // We need to read them.
    // Actually, pickImages returns GalleryPhotos which have webPath.
    // On Native, we can read the file. On Web, we fetch the blob.

    for (const photo of result.photos) {
      // Unified approach: Use webPath to fetch the file content
      // This works on both Web and Native (via Capacitor's local server/bridge)
      // and avoids permission/path issues with direct filesystem access on Android
      if (photo.webPath) {
        try {
          const response = await fetch(photo.webPath);
          const blob = await response.blob();
          const base64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
              if (typeof reader.result === 'string') {
                resolve(reader.result);
              } else {
                reject(new Error('Failed to convert blob to base64'));
              }
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
          images.push(base64);
        } catch (err) {
          console.error('Error processing picked image:', err);
        }
      }
    }
    return images;
  } catch (e) {
    console.error('Gallery pick cancelled or failed', e);
    return [];
  }
};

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

/**
 * Compresses a base64 image using HTML Canvas.
 * @param base64 The original base64 string
 * @param quality Quality from 0 to 1 (default 0.7)
 * @param maxWidth Max width of the image (default 1280)
 */
export const compressImage = async (base64: string, quality = 0.7, maxWidth = 1280): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.src = base64;
    img.onload = () => {
      let width = img.width;
      let height = img.height;

      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(base64); // Fail gracefully
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);

      // Determine format from base64 string or default to jpeg
      let mimeType = 'image/jpeg';
      if (base64.startsWith('data:image/png')) {
        mimeType = 'image/png';
      } else if (base64.startsWith('data:image/webp')) {
        mimeType = 'image/webp';
      }

      // If PNG, quality argument might not work in all browsers but we pass it anyway
      resolve(canvas.toDataURL(mimeType, quality));
    };
    img.onerror = (e) => {
      console.error('Image compression error:', e);
      resolve(base64); // Return original on error
    };
  });
};

/**
 * Deletes an image from the filesystem if it exists.
 * @param pathOrBase64 The path (URI) or base64 string of the image.
 */
export const deleteImageFromFilesystem = async (pathOrBase64: string): Promise<void> => {
  if (!Capacitor.isNativePlatform()) return;

  // If it's a base64 string or http URL, do nothing (not a local file we manage)
  if (pathOrBase64.startsWith('data:') || pathOrBase64.startsWith('http')) {
    return;
  }

  try {
    // Extract filename from path if necessary, but Filesystem usually expects path relative to directory or full URI
    // Our saveImageToFilesystem returns the full URI.
    // However, Filesystem.deleteFile expects a path relative to the Directory option OR a full file:// URI if no directory is specified?
    // According to Capacitor docs: "path: The path to the file or directory. If directory is not specified, path is assumed to be an absolute path."
    // But Android generally requires Directory option or careful path handling.

    // In saveImageToFilesystem we used Directory.Data.
    // The returned URI is typically file:///.../files/...

    // Let's try to extract the filename which we generated.
    const pathParts = pathOrBase64.split('/');
    const fileName = pathParts[pathParts.length - 1];

    if (!fileName) return;

    await Filesystem.deleteFile({
      path: fileName,
      directory: Directory.Data
    });
    console.log('Deleted image:', fileName);
  } catch (e) {
    console.error('Error deleting image from filesystem:', e);
  }
};

/**
 * Reads an image from the filesystem and returns it as a base64 string.
 * @param path The file URI of the image.
 */
export const readImageFromFilesystem = async (path: string): Promise<string | null> => {
  if (!Capacitor.isNativePlatform()) {
    return null; // Should not happen on web if logic is correct
  }

  try {
    // Extract filename from path, handling URL encoding
    let decoded = path;
    if (path.startsWith('file://')) {
      decoded = decodeURIComponent(path.replace('file://', ''));
    }
    const pathParts = decoded.split('/');
    const fileName = pathParts[pathParts.length - 1];

    if (!fileName) return null;

    const readFile = await Filesystem.readFile({
      path: fileName,
      directory: Directory.Data
      // No encoding = returns base64 string
    });

    // Detect MIME type from filename extension
    let mimeType = 'image/jpeg';
    const lowerName = fileName.toLowerCase();
    if (lowerName.endsWith('.png')) {
      mimeType = 'image/png';
    } else if (lowerName.endsWith('.gif')) {
      mimeType = 'image/gif';
    } else if (lowerName.endsWith('.webp')) {
      mimeType = 'image/webp';
    }

    return `data:${mimeType};base64,${readFile.data}`;
  } catch (e) {
    console.error('Error reading image from filesystem:', e);
    return null;
  }
};

/**
 * Creates a thumbnail from a base64 string or existing file path.
 * Saves it to the filesystem (on native) and returns the new URI.
 * @param pathOrBase64 Base64 string or file URI
 */
export const createThumbnail = async (pathOrBase64: string): Promise<string> => {
  try {
    let base64 = pathOrBase64;

    // If it's a file URI (native), read it first
    if (Capacitor.isNativePlatform() && !pathOrBase64.startsWith('data:')) {
      const read = await readImageFromFilesystem(pathOrBase64);
      if (!read) {
        console.warn('Failed to read image for thumbnail generation');
        return pathOrBase64; // Fallback
      }
      base64 = read;
    }

    // Compress to a small size (e.g., 150px width, low quality)
    const thumbBase64 = await compressImage(base64, 0.5, 150);

    // Save to filesystem (native) or return base64 (web)
    return await saveImageToFilesystem(thumbBase64);
  } catch (e) {
    console.error('Error creating thumbnail:', e);
    return pathOrBase64; // Fallback to original
  }
};
