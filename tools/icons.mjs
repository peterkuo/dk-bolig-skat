// Custom Danish house & tax ledger icon for dk-bolig-skat.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function insideHouse(nx, ny) {
  // Normalized coordinates [-1, 1] for a clean Nordic house silhouette + inner window/key accent
  const ax = Math.abs(nx);
  // Roof triangle: y from -0.55 to -0.05, width tapering from 0 to 0.62
  const inRoof = ny >= -0.56 && ny <= -0.05 && ax <= ((ny + 0.56) / 0.51) * 0.62;
  // Body rectangle: x in [-0.46, 0.46], y in [-0.05, 0.52]
  const inBody = ax <= 0.46 && ny >= -0.05 && ny <= 0.52;
  if (!inRoof && !inBody) return 0;
  // Cutout Nordic cross-window / door accent inside body
  const inDoor = ax <= 0.13 && ny >= 0.14 && ny <= 0.52;
  const inPane = ax <= 0.11 && ny >= -0.14 && ny <= 0.02;
  if (inDoor || inPane) return 2; // gold accent / cutout
  return 1; // cream house ink
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const nx = ((x + 0.5) / n) * 2 - 1;
      const ny = ((y + 0.5) / n) * 2 - 1;
      const part = insideHouse(nx, ny);
      const color = part === 1 ? 0xf5f3ec : part === 2 ? 0xc9922b : 0x1d4438;
      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
