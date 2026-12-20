/**
 * Optimizes an image (File, Blob, or base64 data URL) by resizing and compressing it.
 * This shrinks camera/phone photos from 4-10MB down to ~80-150KB without visible quality loss,
 * preventing browser localStorage QuotaExceededError and huge memory footprints.
 */
export async function optimizeImage(
  source: File | Blob | string,
  maxWidth = 800,
  maxHeight = 800,
  quality = 0.85
): Promise<string> {
  // If it's already a tiny string and not an image data URL, return as is
  if (typeof source === 'string') {
    if (source.length < 30000 && !source.startsWith('data:image')) {
      return source;
    }
  }

  return new Promise((resolve, reject) => {
    let objectUrl = '';
    const img = new Image();
    img.crossOrigin = 'anonymous';

    const cleanUp = () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };

    if (typeof source === 'string') {
      img.src = source;
    } else {
      objectUrl = URL.createObjectURL(source);
      img.src = objectUrl;
    }

    img.onload = () => {
      let { width, height } = img;

      // Calculate scaled dimensions while preserving aspect ratio
      if (width > maxWidth || height > maxHeight) {
        if (width / maxWidth > height / maxHeight) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        } else {
          width = Math.round((width * maxHeight) / height);
          height = maxHeight;
        }
      }

      // Ensure minimum non-zero dimensions
      width = Math.max(1, width);
      height = Math.max(1, height);

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        cleanUp();
        if (typeof source === 'string') return resolve(source);
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(source);
        return;
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, width, height);

      // Check if original was PNG or has alpha
      const isPng =
        (typeof source !== 'string' && source.type.includes('png')) ||
        (typeof source === 'string' && source.startsWith('data:image/png'));

      const format = isPng ? 'image/png' : 'image/webp';
      let dataUrl: string;

      try {
        dataUrl = canvas.toDataURL(format, quality);
      } catch {
        dataUrl = canvas.toDataURL('image/jpeg', quality);
      }

      cleanUp();
      resolve(dataUrl);
    };

    img.onerror = () => {
      cleanUp();
      if (typeof source === 'string') return resolve(source);
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(source);
    };
  });
}
