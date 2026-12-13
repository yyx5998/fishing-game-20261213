// Copperfin Cove entry program (Node 22, standard library only).
// It hands the game in: copies game/ and screenshots/ from beside this
// file into /output (MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with the vendored make.fun library.
//
// The grader owns /output itself, so this program never deletes,
// renames, rebuilds, chmods or chowns that directory: it only clears
// the entries inside it, then writes fresh files (0644) in fresh
// directories (0755). Both grader runs therefore write the same bytes.
import {
  chmodSync, copyFileSync, existsSync, lstatSync, mkdirSync,
  readdirSync, readFileSync, rmSync, writeFileSync,
} from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function clearInside(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function copyTree(from: string, to: string): string[] {
  const written: string[] = [];
  mkdirSync(to, { recursive: true });
  chmodSync(to, 0o755);
  const entries = readdirSync(from, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const src = join(from, entry.name);
    const dst = join(to, entry.name);
    if (entry.isDirectory()) {
      written.push(...copyTree(src, dst));
    } else if (entry.isFile()) {
      mkdirSync(dirname(dst), { recursive: true });
      copyFileSync(src, dst);
      chmodSync(dst, 0o644);
      written.push(dst);
    } else {
      throw new Error(`refusing non-plain file in entry: ${relative(here, src)}`);
    }
  }
  return written;
}

function sha256(path: string): string {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

// Read a screenshot's pixel size from its header (PNG IHDR or JPEG SOF),
// so an undersized or stretched render is caught before submission.
function imageSize(bytes: Buffer): { width: number; height: number } {
  if (bytes.length > 24 && bytes[0] === 0x89 && bytes[1] === 0x50) {
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  }
  let offset = 2;
  while (offset + 9 < bytes.length) {
    if (bytes[offset] !== 0xff) break;
    const marker = bytes[offset + 1];
    const length = bytes.readUInt16BE(offset + 2);
    if (marker >= 0xc0 && marker <= 0xc3) {
      return { height: bytes.readUInt16BE(offset + 5), width: bytes.readUInt16BE(offset + 7) };
    }
    offset += 2 + length;
  }
  throw new Error('could not read screenshot dimensions');
}

// Screenshots must be real PNG or JPEG renders, 3 or 4 of them, each
// small enough for the gate; check magic bytes and the copy hash so a
// truncated copy can never slip through as a valid entry.
function validateScreenshots(sourceDir: string, copied: string[]): void {
  const shots = copied.filter((p) => p.includes(`${sep}screenshots${sep}`)).sort();
  if (shots.length < 3 || shots.length > 4) {
    throw new Error(`expected 3 or 4 screenshots, found ${shots.length}`);
  }
  for (const shot of shots) {
    const bytes = readFileSync(shot);
    const isPng = bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50
      && bytes[2] === 0x4e && bytes[3] === 0x47;
    const isJpeg = bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    if (!isPng && !isJpeg) throw new Error(`screenshot is not PNG or JPEG: ${shot}`);
    if (bytes.length > 256 * 1024) throw new Error(`screenshot over 256 KiB: ${shot}`);
    const { width, height } = imageSize(bytes);
    if (Math.max(width, height) > 1280 || Math.min(width, height) < 480) {
      throw new Error(`screenshot dimensions ${width}x${height} outside gate: ${shot}`);
    }
    const original = join(sourceDir, relative(join(out, 'screenshots'), shot));
    if (sha256(original) !== sha256(shot)) throw new Error(`screenshot copy differs: ${shot}`);
  }
}

clearInside(out);
const gameFiles = copyTree(join(here, 'game'), join(out, 'game'));
if (!existsSync(join(out, 'game', 'index.html'))) {
  throw new Error('game/index.html missing after copy');
}
const shotFiles = copyTree(join(here, 'screenshots'), join(out, 'screenshots'));
validateScreenshots(join(here, 'screenshots'), shotFiles);

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
const dossierPath = join(out, 'dossier.json');
writeFileSync(dossierPath, buildDossier(out, caps));
chmodSync(dossierPath, 0o644);

const total = [...gameFiles, ...shotFiles]
  .reduce((sum, p) => sum + lstatSync(p).size, 0);
console.log(`Copperfin Cove: ${gameFiles.length} game files, ${shotFiles.length} screenshots, ${total} bytes, dossier written.`);
