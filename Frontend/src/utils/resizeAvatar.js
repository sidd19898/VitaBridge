/**
 * Read an uploaded image file and resize it to a compact JPEG data URL.
 * Falls back to the raw data URL if canvas resizing fails.
 */
export function readAndResizeAvatar(file, maxSize = 256) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.onload = () => {
      const rawResult = reader.result;
      if (typeof rawResult !== "string") {
        reject(new Error("Unsupported file format."));
        return;
      }

      const img = new Image();
      img.onerror = () => resolve(rawResult);
      img.onload = () => {
        try {
          const w = img.naturalWidth || img.width || maxSize;
          const h = img.naturalHeight || img.height || maxSize;
          const scale = Math.min(1, maxSize / Math.max(w, h));
          const width = Math.max(1, Math.round(w * scale));
          const height = Math.max(1, Math.round(h * scale));
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(rawResult);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL("image/jpeg", 0.85));
        } catch {
          resolve(rawResult);
        }
      };
      img.src = rawResult;
    };
    reader.readAsDataURL(file);
  });
}
