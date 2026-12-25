export interface ImageSize {
  width: number;
  height: number;
}

/** Reads the size from the first bytes of a PNG, GIF, JPEG, WebP or AVIF file, null when it can't. */
export function readImageSize(bytes: Uint8Array): ImageSize | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const text = (start: number, length: number) =>
    String.fromCharCode(...bytes.subarray(start, start + length));
  try {
    if (text(1, 3) === "PNG") return { width: view.getUint32(16), height: view.getUint32(20) };
    if (text(0, 4) === "GIF8") {
      return { width: view.getUint16(6, true), height: view.getUint16(8, true) };
    }
    if (view.getUint16(0) === 0xffd8) return readJpegSize(view);
    if (text(0, 4) === "RIFF" && text(8, 4) === "WEBP") return readWebpSize(view, text(12, 4));
    if (text(4, 4) === "ftyp" && /^(avif|avis|mif1)$/.test(text(8, 4))) {
      return readAvifSize(bytes, view);
    }
  } catch (error) {
    // The file ends before its size.
    if (!(error instanceof RangeError)) throw error;
  }
  return null;
}

function readJpegSize(view: DataView): ImageSize | null {
  let offset = 2;
  while (view.getUint8(offset) === 0xff) {
    const marker = view.getUint8(offset + 1);
    if (marker === 0xff) {
      offset += 1;
      continue;
    }
    // Start of frame. C4, C8 and CC share the range but mean other things.
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { width: view.getUint16(offset + 7), height: view.getUint16(offset + 5) };
    }
    offset += 2 + view.getUint16(offset + 2);
  }
  return null;
}

function readWebpSize(view: DataView, format: string): ImageSize | null {
  if (format === "VP8X") {
    const uint24 = (offset: number) =>
      view.getUint16(offset, true) + view.getUint8(offset + 2) * 0x10000;
    return { width: uint24(24) + 1, height: uint24(27) + 1 };
  }
  if (format === "VP8L") {
    const bits = view.getUint32(21, true);
    return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
  }
  if (format === "VP8 ") {
    return {
      width: view.getUint16(26, true) & 0x3fff,
      height: view.getUint16(28, true) & 0x3fff,
    };
  }
  return null;
}

/** An AVIF file lists the sizes of its parts in "ispe" boxes, the picture itself is the largest. */
function readAvifSize(bytes: Uint8Array, view: DataView): ImageSize | null {
  let largest: ImageSize | null = null;
  for (let i = 0; i + 16 <= bytes.length; i++) {
    if (view.getUint32(i) !== 0x69737065) continue;
    const size = { width: view.getUint32(i + 8), height: view.getUint32(i + 12) };
    if (!largest || size.width * size.height > largest.width * largest.height) largest = size;
  }
  return largest;
}
