import { EVENT_LOGO_SVG } from '../constants';

// Helper to load an image from source
const loadImage = (src: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "Anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
};

// Merges the Generated Art, User Selfie, and Event Logo
export const composeFinalImage = async (
  artImageSrc: string,
  userPhotoSrc: string
): Promise<string> => {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  
  if (!ctx) throw new Error("Could not get canvas context");

  // Target dimensions (Square is usually good for sharing)
  const size = 1024;
  canvas.width = size;
  canvas.height = size;

  // 1. Draw Background (The AI Art)
  const artImg = await loadImage(artImageSrc);
  // Cover fit
  const artRatio = artImg.width / artImg.height;
  let drawWidth = size;
  let drawHeight = size;
  let offsetX = 0;
  let offsetY = 0;

  if (artRatio > 1) {
    drawWidth = size * artRatio;
    offsetX = -(drawWidth - size) / 2;
  } else {
    drawHeight = size / artRatio;
    offsetY = -(drawHeight - size) / 2;
  }
  ctx.drawImage(artImg, offsetX, offsetY, drawWidth, drawHeight);

  // 2. Draw User Photo (Circular cutout in bottom right)
  const userImg = await loadImage(userPhotoSrc);
  const photoSize = size * 0.25; // 25% of canvas size
  const padding = size * 0.05;
  const photoX = size - photoSize - padding;
  const photoY = size - photoSize - padding;

  ctx.save();
  ctx.beginPath();
  ctx.arc(photoX + photoSize / 2, photoY + photoSize / 2, photoSize / 2, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  
  // Draw user photo covering the circle
  // Assuming user photo is roughly aspect ratio correct from webcam (4:3 or 16:9), center crop it
  const userRatio = userImg.width / userImg.height;
  let uDrawW = photoSize;
  let uDrawH = photoSize;
  let uOffX = photoX;
  let uOffY = photoY;

  if (userRatio > 1) {
    uDrawW = photoSize * userRatio;
    uOffX = photoX - (uDrawW - photoSize) / 2;
  } else {
    uDrawH = photoSize / userRatio;
    uOffY = photoY - (uDrawH - photoSize) / 2;
  }

  ctx.drawImage(userImg, uOffX, uOffY, uDrawW, uDrawH);
  ctx.restore();

  // Border for user photo
  ctx.beginPath();
  ctx.arc(photoX + photoSize / 2, photoY + photoSize / 2, photoSize / 2, 0, Math.PI * 2);
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();

  // 3. Draw Event Logo (Top Left)
  const logoImg = new Image();
  logoImg.src = 'data:image/svg+xml;base64,' + btoa(EVENT_LOGO_SVG);
  await new Promise((resolve) => { logoImg.onload = resolve; });

  const logoSize = size * 0.15;
  ctx.drawImage(logoImg, padding, padding, logoSize, logoSize);

  return canvas.toDataURL('image/jpeg', 0.9);
};

// Helper to flatten the sketch (transparent PNG) onto a white background
// This helps the AI understand the sketch better
export const flattenSketch = async (sketchDataUrl: string): Promise<string> => {
  const img = await loadImage(sketchDataUrl);
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  if(!ctx) return sketchDataUrl;

  // Fill white
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  // Draw sketch
  ctx.drawImage(img, 0, 0);
  
  return canvas.toDataURL('image/png');
}