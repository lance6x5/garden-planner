// Journal photo compression: scale to at most MAX_SIDE px and re-encode as JPEG, entirely in the browser.
export const MAX_SIDE = 1280;
export const QUALITY = 0.72;

/** Target size that fits within maxSide while keeping the aspect ratio. */
export function fitSize(w, h, maxSide = MAX_SIDE) {
  if (!(w > 0) || !(h > 0)) return { width: 0, height: 0 };
  const s = Math.min(1, maxSide / Math.max(w, h));
  return { width: Math.max(1, Math.round(w * s)), height: Math.max(1, Math.round(h * s)) };
}

async function decode(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      /* fall back to <img> */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** @returns {Promise<Blob>} compressed JPEG */
export async function compressPhoto(file) {
  if (!file || !/^image\//.test(file.type)) throw new Error('Please choose an image file.');
  const img = await decode(file);
  const { width, height } = fitSize(img.width, img.height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  img.close?.();
  const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', QUALITY));
  if (!blob) throw new Error("Couldn't process that photo.");
  return blob;
}
