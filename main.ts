// The Sunday Ledger - a one-page broadsheet of Sunday 6 December 2026.
// Renders the whole front page into a pixel buffer with a hand-drawn
// 5x7 bitmap typeface, supersamples it 2x for smooth letterforms, and
// writes the result as a PNG to the output directory. Node stdlib only.

import { deflateSync } from "node:zlib";
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  PAPER_NAME,
  DATE_LINE,
  EDITION_LINE,
  STORY_COUNT_LINE,
  LEAD,
  MAINS,
  BRIEFS,
  RAIL,
  MARKETS,
  SOURCES,
} from "./news.ts";

// ---------------------------------------------------------------- font
// A 5x7 bitmap typeface, one string per row, '#' for ink.
const GLYPHS: Record<string, string[]> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", ".#.#.", "..#..", "..#..", "..#..", ".#.#.", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "0": [".###.", "#..##", "#.#.#", "##..#", "#...#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", "#####"],
  "2": [".###.", "#...#", "....#", "..##.", ".#...", "#....", "#####"],
  "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  ",": [".....", ".....", ".....", ".....", ".##..", ".##..", ".#..."],
  "'": ["..#..", "..#..", "..#..", ".....", ".....", ".....", "....."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  ";": [".....", ".##..", ".##..", ".....", ".##..", ".##..", ".#..."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "?": [".###.", "#...#", "....#", "..##.", "..#..", ".....", "..#.."],
  "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  "(": ["...##", "..#..", ".#...", ".#...", ".#...", "..#..", "...##"],
  ")": ["##...", "..#..", "...#.", "...#.", "...#.", "..#..", "##..."],
  "/": ["....#", "....#", "...#.", "..#..", ".#...", "#....", "#...."],
  "%": ["##..#", "##.#.", "....#", "...#.", "..#..", ".#...", "#.##."],
  "&": [".##..", "#..#.", "#.#..", ".#...", "#.#.#", "#..#.", ".##.#"],
  "+": [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."],
  "$": ["..#..", ".####", "#.#..", ".###.", "..#.#", "####.", "..#.."],
  "*": [".....", "#.#.#", ".###.", "#####", ".###.", "#.#.#", "....."],
  "=": [".....", ".....", "#####", ".....", "#####", ".....", "....."],
  "_": [".....", ".....", ".....", ".....", ".....", ".....", "#####"],
};

// ------------------------------------------------------------ canvas
const W = 1024;
const H = 1024;
const SS = 2; // supersampling factor
const DW = W * SS;
const DH = H * SS;
const buf = new Uint8Array(DW * DH * 3);

type RGB = [number, number, number];
const PAPER: RGB = [248, 243, 230];
const INK: RGB = [20, 18, 14];
const ACCENT: RGB = [138, 31, 31];
const FAINT: RGB = [90, 84, 70];

function setPx(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= DW || y >= DH) return;
  const i = (y * DW + x) * 3;
  buf[i] = c[0];
  buf[i + 1] = c[1];
  buf[i + 2] = c[2];
}

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  const x0 = Math.round(x * SS);
  const y0 = Math.round(y * SS);
  const x1 = Math.round((x + w) * SS);
  const y1 = Math.round((y + h) * SS);
  for (let yy = y0; yy < y1; yy++) {
    let i = (yy * DW + x0) * 3;
    for (let xx = x0; xx < x1; xx++) {
      buf[i] = c[0];
      buf[i + 1] = c[1];
      buf[i + 2] = c[2];
      i += 3;
    }
  }
}

function hRule(x: number, y: number, w: number, thick: number, c: RGB): void {
  fillRect(x, y, w, thick, c);
}

// -------------------------------------------------------------- text
interface TextOpts {
  bold?: boolean;
  color?: RGB;
}

function glyphFor(ch: string): { rows: string[]; small: boolean } {
  if (ch >= "a" && ch <= "z") {
    return { rows: GLYPHS[ch.toUpperCase()], small: true };
  }
  const rows = GLYPHS[ch] ?? GLYPHS["?"];
  return { rows, small: false };
}

function charAdvance(scale: number): number {
  return 6 * scale;
}

function textWidth(text: string, scale: number, bold = false): number {
  let w = 0;
  for (const ch of text) {
    const { small } = glyphFor(ch);
    w += charAdvance(small ? scale * 0.78 : scale);
  }
  return w + (bold ? scale * 0.4 * text.length : 0);
}

function drawChar(ch: string, x: number, y: number, scale: number, o: TextOpts): number {
  const { rows, small } = glyphFor(ch);
  const s = small ? scale * 0.78 : scale;
  const yy = y + (small ? 7 * scale - 7 * s : 0);
  const c = o.color ?? INK;
  const cell = Math.max(1, Math.round(s));
  for (let r = 0; r < 7; r++) {
    const row = rows[r];
    for (let col = 0; col < 5; col++) {
      if (row[col] === "#") {
        fillRect(x + col * s, yy + r * s, cell / SS + s * 0.92, s * 0.92, c);
        if (o.bold) {
          fillRect(x + col * s + s * 0.38, yy + r * s, s * 0.92, s * 0.92, c);
        }
      }
    }
  }
  return charAdvance(s) + (o.bold ? scale * 0.4 : 0);
}

function drawText(text: string, x: number, y: number, scale: number, o: TextOpts = {}): number {
  let cx = x;
  for (const ch of text) {
    cx += drawChar(ch, cx, y, scale, o);
  }
  return cx - x;
}

function drawCentered(text: string, cx: number, y: number, scale: number, o: TextOpts = {}): void {
  const w = textWidth(text, scale, o.bold);
  drawText(text, cx - w / 2, y, scale, o);
}

function wrapText(text: string, maxW: number, scale: number, bold = false): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const trial = line === "" ? word : line + " " + word;
    if (textWidth(trial, scale, bold) <= maxW || line === "") {
      line = trial;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line !== "") lines.push(line);
  return lines;
}

