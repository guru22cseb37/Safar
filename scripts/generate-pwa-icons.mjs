/**
 * Generates crisp 192x192 and 512x512 PNG app icons for Safar PWA manifest
 * using Node's built-in zlib (zero external dependencies).
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ICONS_DIR = path.resolve(__dirname, '../client/public/icons');

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c ^= buf[i];
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * stride] = 0; // filter None
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  const compressed = zlib.deflateSync(raw);
  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function drawSafarIcon(size) {
  const buf = Buffer.alloc(size * size * 4);
  const navy = [15, 23, 42, 255];
  const blue = [30, 58, 138, 255];
  const green = [22, 163, 74, 255];
  const white = [255, 255, 255, 255];

  const setPx = (x, y, col) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const idx = (y * size + x) * 4;
    buf[idx] = col[0];
    buf[idx + 1] = col[1];
    buf[idx + 2] = col[2];
    buf[idx + 3] = col[3];
  };

  const cx = size / 2;
  const cy = size / 2;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      // Background dark navy
      setPx(x, y, navy);

      // Inner deep-blue rounded badge circle
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= size * 0.36) {
        setPx(x, y, blue);
      }

      // Stylized white bus body inside circle
      const bx0 = size * 0.31;
      const bx1 = size * 0.69;
      const by0 = size * 0.30;
      const by1 = size * 0.64;
      if (x >= bx0 && x <= bx1 && y >= by0 && y <= by1) {
        setPx(x, y, white);
      }

      // Bus windshield
      const wx0 = size * 0.35;
      const wx1 = size * 0.65;
      const wy0 = size * 0.35;
      const wy1 = size * 0.49;
      if (x >= wx0 && x <= wx1 && y >= wy0 && y <= wy1) {
        setPx(x, y, navy);
      }

      // Green headlights & top alert beacon dot
      const h1 = Math.hypot(x - size * 0.39, y - size * 0.57);
      const h2 = Math.hypot(x - size * 0.61, y - size * 0.57);
      const beacon = Math.hypot(x - size * 0.75, y - size * 0.25);
      if (h1 <= size * 0.035 || h2 <= size * 0.035 || beacon <= size * 0.095) {
        setPx(x, y, green);
      }
    }
  }

  return encodePng(size, size, buf);
}

fs.mkdirSync(ICONS_DIR, { recursive: true });
fs.writeFileSync(path.join(ICONS_DIR, 'icon-192.png'), drawSafarIcon(192));
fs.writeFileSync(path.join(ICONS_DIR, 'icon-512.png'), drawSafarIcon(512));
console.log('Generated icon-192.png and icon-512.png in client/public/icons/');
