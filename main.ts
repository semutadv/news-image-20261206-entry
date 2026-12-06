// The Sunday Ledger - a one-page broadsheet of Sunday 6 December 2026.
// Second design: a premium front page with a drawn strait schematic,
// an inverted panel, kicker bars and a markets band. Renders into a
// pixel buffer with a hand-drawn 5x7 bitmap typeface, supersamples 2x
// for smooth letterforms, and writes a PNG to the output directory.
// Node stdlib only.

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
const INK: RGB = [22, 19, 15];
const ACCENT: RGB = [150, 30, 26];
const FAINT: RGB = [96, 89, 74];
const TAN: RGB = [233, 224, 200];
const WATER: RGB = [148, 168, 172];
const FLAME: RGB = [196, 84, 20];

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

function vRule(x: number, y: number, h: number, thick: number, c: RGB): void {
  fillRect(x, y, thick, h, c);
}

function frameRect(x: number, y: number, w: number, h: number, thick: number, c: RGB): void {
  hRule(x, y, w, thick, c);
  hRule(x, y + h - thick, w, thick, c);
  vRule(x, y, h, thick, c);
  vRule(x + w - thick, y, h, thick, c);
}

// Thick line between two points, drawn as stamped squares.
function drawLine(x0: number, y0: number, x1: number, y1: number, thick: number, c: RGB): void {
  const steps = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    fillRect(x0 + (x1 - x0) * t - thick / 2, y0 + (y1 - y0) * t - thick / 2, thick, thick, c);
  }
}

