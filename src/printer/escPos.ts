/**
 * Converts a monochrome/grayscale HTMLCanvasElement into ESC/POS raster bit image bytes (GS v 0).
 * Using raster bitmaps avoids broken Thai code pages on thermal printers.
 */
export interface EscPosOptions {
  threshold?: number;
  feedLines?: number;
  autoCut?: boolean;
}

export function canvasToEscPosRaster(
  canvas: HTMLCanvasElement,
  options: EscPosOptions = {}
): Uint8Array {
  const { threshold = 175, feedLines = 7, autoCut = true } = options;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  const width = canvas.width;
  const height = canvas.height;
  const imageData = ctx.getImageData(0, 0, width, height).data;

  const bytesPerRow = Math.ceil(width / 8);
  const rasterSize = bytesPerRow * height;

  // Header: ESC @ (init) + GS v 0 m xL xH yL yH
  const header = [
    0x1b, 0x40,
    0x1d, 0x76, 0x30, 0x00,
    bytesPerRow & 0xff,
    (bytesPerRow >> 8) & 0xff,
    height & 0xff,
    (height >> 8) & 0xff,
  ];

  // Footer: ESC d n (feed lines) + optional GS V B 0 (partial cut)
  const footer: number[] = [0x1b, 0x64, Math.max(0, Math.min(255, feedLines))];
  if (autoCut) {
    footer.push(0x1d, 0x56, 0x42, 0x00);
  }

  const output = new Uint8Array(header.length + rasterSize + footer.length);
  output.set(header, 0);

  let offset = header.length;
  for (let y = 0; y < height; y++) {
    const rowOffset = y * width * 4;
    for (let byteX = 0; byteX < bytesPerRow; byteX++) {
      let byte = 0;
      for (let bit = 0; bit < 8; bit++) {
        const x = byteX * 8 + bit;
        if (x < width) {
          const px = rowOffset + x * 4;
          const r = imageData[px];
          const g = imageData[px + 1];
          const b = imageData[px + 2];
          const a = imageData[px + 3];
          const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
          if (a > 128 && luminance < threshold) {
            byte |= 1 << (7 - bit);
          }
        }
      }
      output[offset++] = byte;
    }
  }

  output.set(footer, offset);
  return output;
}
