/**
 * Compresses a base64 image string to ensure it fits within Firestore's 1MB limit.
 * @param base64Str The source base64 string (usually PNG from Gemini)
 * @param maxWidth Maximum width for the compressed image
 * @param quality JPEG quality (0 to 1)
 */
export async function compressBase64Image(base64Str: string, maxWidth = 768, quality = 0.6): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;

      // Calculate new dimensions while maintaining aspect ratio
      if (width > maxWidth) {
        height = Math.round((maxWidth / width) * height);
        width = maxWidth;
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error("Could not get canvas context"));
        return;
      }

      // Draw and compress
      ctx.drawImage(img, 0, 0, width, height);
      
      // Convert to JPEG which is much smaller than PNG for complex AI images
      const compressed = canvas.toDataURL('image/jpeg', quality);
      resolve(compressed);
    };
    img.onerror = (err) => reject(err);
    img.src = base64Str;
  });
}