function fillCircle(cx: number, cy: number, r: number, c: RGB): void {
  for (let yy = -r; yy <= r; yy += 0.5) {
    const half = Math.sqrt(Math.max(0, r * r - yy * yy));
    fillRect(cx - half, cy + yy, half * 2, 0.6, c);
  }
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
  const raw = new Uint8Array(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    let o = y * (1 + W * 3);
    raw[o++] = 0;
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
  ihdr[8] = 8;
  ihdr[9] = 2;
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

// A filled accent bar with paper-coloured label text inside.
function kickerBar(x: number, y: number, label: string, scale = 1.4): number {
  const w = textWidth(label, scale, true) + 16;
  fillRect(x, y, w, 7 * scale + 8, ACCENT);
  drawText(label, x + 8, y + 4, scale, { bold: true, color: PAPER });
  return w;
}

function drawMasthead(): void {
  frameRect(12, 12, W - 24, H - 24, 2.2, INK);
  frameRect(19, 19, W - 38, H - 38, 0.8, INK);
  drawCentered(PAPER_NAME, W / 2, 28, 8.6, { bold: true });
  drawText("VOL. I - NO. 6", M, 96, 1.3, { color: FAINT });
  drawCentered(EDITION_LINE, W / 2, 92, 1.5, { bold: true, color: ACCENT });
  const sc = "PRICE: ONE DAY OF NEWS";
  drawText(sc, M + CW - textWidth(sc, 1.3), 96, 1.3, { color: FAINT });
  hRule(M, 112, CW, 4.5, INK);
  hRule(M, 120, CW, 1, INK);
  drawText(DATE_LINE, M, 128, 2.2, { bold: true });
  const right = "33 STORIES - ONE DAY - ONE PAGE";
  drawText(right, M + CW - textWidth(right, 1.5, true), 131, 1.5, { bold: true, color: ACCENT });
  hRule(M, 150, CW, 1, INK);
}

// Schematic of the strait: two coasts closing around a shipping lane,
// five tankers ablaze along it. Drawn, not photographed.
function drawStraitPanel(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, TAN);
  frameRect(x, y, w, h, 1.4, INK);
  drawText("IRAN", x + 12, y + 8, 1.5, { bold: true });
  const lbl = "STRAIT OF HORMUZ";
  drawText(lbl, x + w - textWidth(lbl, 1.5, true) - 12, y + 8, 1.5, { bold: true });
  // Water lane.
  fillRect(x + 10, y + 44, w - 20, 26, WATER);
  // Coasts bounding the lane.
  drawLine(x + 10, y + 40, x + w * 0.45, y + 48, 2.5, INK);
  drawLine(x + w * 0.45, y + 48, x + w - 10, y + 52, 2.5, INK);
  drawLine(x + 10, y + 82, x + w * 0.5, y + 72, 2.5, INK);
  drawLine(x + w * 0.5, y + 72, x + w - 10, y + 68, 2.5, INK);
  // Five tankers: hulls in the lane, flames above each.
  const ships = [0.10, 0.28, 0.46, 0.64, 0.82];
  for (const f of ships) {
    const sx = x + 12 + f * (w - 52);
    const sy = y + 58;
    fillRect(sx, sy, 30, 6, INK);
    fillRect(sx + 21, sy - 4, 6, 4, INK);
    fillCircle(sx + 10, sy - 9, 5.5, FLAME);
    fillCircle(sx + 10, sy - 7.5, 2.8, ACCENT);
    fillCircle(sx + 14, sy - 14, 3, FLAME);
  }
  drawText("THE EMIRATES", x + 12, y + h - 18, 1.4, { bold: true });
  const tr = "TRAFFIC 40% OF NORMAL";
  drawText(tr, x + w - textWidth(tr, 1.15, true) - 12, y + h - 16, 1.15, { bold: true, color: ACCENT });
}

function drawRailList(x: number, y: number, w: number): void {
  drawText("ALSO ON SUNDAY", x, y, 1.3, { bold: true, color: ACCENT });
  hRule(x, y + 13, w, 1, INK);
  let cy = y + 19;
  for (const item of RAIL) {
    const pw = drawText(item.place + " - ", x, cy, 1.02, { bold: true, color: ACCENT });
    const words = item.text.split(" ");
    let line = "";
    let lineNo = 0;
    for (const word of words) {
      const trial = line === "" ? word : line + " " + word;
      const avail = lineNo === 0 ? w - pw : w;
      if (textWidth(trial, 1.02) <= avail || line === "") {
        line = trial;
      } else {
        drawText(line, lineNo === 0 ? x + pw : x, cy + lineNo * 9.5, 1.02, {});
        lineNo++;
        line = word;
      }
    }
    if (line !== "") drawText(line, lineNo === 0 ? x + pw : x, cy + lineNo * 9.5, 1.02, {});
    cy += 20;
  }
}

function drawLead(): void {
  const y = 158;
  kickerBar(M, y, "THE DAY'S BIG STORY");
  const panelW = 356;
  const panelX = M + CW - panelW;
  const textW = CW - panelW - 26;
  const headY = y + 28;
  const used = drawWrapped(LEAD.headline, M, headY, textW, 4.1, 36, { bold: true });
  const bodyY = headY + used + 10;
  // Drop cap: the body's first letter, large, in accent.
  drawChar(LEAD.body.charAt(0), M, bodyY, 5.2, { bold: true, color: ACCENT });
  const capW = 6 * 5.2 + 8;
  const words = LEAD.body.slice(1).split(" ");
  let line = "";
  let lineNo = 0;
  const lineH = 16;
  for (const word of words) {
    const trial = line === "" ? word : line + " " + word;
    const avail = lineNo < 3 ? textW - capW : textW;
    if (textWidth(trial, 1.85) <= avail || line === "") {
      line = trial;
    } else {
      drawText(line, lineNo < 3 ? M + capW : M, bodyY + lineNo * lineH, 1.85, {});
      lineNo++;
      line = word;
    }
  }
  if (line !== "") drawText(line, lineNo < 3 ? M + capW : M, bodyY + lineNo * lineH, 1.85, {});
  drawText("- " + LEAD.dateline, M, bodyY + (lineNo + 1) * lineH + 6, 1.4, { bold: true, color: FAINT });
  drawStraitPanel(panelX, headY, panelW, 112);
  drawWrapped(
    "THE STRAIT, DRAWN FROM THE WIRE REPORTS: FIVE TANKERS ABLAZE ALONG THE SHIPPING LANE.",
    panelX,
    headY + 118,
    panelW,
    1.12,
    10.5,
    { color: FAINT },
  );
  drawRailList(panelX, headY + 146, panelW);
}

function drawMainStory(story: (typeof MAINS)[number], x: number, y: number, w: number, inverted: boolean): void {
  if (inverted) {
    fillRect(x - 8, y - 6, w + 16, 106, INK);
    drawText(story.dateline, x, y, 1.4, { bold: true, color: FLAME });
    const used = drawWrapped(story.headline, x, y + 15, w, 1.8, 15, { bold: true, color: PAPER });
    drawWrapped(story.body, x, y + 15 + used + 4, w, 1.35, 10.5, { color: TAN });
    return;
  }
  drawText(story.dateline, x, y, 1.4, { bold: true, color: ACCENT });
  const used = drawWrapped(story.headline, x, y + 15, w, 1.8, 15, { bold: true });
  drawWrapped(story.body, x, y + 15 + used + 4, w, 1.35, 10.5, {});
}

function drawMains(): void {
  const y0 = 472;
  kickerBar(M, y0, "AROUND THE WORLD", 1.3);
  const gap = 18;
  const colW = (CW - 2 * gap) / 3;
  const rows = [y0 + 26, y0 + 128];
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      const story = MAINS[r * 3 + c];
      const x = M + c * (colW + gap);
      const inverted = r === 0 && c === 1; // Fort Hood, reversed out of ink
      drawMainStory(story, x, rows[r], colW, inverted);
      if (c > 0 && !inverted && !(r === 0 && c === 2)) {
        vRule(x - gap / 2, rows[r] - 4, 92, 0.8, FAINT);
      }
    }
  }
  hRule(M, rows[1] + 104, CW, 2, INK);
}

