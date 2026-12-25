import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const output = 'dist';
const iconDir = join(output, 'icons');
await mkdir(iconDir, { recursive: true });

// Rasterize the app's simple local waveform mark, including a mask-safe variant.
const points = [
  [44, 99],
  [62, 99],
  [76, 72],
  [91, 124],
  [106, 64],
  [122, 108],
  [130, 99],
  [148, 99],
];
function nearSegment(x, y, [ax, ay], [bx, by]) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy) < 4;
}
function chunk(name, data) {
  const type = Buffer.from(name);
  let crc = 0xffffffff;
  for (const byte of Buffer.concat([type, data])) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  const size = Buffer.alloc(4);
  size.writeUInt32BE(data.length);
  const footer = Buffer.alloc(4);
  footer.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
  return Buffer.concat([size, type, data, footer]);
}
function icon(size, maskable) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 2;
  const stride = size * 3 + 1;
  const pixels = Buffer.alloc(stride * size);
  const scale = maskable ? 0.92 : 1;
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const color = [0, 0, 0];
      for (const sy of [0.25, 0.75]) {
        for (const sx of [0.25, 0.75]) {
          const x = ((column + sx) * 192) / size - 96;
          const y = ((row + sy) * 192) / size - 96;
          const sxPos = x / scale + 96;
          const syPos = y / scale + 96;
          const d = Math.hypot(sxPos - 96, syPos - 96);
          const rgb = points.some((point, i) => i > 0 && nearSegment(sxPos, syPos, points[i - 1], point))
            ? [255, 255, 255]
            : d < 63
              ? [91, 33, 182]
              : d < 65
                ? [131, 89, 201]
                : [7, 7, 10];
          rgb.forEach((value, channel) => {
            color[channel] += value;
          });
        }
      }
      color.forEach((value, channel) => {
        pixels[row * stride + 1 + column * 3 + channel] = Math.round(value / 4);
      });
    }
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(pixels)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

await Promise.all([
  writeFile(join(iconDir, 'kawandengar-192.png'), icon(192, false)),
  writeFile(join(iconDir, 'kawandengar-512.png'), icon(512, false)),
  writeFile(join(iconDir, 'kawandengar-maskable.png'), icon(512, true)),
]);

const assets = (await readdir(join(output, 'assets'), { recursive: true, withFileTypes: true }))
  .filter((item) => item.isFile() && !item.name.endsWith('.map'))
  .map((item) => join(item.parentPath, item.name).slice(output.length + 1).replaceAll('\\', '/'));
const precache = [
  'index.html',
  'manifest.webmanifest',
  ...assets,
  ...(await readdir(iconDir)).map((name) => `icons/${name}`),
].sort();
const template = await readFile(new URL('sw.js', import.meta.url), 'utf8');
const fingerprint = createHash('sha256').update(template);
for (const path of precache) fingerprint.update(path).update(await readFile(join(output, path)));
const version = fingerprint.digest('hex').slice(0, 16);
await writeFile(
  join(output, 'sw.js'),
  template.replace('__VERSION__', version).replace('__PRECACHE__', JSON.stringify(precache))
);