function drawWrapped(
  text: string,
  x: number,
  y: number,
  maxW: number,
  scale: number,
  lineH: number,
  o: TextOpts = {},
): number {
  const lines = wrapText(text, maxW, scale, o.bold);
  lines.forEach((ln, i) => drawText(ln, x, y + i * lineH, scale, o));
  return lines.length * lineH;
}

// --------------------------------------------------------------- png
const CRC_TABLE = ((): Uint32Array => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

function encodePng(): Uint8Array {
  // Downsample the supersampled buffer into the final 1024x1024 image.
  const raw = new Uint8Array(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    let o = y * (1 + W * 3);
    raw[o++] = 0; // filter: none
    for (let x = 0; x < W; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const i = ((y * SS + sy) * DW + (x * SS + sx)) * 3;
          r += buf[i];
          g += buf[i + 1];
          b += buf[i + 2];
        }
      }
      const n = SS * SS;
      raw[o++] = Math.round(r / n);
      raw[o++] = Math.round(g / n);
      raw[o++] = Math.round(b / n);
    }
  }
  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, W);
  dv.setUint32(4, H);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour
  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const idat = deflateSync(raw, { level: 6 });
  const parts = [
    sig,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", new Uint8Array(idat)),
    pngChunk("IEND", new Uint8Array(0)),
  ];
  const total = parts.reduce((a, p) => a + p.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

// ------------------------------------------------------------- layout
const M = 30; // page margin
const CW = W - 2 * M; // content width

function drawMasthead(): void {
  drawCentered(PAPER_NAME, W / 2, 20, 8, { bold: true });
  drawCentered(EDITION_LINE, W / 2, 88, 1.6, { color: FAINT });
  hRule(M, 106, CW, 4, INK);
  hRule(M, 113, CW, 1, INK);
  drawText(DATE_LINE, M, 122, 2.3, { bold: true });
  const right = STORY_COUNT_LINE;
  drawText(right, M + CW - textWidth(right, 1.4), 126, 1.4, { color: FAINT });
  hRule(M, 148, CW, 1, INK);
}

function drawRail(x: number, y: number, w: number): void {
  drawText("ALSO ON SUNDAY", x, y, 1.5, { bold: true, color: ACCENT });
  hRule(x, y + 16, w, 1.2, INK);
  let cy = y + 26;
  for (const item of RAIL) {
    const prefix = item.place + " - ";
    const pw = drawText(prefix, x, cy, 1.25, { bold: true, color: ACCENT });
    const words = item.text.split(" ");
    let line = "";
    let lineNo = 0;
    for (const word of words) {
      const trial = line === "" ? word : line + " " + word;
      const avail = lineNo === 0 ? w - pw : w;
      if (textWidth(trial, 1.25) <= avail || line === "") {
        line = trial;
      } else {
        drawText(line, lineNo === 0 ? x + pw : x, cy + lineNo * 11, 1.25, {});
        lineNo++;
        line = word;
      }
    }
    if (line !== "") {
      drawText(line, lineNo === 0 ? x + pw : x, cy + lineNo * 11, 1.25, {});
    }
    cy += 29;
  }
}

function drawLead(): void {
  const y = 158;
  const railW = 308;
  const railX = M + CW - railW;
  const textW = CW - railW - 24;
  drawText("THE DAY'S BIG STORY", M, y, 1.5, { bold: true, color: ACCENT });
  const headY = y + 18;
  const used = drawWrapped(LEAD.headline, M, headY, textW, 3.9, 33, { bold: true });
  const bodyY = headY + used + 8;
  drawText(LEAD.dateline + " - ", M, bodyY, 1.8, { bold: true, color: ACCENT });
  drawWrapped(LEAD.body, M, bodyY + 20, textW, 1.8, 15.5, {});
  fillRect(railX - 12, y - 4, 0.8, 196, FAINT);
  drawRail(railX, y, railW);
}

function drawMainStory(story: (typeof MAINS)[number], x: number, y: number, w: number): void {
  drawText(story.dateline, x, y, 1.45, { bold: true, color: ACCENT });
  const used = drawWrapped(story.headline, x, y + 15, w, 1.95, 16.5, { bold: true });
  drawWrapped(story.body, x, y + 15 + used + 4, w, 1.5, 12.5, {});
}

function drawMains(): void {
  const gap = 18;
  const colW = (CW - 2 * gap) / 3;
  const rows = [376, 508];
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      const story = MAINS[r * 3 + c];
      const x = M + c * (colW + gap);
      drawMainStory(story, x, rows[r], colW);
      if (c > 0) {
        fillRect(x - gap / 2, rows[r] - 4, 0.8, 118, FAINT);
      }
    }
  }
  hRule(M, 640, CW, 1, INK);
}

