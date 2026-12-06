// The Sunday Ledger — a one-page broadsheet for Sunday 6 December 2026.
//
// The whole front page is drawn into a supersampled pixel buffer with a
// hand-built 5x7 bitmap typeface (lowercase letters render as small caps),
// then encoded as a PNG by hand. Node standard library only; the output
// is fully deterministic.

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

// ---------------------------------------------------------------- glyphs
// A 5x7 bitmap typeface. Each glyph is seven rows of five cells; '#' is ink.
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
  "'": ["..#..", "..#..", ".#...", ".....", ".....", ".....", "....."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  ";": [".....", ".##..", ".##..", ".....", ".##..", ".##..", ".#..."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "?": [".###.", "#...#", "....#", "..##.", "..#..", ".....", "..#.."],
  "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  "/": ["....#", "....#", "...#.", "..#..", ".#...", "#....", "#...."],
  "(": ["...##", "..#..", ".#...", ".#...", ".#...", "..#..", "...##"],
  ")": ["##...", "..#..", "...#.", "...#.", "...#.", "..#..", "##..."],
  "%": ["##..#", "##.#.", "....#", "...#.", "..#..", ".#...", "#.##."],
  $: ["..#..", ".####", "#.#..", ".###.", "..#.#", "####.", "..#.."],
  "&": [".##..", "#..#.", "#.#..", ".#...", "#.#.#", "#..#.", ".##.#"],
  "+": [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."],
  "*": [".....", "#.#.#", ".###.", "#####", ".###.", "#.#.#", "....."],
  "=": [".....", ".....", "#####", ".....", "#####", ".....", "....."],
  '"': [".#.#.", ".#.#.", ".#.#.", ".....", ".....", ".....", "....."],
  _: [".....", ".....", ".....", ".....", ".....", ".....", "#####"],
};

// ---------------------------------------------------------------- canvas
const W = 1024;
const H = 1024;
const SS = 2; // supersampling factor
const BW = W * SS;
const BH = H * SS;
const buf = new Uint8Array(BW * BH * 3);

type RGB = [number, number, number];
const PAPER: RGB = [248, 243, 230];
const INK: RGB = [22, 19, 15];
const ACCENT: RGB = [150, 30, 26];
const FAINT: RGB = [96, 89, 74];
const TAN: RGB = [233, 224, 200];
const WATER: RGB = [148, 168, 172];
const FLAME: RGB = [196, 84, 20];

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  const x0 = Math.max(0, Math.round(x * SS));
  const y0 = Math.max(0, Math.round(y * SS));
  const x1 = Math.min(BW, Math.round((x + w) * SS));
  const y1 = Math.min(BH, Math.round((y + h) * SS));
  for (let yy = y0; yy < y1; yy++) {
    let i = (yy * BW + x0) * 3;
    for (let xx = x0; xx < x1; xx++) {
      buf[i] = c[0];
      buf[i + 1] = c[1];
      buf[i + 2] = c[2];
      i += 3;
    }
  }
}

function hline(x: number, y: number, w: number, t: number, c: RGB): void {
  fillRect(x, y, w, t, c);
}

function vline(x: number, y: number, h: number, t: number, c: RGB): void {
  fillRect(x, y, t, h, c);
}

function frameRect(x: number, y: number, w: number, h: number, t: number, c: RGB): void {
  fillRect(x, y, w, t, c);
  fillRect(x, y + h - t, w, t, c);
  fillRect(x, y, t, h, c);
  fillRect(x + w - t, y, t, h, c);
}

// A thick straight line, stamped as a chain of small squares.
function drawLine(x0: number, y0: number, x1: number, y1: number, t: number, c: RGB): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.5));
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    fillRect(x0 + dx * f - t / 2, y0 + dy * f - t / 2, t, t, c);
  }
}

function fillCircle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = cy - r; y <= cy + r; y += 0.5) {
    for (let x = cx - r; x <= cx + r; x += 0.5) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r * r) fillRect(x, y, 0.55, 0.55, c);
    }
  }
}

// ------------------------------------------------------------------ text
function isLower(ch: string): boolean {
  return ch >= "a" && ch <= "z";
}

function effScale(ch: string, scale: number): number {
  return isLower(ch) ? scale * 0.78 : scale;
}

function glyphFor(ch: string): string[] {
  if (isLower(ch)) return GLYPHS[ch.toUpperCase()];
  return GLYPHS[ch] ?? GLYPHS["?"];
}

function textWidth(text: string, scale: number): number {
  let w = 0;
  for (const ch of text) w += 6 * effScale(ch, scale);
  return w;
}

function drawGlyph(rows: string[], x: number, y: number, s: number, c: RGB, bold: boolean): void {
  const pw = bold ? s * 1.38 : s * 0.92;
  const ph = s * 0.92;
  for (let r = 0; r < 7; r++) {
    const row = rows[r];
    for (let col = 0; col < 5; col++) {
      if (row[col] === "#") fillRect(x + col * s, y + r * s, pw, ph, c);
    }
  }
}

