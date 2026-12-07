/**
 * BDRIS AI Co-Pilot - Client-side Image Compressor
 * Resizes and compresses document photos to <1.8MB JPEG
 * adhering safely to BDRIS 2MB file upload constraints while keeping text sharp.
 */

class ImageCompressor {
  /**
   * Compress an image file to under maxSizeBytes (default 1.8MB, safely under BDRIS 2MB limit)
   * @param {File|Blob} file 
   * @param {number} maxSizeBytes 
   * @returns {Promise<{blob: Blob, dataUrl: string, sizeBytes: number, originalSizeBytes: number, width: number, height: number}>}
   */
  static async compress(file, maxSizeBytes = Math.round(1.8 * 1024 * 1024)) {
    return new Promise((resolve, reject) => {
      const originalSize = file.size;
      const reader = new FileReader();

      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.onload = (e) => {
        const img = new Image();
        img.onerror = () => reject(new Error('Failed to load image for compression'));
        img.onload = async () => {
          try {
            let width = img.width;
            let height = img.height;

            // Maximum dimensions for high-readability documents (e.g. WhatsApp NID, EPI card)
            const MAX_DIMENSION = 2000;

            // Skip re-encoding if already under size & dimension limits (prevents double-loss on WhatsApp JPEGs)
            if (
              originalSize <= maxSizeBytes &&
              width <= MAX_DIMENSION &&
              height <= MAX_DIMENSION &&
              (file.type === 'image/jpeg' || file.type === 'image/png')
            ) {
              resolve({
                blob: file,
                dataUrl: e.target.result,
                sizeBytes: originalSize,
                originalSizeBytes: originalSize,
                width,
                height
              });
              return;
            }

            if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
              if (width > height) {
                height = Math.round((height * MAX_DIMENSION) / width);
                width = MAX_DIMENSION;
              } else {
                width = Math.round((width * MAX_DIMENSION) / height);
                height = MAX_DIMENSION;
              }
            }

            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('Could not create image canvas');

            // Draw white background (ensures transparent PNGs convert cleanly to JPEG)
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, width, height);
            ctx.drawImage(img, 0, 0, width, height);

            // Never label an oversized image as BDRIS-ready. Reduce quality first,
            // then dimensions, and retain only a candidate that actually fits.
            let quality = 0.90;
            const minQuality = 0.30;
            let bestBlob = null;
            let bestDataUrl = '';

            for (let attempt = 0; attempt < 14; attempt++) {
              const dataUrl = canvas.toDataURL('image/jpeg', quality);
              const blob = await (await fetch(dataUrl)).blob();

              if (blob.size <= maxSizeBytes) {
                bestBlob = blob;
                bestDataUrl = dataUrl;
                break;
              }

              if (quality > minQuality) {
                quality = Math.max(minQuality, quality - 0.12);
                continue;
              }

              const nextWidth = Math.max(1, Math.round(canvas.width * 0.8));
              const nextHeight = Math.max(1, Math.round(canvas.height * 0.8));
              if (nextWidth === canvas.width && nextHeight === canvas.height) break;

              canvas.width = nextWidth;
              canvas.height = nextHeight;
              ctx.fillStyle = '#FFFFFF';
              ctx.fillRect(0, 0, canvas.width, canvas.height);
              ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
              quality = 0.85;
            }

            if (!bestBlob || !bestDataUrl || bestBlob.size > maxSizeBytes) {
              throw new Error('ছবিটি 2 MB-এর নিচে আনা যায়নি। কম রেজোলিউশনের ছবি ব্যবহার করুন।');
            }

            resolve({
              blob: bestBlob,
              dataUrl: bestDataUrl,
              sizeBytes: bestBlob.size,
              originalSizeBytes: originalSize,
              width: canvas.width,
              height: canvas.height
            });
          } catch (err) {
            reject(err);
          }
        };

        img.src = e.target.result;
      };

      reader.readAsDataURL(file);
    });
  }

  /**
   * Helper to convert dataUrl to base64 raw string without prefix
   */
  static getBase64Data(dataUrl) {
    const commaIndex = dataUrl.indexOf(',');
    return commaIndex !== -1 ? dataUrl.slice(commaIndex + 1) : dataUrl;
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ImageCompressor;
}
