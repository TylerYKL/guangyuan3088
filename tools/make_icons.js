// 生成 PWA 图标（纯 Node，零依赖：手写 PNG 编码）
// 用法：node tools/make_icons.js
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const outDir = path.join(__dirname, '..', 'icons');
fs.mkdirSync(outDir, { recursive: true });

const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(buf) { let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function chunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type, 'ascii'), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); }
function encodePng(w, h, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const stride = w * 4; const raw = Buffer.alloc((stride + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (stride + 1)] = 0; rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride); }
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const addc = (a, c, k) => [Math.min(255, a[0] + c[0] * k), Math.min(255, a[1] + c[1] * k), Math.min(255, a[2] + c[2] * k)];

// 墨金徽记：墨黑径向底 + 暗金传送门环 + 中央光尘菱形 + 四角星芒
function shade(size, maskable, x, y) {
  const cx = size / 2, cy = size / 2;
  const px = x - cx, py = y - cy;
  const rr = Math.hypot(px, py);
  const d = clamp(rr / (size * 0.70), 0, 1);
  let col = mix([36, 30, 48], [11, 10, 16], smooth(0, 1, d));
  const s = maskable ? 0.76 : 1.0;
  const ringR = size * 0.295 * s, ringW = size * 0.034 * s;
  // 环外柔光
  const glow = Math.exp(-Math.pow((rr - ringR) / (size * 0.075 * s), 2)) * 0.42;
  col = addc(col, [201, 164, 92], glow);
  // 环
  const ringA = 1 - smooth(ringW * 0.5 - 0.8, ringW * 0.5 + 0.8, Math.abs(rr - ringR));
  col = mix(col, [217, 180, 106], ringA * 0.95);
  // 中央光尘菱形
  const dx = Math.abs(px) + Math.abs(py);
  const dr = size * 0.150 * s;
  const diaGlow = Math.exp(-Math.pow(Math.max(0, dx - dr) / (size * 0.085 * s), 2)) * 0.38;
  col = addc(col, [227, 183, 106], diaGlow);
  const diaA = 1 - smooth(dr - 1.0, dr + 1.0, dx);
  const t = clamp(dx / dr, 0, 1);
  col = mix(col, mix([255, 238, 192], [217, 169, 92], t), diaA);
  // 内环细线
  const innerR = size * 0.205 * s, innerW = size * 0.008 * s;
  const innerA = 1 - smooth(innerW * 0.5 - 0.6, innerW * 0.5 + 0.6, Math.abs(rr - innerR));
  col = mix(col, [201, 164, 92], innerA * 0.55);
  // 四角星芒（45° 方向）
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + k * Math.PI / 2;
    const sx = Math.cos(a) * size * 0.295 * s, sy = Math.sin(a) * size * 0.295 * s;
    const dd = Math.hypot(px - sx, py - sy);
    const starR = size * 0.024 * s;
    const starA = 1 - smooth(starR - 0.7, starR + 0.7, dd);
    col = mix(col, [255, 232, 170], starA * 0.95);
  }
  return col;
}

function render(size, maskable) {
  const SS = 2; const W = size * SS;
  const buf = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0;
      for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) {
        const c = shade(size, maskable, x + (i + 0.5) / SS, y + (j + 0.5) / SS);
        r += c[0]; g += c[1]; b += c[2];
      }
      const n = SS * SS; const o = (y * size + x) * 4;
      buf[o] = Math.round(r / n); buf[o + 1] = Math.round(g / n); buf[o + 2] = Math.round(b / n); buf[o + 3] = 255;
    }
  }
  return encodePng(size, size, buf);
}

const targets = [
  ['icon-192.png', 192, false],
  ['icon-512.png', 512, false],
  ['icon-maskable-512.png', 512, true],
  ['apple-touch-icon.png', 180, false]
];
for (const [name, size, maskable] of targets) {
  const png = render(size, maskable);
  fs.writeFileSync(path.join(outDir, name), png);
  console.log('wrote icons/' + name, size + 'x' + size, png.length + 'B');
}
