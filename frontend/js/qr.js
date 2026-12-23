/**
 * Zero-dependency standard ISO/IEC 18004 QR Code (Byte mode, EC-L) SVG generator.
 * Runs 100% locally in the browser without sending any data to external services.
 */

const VERSIONS = [
  [1, 26, 7, 19, []],
  [2, 44, 10, 34, [6, 18]],
  [3, 70, 15, 55, [6, 22]],
  [4, 100, 20, 80, [6, 26]],
  [5, 134, 26, 108, [6, 30]],
  [6, 172, 36, 136, [6, 34]],
];

const GF_EXP = new Uint16Array(512);
const GF_LOG = new Uint16Array(256);
let xVal = 1;
for (let i = 0; i < 255; i += 1) {
  GF_EXP[i] = xVal;
  GF_LOG[xVal] = i;
  xVal <<= 1;
  if (xVal & 0x100) xVal ^= 0x11d;
}
for (let i = 255; i < 512; i += 1) {
  GF_EXP[i] = GF_EXP[i - 255];
}

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGenerator(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i += 1) {
    const root = GF_EXP[i];
    const next = new Array(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return poly;
}

function rsEncode(data, ecCount) {
  const gen = rsGenerator(ecCount);
  const buf = [...data, ...new Array(ecCount).fill(0)];
  for (let i = 0; i < data.length; i += 1) {
    const coef = buf[i];
    if (coef !== 0) {
      for (let j = 1; j < gen.length; j += 1) {
        buf[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return buf.slice(data.length);
}

function encodePayload(text) {
  const bytes = new TextEncoder().encode(text);
  for (const [ver, _tot, ecCnt, dataCnt] of VERSIONS) {
    if (bytes.length + 2 <= dataCnt) {
      const bits = [];
      const push = (val, width) => {
        for (let s = width - 1; s >= 0; s -= 1) bits.push((val >> s) & 1);
      };
      push(0b0100, 4);
      push(bytes.length, 8);
      bytes.forEach((b) => push(b, 8));
      const maxBits = dataCnt * 8;
      for (let i = 0; i < Math.min(4, maxBits - bits.length); i += 1) bits.push(0);
      while (bits.length % 8 !== 0) bits.push(0);

      const codewords = [];
      for (let i = 0; i < bits.length; i += 8) {
        let cw = 0;
        for (let j = 0; j < 8; j += 1) cw |= bits[i + j] << (7 - j);
        codewords.push(cw);
      }
      const pads = [0xec, 0x11];
      let pIdx = 0;
      while (codewords.length < dataCnt) {
        codewords.push(pads[pIdx % 2]);
        pIdx += 1;
      }
      return { ver, codewords: [...codewords, ...rsEncode(codewords, ecCnt)] };
    }
  }
  throw new Error("QR metni desteklenen uzunluğu aşıyor.");
}

function buildMatrix(ver, codewords) {
  const size = 17 + ver * 4;
  const grid = Array.from({ length: size }, () => new Array(size).fill(-1));
  const reserved = Array.from({ length: size }, () => new Array(size).fill(false));

  const setMod = (r, c, val, lock = true) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      grid[r][c] = val;
      if (lock) reserved[r][c] = true;
    }
  };

  const placeFinder = (r0, c0) => {
    for (let dr = -1; dr <= 7; dr += 1) {
      for (let dc = -1; dc <= 7; dc += 1) {
        const r = r0 + dr;
        const c = c0 + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        if (dr === -1 || dr === 7 || dc === -1 || dc === 7) setMod(r, c, 0);
        else if (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)) {
          setMod(r, c, 1);
        } else {
          setMod(r, c, 0);
        }
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  const align = VERSIONS[ver - 1][4];
  for (const r0 of align) {
    for (const c0 of align) {
      if (reserved[r0][c0]) continue;
      for (let dr = -2; dr <= 2; dr += 1) {
        for (let dc = -2; dc <= 2; dc += 1) {
          const val = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0) ? 1 : 0;
          setMod(r0 + dr, c0 + dc, val);
        }
      }
    }
  }

  for (let i = 8; i < size - 8; i += 1) {
    const val = i % 2 === 0 ? 1 : 0;
    if (!reserved[6][i]) setMod(6, i, val);
    if (!reserved[i][6]) setMod(i, 6, val);
  }
  setMod(size - 8, 8, 1);

  const fmtBits = Array.from({ length: 15 }, (_, i) => (0x77c4 >> (14 - i)) & 1);
  const coordsA = [
    ...[0, 1, 2, 3, 4, 5].map((i) => [8, i]),
    [8, 7],
    [8, 8],
    [7, 8],
    ...[0, 1, 2, 3, 4, 5].map((i) => [5 - i, 8]),
  ];
  const coordsB = [
    ...[0, 1, 2, 3, 4, 5, 6].map((i) => [size - 1 - i, 8]),
    ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => [8, size - 8 + i]),
  ];
  for (let i = 0; i < 15; i += 1) {
    setMod(coordsA[i][0], coordsA[i][1], fmtBits[i]);
    setMod(coordsB[i][0], coordsB[i][1], fmtBits[i]);
  }

  const bitStream = [];
  codewords.forEach((cw) => {
    for (let s = 7; s >= 0; s -= 1) bitStream.push((cw >> s) & 1);
  });

  let bitIdx = 0;
  let col = size - 1;
  let upward = true;
  while (col > 0) {
    if (col === 6) col -= 1;
    for (let step = 0; step < size; step += 1) {
      const r = upward ? size - 1 - step : step;
      for (const c of [col, col - 1]) {
        if (!reserved[r][c]) {
          const bit = bitIdx < bitStream.length ? bitStream[bitIdx] : 0;
          bitIdx += 1;
          grid[r][c] = bit ^ ((r + c) % 2 === 0 ? 1 : 0);
        }
      }
    }
    upward = !upward;
    col -= 2;
  }
  return grid;
}

export function buildRecipeUrl(perfumeId, { skin = "", intensity = "" } = {}) {
  const params = new URLSearchParams({ id: String(perfumeId) });
  if (skin) params.set("skin", skin);
  if (intensity) params.set("intensity", intensity);
  const origin = window.location.protocol === "file:" ? "http://127.0.0.1:8000" : window.location.origin;
  return `${origin}/recipe.html?${params.toString()}`;
}

export function createQrSvgElement(text, boxSize = 5, border = 4) {
  const { ver, codewords } = encodePayload(text);
  const grid = buildMatrix(ver, codewords);
  const n = grid.length;
  const dim = (n + border * 2) * boxSize;

  const paths = [];
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (grid[r][c] === 1) {
        const x = (c + border) * boxSize;
        const y = (r + border) * boxSize;
        paths.push(`M${x},${y}h${boxSize}v${boxSize}h-${boxSize}z`);
      }
    }
  }

  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("xmlns", ns);
  svg.setAttribute("viewBox", `0 0 ${dim} ${dim}`);
  svg.setAttribute("width", String(dim));
  svg.setAttribute("height", String(dim));
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "QR Koku Reçetesi");

  const bg = document.createElementNS(ns, "rect");
  bg.setAttribute("width", String(dim));
  bg.setAttribute("height", String(dim));
  bg.setAttribute("fill", "#ffffff");

  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", paths.join(""));
  path.setAttribute("fill", "#1E1E24");

  svg.append(bg, path);
  return svg;
}
