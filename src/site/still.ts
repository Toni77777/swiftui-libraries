/** Formats without animation. Drawing a still of a huge photo would only stall the page. */
export const isStatic = (url: string) => /\.(png|jpe?g|avif)([?#]|$)/i.test(url);

/** Draws the first frame of a picture at the size it has on the card. */
export function drawStill(canvas: HTMLCanvasElement, img: HTMLImageElement): void {
  const { naturalWidth, naturalHeight, clientWidth, clientHeight } = img;
  const scale = Math.min(1, clientWidth / naturalWidth, clientHeight / naturalHeight);
  const width = naturalWidth * scale;
  const height = naturalHeight * scale;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  canvas.width = Math.round(width * devicePixelRatio);
  canvas.height = Math.round(height * devicePixelRatio);
  const context = canvas.getContext("2d");
  if (!context) return;
  context.imageSmoothingQuality = "high";
  context.drawImage(img, 0, 0, canvas.width, canvas.height);
}