function drawBriefs(): void {
  const headY = 650;
  drawText("THE DAY IN BRIEF", M, headY, 1.8, { bold: true });
  const right = "WIRE REPORTS - TIMES GMT";
  drawText(right, M + CW - textWidth(right, 1.3), headY + 2, 1.3, { color: FAINT });
  hRule(M, headY + 20, CW, 2, INK);
  const top = headY + 30;
  const gap = 26;
  const colW = (CW - gap) / 2;
  const perCol = Math.ceil(BRIEFS.length / 2);
  const rowH = 29;
  for (let i = 0; i < BRIEFS.length; i++) {
    const col = Math.floor(i / perCol);
    const row = i % perCol;
    const x = M + col * (colW + gap);
    const y = top + row * rowH;
    const b = BRIEFS[i];
    const prefix = b.time + " " + b.place + " - ";
    const pw = drawText(prefix, x, y, 1.3, { bold: true, color: ACCENT });
    // First line continues after the prefix; later lines use full width.
    const words = b.text.split(" ");
    let line = "";
    let lineNo = 0;
    let cx = x + pw;
    const avail = (): number => (lineNo === 0 ? colW - pw : colW);
    for (const word of words) {
      const trial = line === "" ? word : line + " " + word;
      if (textWidth(trial, 1.3) <= avail() || line === "") {
        line = trial;
      } else {
        drawText(line, lineNo === 0 ? cx : x, y + lineNo * 11.5, 1.3, {});
        lineNo++;
        line = word;
      }
    }
    if (line !== "") {
      drawText(line, lineNo === 0 ? cx : x, y + lineNo * 11.5, 1.3, {});
    }
    if (col === 0) {
      // column divider drawn once per row band
      fillRect(M + colW + gap / 2, y - 2, 0.8, 24, FAINT);
    }
  }
  drawCentered(SOURCES, W / 2, 980, 1.15, { color: FAINT });
  drawCentered(MARKETS, W / 2, 996, 1.1, { color: FAINT });
}

// --------------------------------------------------------------- main
function main(): void {
  fillRect(0, 0, W, H, PAPER);
  drawMasthead();
  drawLead();
  drawMains();
  drawBriefs();
  const png = encodePng();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  // Clear the output directory's contents only; never remove it:
  // on the grader /output is a mount point and must stay in place.
  for (const name of readdirSync(outDir)) {
    rmSync(join(outDir, name), { recursive: true, force: true });
  }
  writeFileSync(join(outDir, "entry.png"), png);
}

main();