// Draws text with its top at y; returns the advance width consumed.
function drawText(text: string, x: number, y: number, scale: number, c: RGB, bold = false): number {
  let cx = x;
  for (const ch of text) {
    const s = effScale(ch, scale);
    const yOff = 7 * scale - 7 * s; // small caps sit on the same baseline
    drawGlyph(glyphFor(ch), cx, y + yOff, s, c, bold);
    cx += 6 * s;
  }
  return cx - x;
}

function drawTextCentered(text: string, cx: number, y: number, scale: number, c: RGB, bold = false): void {
  drawText(text, cx - textWidth(text, scale) / 2, y, scale, c, bold);
}

function drawTextRight(text: string, right: number, y: number, scale: number, c: RGB, bold = false): void {
  drawText(text, right - textWidth(text, scale), y, scale, c, bold);
}

// Greedy word wrap. widthFor gives the available width for each line index.
function wrapLines(
  text: string,
  scale: number,
  bold: boolean,
  widthFor: (line: number) => number,
): string[] {
  const words = text.split(/\s+/).filter((w) => w.length > 0);
  const lines: string[] = [];
  let cur = "";
  for (const word of words) {
    const trial = cur === "" ? word : cur + " " + word;
    if (cur === "" || textWidth(trial, scale) <= widthFor(lines.length)) {
      cur = trial;
    } else {
      lines.push(cur);
      cur = word;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}

// ------------------------------------------------------------------- png
const CRC_TABLE = ((): Uint32Array => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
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
          const i = ((y * SS + sy) * BW + (x * SS + sx)) * 3;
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
  ihdr[9] = 2; // colour type: truecolour RGB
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

// --------------------------------------------------------------- layout
const M = 30; // page margin
const CW = 964; // content width

// A brick-red bar with the label reversed out of it in paper colour.
function kicker(x: number, y: number, label: string, scale: number): void {
  const h = 7 * scale + 9;
  fillRect(x, y, textWidth(label, scale) + 16, h, ACCENT);
  drawText(label, x + 8, y + (h - 7 * scale) / 2, scale, PAPER, true);
}

function drawMasthead(): void {
  frameRect(12, 12, W - 24, H - 24, 2.2, INK);
  frameRect(19, 19, W - 38, H - 38, 0.8, INK);
  drawTextCentered(PAPER_NAME, W / 2, 28, 8.6, INK, true);
  drawText("VOL. I - NO. 6", M, 93, 1.3, FAINT);
  drawTextCentered(EDITION_LINE, W / 2, 92, 1.5, ACCENT, true);
  drawTextRight("PRICE: ONE DAY OF NEWS", M + CW, 93, 1.3, FAINT);
  hline(M, 112, CW, 4.5, INK);
  hline(M, 120, CW, 1, INK);
  drawText(DATE_LINE, M, 128, 2.2, INK, true);
  drawTextRight("33 STORIES - ONE DAY - ONE PAGE", M + CW, 130, 1.5, ACCENT, true);
  hline(M, 150, CW, 1, INK);
}

// The strait schematic: a tan panel, a water lane pinched between two
// ink coasts, and five tankers ablaze along it.
function drawStraitPanel(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, TAN);
  fillRect(x + 10, y + 44, w - 20, 26, WATER);
  // Coasts.
  drawLine(x + 10, y + 40, x + 0.45 * w, y + 48, 2.5, INK);
  drawLine(x + 0.45 * w, y + 48, x + w - 10, y + 52, 2.5, INK);
  drawLine(x + 10, y + 82, x + 0.5 * w, y + 72, 2.5, INK);
  drawLine(x + 0.5 * w, y + 72, x + w - 10, y + 68, 2.5, INK);
  // Tankers with flames.
  for (const f of [0.1, 0.28, 0.46, 0.64, 0.82]) {
    const sx = x + f * w;
    const sy = y + 58;
    fillRect(sx, sy, 30, 6, INK); // hull
    fillRect(sx + 21, sy - 4, 6, 4, INK); // cabin
    fillCircle(sx + 10, sy - 11, 6.5, FLAME);
    fillCircle(sx + 10, sy - 9, 3.2, ACCENT);
    fillCircle(sx + 17, sy - 18, 3.6, FLAME);
  }
  drawText("IRAN", x + 12, y + 8, 1.5, INK, true);
  drawTextRight("STRAIT OF HORMUZ", x + w - 12, y + 8, 1.5, INK, true);
  drawText("THE EMIRATES", x + 12, y + h - 18, 1.4, INK, true);
  drawTextRight("TRAFFIC 40% OF NORMAL", x + w - 12, y + h - 16, 1.15, ACCENT, true);
  frameRect(x, y, w, h, 1.4, INK);
}

function drawLead(): void {
  kicker(M, 158, "THE DAY'S BIG STORY", 1.4);
  const textW = 582;
  // Headline.
  const head = wrapLines(LEAD.headline, 4.1, true, () => textW);
  head.forEach((ln, i) => drawText(ln, M, 186 + i * 36, 4.1, INK, true));
  // Body with a drop cap: first three lines indent around it.
  const bodyY = 186 + head.length * 36 + 8;
  drawText(LEAD.body.charAt(0), M, bodyY, 5.2, ACCENT, true);
  const indent = 6 * 5.2 + 9;
  const rest = LEAD.body.slice(1);
  const body = wrapLines(rest, 1.85, false, (i) => (i < 3 ? textW - indent : textW));
  body.forEach((ln, i) =>
    drawText(ln, M + (i < 3 ? indent : 0), bodyY + i * 16, 1.85, INK),
  );
  drawText("- " + LEAD.dateline, M, bodyY + body.length * 16 + 8, 1.4, FAINT, true);
  // Right column: panel, caption, rail.
  const px = 638;
  drawStraitPanel(px, 186, 356, 112);
  const caption =
    "THE STRAIT, DRAWN FROM THE WIRE REPORTS: FIVE TANKERS ABLAZE ALONG THE SHIPPING LANE.";
  const cap = wrapLines(caption, 1.12, false, () => 356);
  cap.forEach((ln, i) => drawText(ln, px, 304 + i * 10.5, 1.12, FAINT));
  const railY = 304 + cap.length * 10.5 + 5;
  drawText("ALSO ON SUNDAY", px, railY, 1.3, ACCENT, true);
  hline(px, railY + 13, 356, 1, INK);
  let ry = railY + 19;
  for (const item of RAIL) {
    const prefix = item.place + " - ";
    const pw = textWidth(prefix, 1.02);
    drawText(prefix, px, ry, 1.02, ACCENT, true);
    const lines = wrapLines(item.text, 1.02, false, (i) => (i === 0 ? 356 - pw : 356));
    lines.forEach((ln, i) => drawText(ln, px + (i === 0 ? pw : 0), ry + i * 9.5, 1.02, INK));
    ry += 20;
  }
}

function drawMains(): void {
  kicker(M, 472, "AROUND THE WORLD", 1.3);
  const colX = [30, 357, 684];
  const colW = 309;
  const rowY = [498, 600];
  MAINS.forEach((story, idx) => {
    const r = Math.floor(idx / 3);
    const c = idx % 3;
    const x = colX[c];
    const y = rowY[r];
    const inverted = idx === 1; // Fort Hood, reversed out of ink
    if (inverted) fillRect(x - 8, y - 6, colW + 16, 106, INK);
    drawText(story.dateline, x, y, 1.4, inverted ? FLAME : ACCENT, true);
    const head = wrapLines(story.headline, 1.8, true, () => colW);
    head.forEach((ln, i) =>
      drawText(ln, x, y + 15 + i * 15, 1.8, inverted ? PAPER : INK, true),
    );
    const bodyY = y + 15 + head.length * 15 + 4;
    const body = wrapLines(story.body, 1.35, false, () => colW);
    body.forEach((ln, i) =>
      drawText(ln, x, bodyY + i * 10.2, 1.35, inverted ? TAN : INK),
    );
  });
  // Faint column dividers in the second row (the first row's middle
  // column is the inverted panel, which needs no divider).
  vline(348, 606, 88, 0.8, FAINT);
  vline(675, 606, 88, 0.8, FAINT);
  hline(M, 704, CW, 2, INK);
}

function drawBriefs(): void {
  kicker(M, 716, "THE DAY IN BRIEF - WIRE REPORTS, TIMES GMT", 1.3);
  const colW = 469;
  BRIEFS.forEach((b, i) => {
    const col = i < 10 ? 0 : 1;
    const row = i % 10;
    const x = M + col * (colW + 26);
    const y = 742 + row * 20.5;
    // Time badge: brick-red block, time reversed out of it.
    fillRect(x, y, 38, 11, ACCENT);
    drawText(b.time, x + 4, y + 2, 1.0, PAPER, true);
    const prefix = b.place + " - ";
    const pw = textWidth(prefix, 1.05);
    drawText(prefix, x + 44, y + 1, 1.05, ACCENT, true);
    const lines = wrapLines(b.text, 1.05, false, (li) =>
      li === 0 ? colW - 44 - pw : colW,
    );
    lines.forEach((ln, li) =>
      drawText(ln, li === 0 ? x + 44 + pw : x, y + 1 + li * 9.5, 1.05, INK),
    );
  });
}

function drawFooter(): void {
  drawTextCentered(SOURCES, W / 2, 950, 1.1, FAINT);
  fillRect(M, 962, CW, 30, INK);
  drawTextCentered(MARKETS, W / 2, 971, 1.35, PAPER, true);
}

// ----------------------------------------------------------------- main
function main(): void {
  fillRect(0, 0, W, H, PAPER);
  drawMasthead();
  drawLead();
  drawMains();
  drawBriefs();
  drawFooter();
  const png = encodePng();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  // Clear the output directory's contents only; never remove the
  // directory itself (on the grader it is a mount point).
  for (const name of readdirSync(outDir)) {
    rmSync(join(outDir, name), { recursive: true, force: true });
  }
  writeFileSync(join(outDir, "entry.png"), png);
}

main();
