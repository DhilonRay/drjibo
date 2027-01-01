// Free client-side image compression & encoding helper for doctor photos and site logos.
// Converts JPG, JPEG, PNG, WebP, GIF, BMP, AVIF, etc. into compact base64 data URLs
// safe to store directly inside Cloud Firestore (free Spark plan, no paid Storage needed).

export const MAX_IMAGE_DATA_URL_LEN = 320000; // ~240 KB binary, well under Firestore 1 MB doc cap
export const SAFE_RASTER_DATA_RE = /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/;
export const SAFE_LOGO_DATA_RE = /^data:image\/(jpeg|jpg|png|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=]+$/;
export const SAFE_LOCAL_IMAGE_RE = /^\/images\/[a-zA-Z0-9_-]+([.][a-zA-Z0-9_-]+)*$/;

export function isValidImageSrc(src = '') {
  const s = String(src || '');
  if (!s) return true;
  if (s.length > MAX_IMAGE_DATA_URL_LEN) return false;
  return SAFE_LOCAL_IMAGE_RE.test(s) || SAFE_RASTER_DATA_RE.test(s);
}

export function isValidLogoSrc(src = '') {
  const s = String(src || '');
  if (!s) return true;
  if (s.length > MAX_IMAGE_DATA_URL_LEN) return false;
  return SAFE_LOCAL_IMAGE_RE.test(s) || SAFE_LOGO_DATA_RE.test(s);
}

function readAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
    img.src = src;
  });
}

/**
 * Process an uploaded doctor portrait into a crisp square JPEG/WebP data URL.
 */
export async function processDoctorPhoto(file) {
  if (!file || !String(file.type || '').startsWith('image/')) {
    throw new Error('Please choose an image file (JPG, PNG, JPEG, WebP, GIF, etc.).');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('Image is too large (max 12 MB).');
  }

  const rawUrl = await readAsDataURL(file);
  const img = await loadImage(rawUrl);
  const size = 360;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Center-crop square keeping faces nicely framed (slightly biased upward)
  const scale = Math.max(size / img.width, size / img.height);
  const sw = size / scale;
  const sh = size / scale;
  const sx = (img.width - sw) / 2;
  const sy = Math.max(0, (img.height - sh) * 0.25);

  ctx.fillStyle = '#EFF8F6';
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, size, size);

  let dataUrl = canvas.toDataURL('image/jpeg', 0.84);
  if (dataUrl.length > MAX_IMAGE_DATA_URL_LEN) {
    dataUrl = canvas.toDataURL('image/jpeg', 0.68);
  }
  if (dataUrl.length > MAX_IMAGE_DATA_URL_LEN) {
    throw new Error('Could not compress this image small enough. Please try a smaller photo.');
  }
  return dataUrl;
}

/**
 * Process an uploaded website logo (supports PNG transparency, JPG, JPEG, WebP, SVG, GIF, etc.).
 */
export async function processLogoImage(file) {
  if (!file || !String(file.type || '').startsWith('image/')) {
    throw new Error('Please choose a logo image (PNG, JPG, JPEG, WebP, SVG, GIF, etc.).');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Logo file is too large (max 10 MB).');
  }

  const rawUrl = await readAsDataURL(file);

  if (file.type === 'image/svg+xml') {
    if (rawUrl.length > 160000) {
      throw new Error('SVG logo is too large (max ~120 KB). Try PNG or JPG.');
    }
    return rawUrl;
  }

  const img = await loadImage(rawUrl);
  const maxW = 480;
  const maxH = 160;
  const ratio = Math.min(1, maxW / img.width, maxH / img.height);
  const w = Math.max(1, Math.round(img.width * ratio));
  const h = Math.max(1, Math.round(img.height * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  // Preserve PNG transparency first; fall back to JPEG if too large
  let dataUrl = canvas.toDataURL('image/png');
  if (dataUrl.length > MAX_IMAGE_DATA_URL_LEN) {
    dataUrl = canvas.toDataURL('image/webp', 0.88);
  }
  if (dataUrl.length > MAX_IMAGE_DATA_URL_LEN) {
    dataUrl = canvas.toDataURL('image/jpeg', 0.85);
  }
  if (dataUrl.length > MAX_IMAGE_DATA_URL_LEN) {
    throw new Error('Logo image is still too large after compression. Please use a simpler PNG or JPG.');
  }
  return dataUrl;
}