function drawBriefs(): void {
  const headY = 716;
  kickerBar(M, headY, "THE DAY IN BRIEF - WIRE REPORTS, TIMES GMT", 1.3);
  const top = headY + 26;
  const gap = 26;
  const colW = (CW - gap) / 2;
  const perCol = Math.ceil(BRIEFS.length / 2);
  const rowH = 20.5;
  for (let i = 0; i < BRIEFS.length; i++) {
    const col = Math.floor(i / perCol);
    const row = i % perCol;
    const x = M + col * (colW + gap);
    const y = top + row * rowH;
    const b = BRIEFS[i];
    // Time badge: accent block with paper numerals.
    fillRect(x, y - 1, 38, 11, ACCENT);
    drawText(b.time, x + 3, y + 1, 1.0, { bold: true, color: PAPER });
    const pw = 44 + drawText(b.place + " - ", x + 44, y, 1.05, { bold: true, color: ACCENT });
    const words = b.text.split(" ");
    let line = "";
    let lineNo = 0;
    for (const word of words) {
      const trial = line === "" ? word : line + " " + word;
      const avail = lineNo === 0 ? colW - pw : colW;
      if (textWidth(trial, 1.05) <= avail || line === "") {
        line = trial;
      } else {
        drawText(line, lineNo === 0 ? x + pw : x, y + lineNo * 9.5, 1.05, {});
        lineNo++;
        line = word;
      }
    }
    if (line !== "") drawText(line, lineNo === 0 ? x + pw : x, y + lineNo * 9.5, 1.05, {});
    if (col === 0) fillRect(M + colW + gap / 2, y - 2, 0.8, 17, FAINT);
  }
}

function drawFooter(): void {
  drawCentered(SOURCES, W / 2, 950, 1.1, { color: FAINT });
  fillRect(M, 962, CW, 30, INK);
  drawCentered(MARKETS, W / 2, 971, 1.35, { bold: true, color: PAPER });
}

// --------------------------------------------------------------- main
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
  // Clear the output directory's contents only; never remove it:
  // on the grader /output is a mount point and must stay in place.
  for (const name of readdirSync(outDir)) {
    rmSync(join(outDir, name), { recursive: true, force: true });
  }
  writeFileSync(join(outDir, "entry.png"), png);
}

main();
