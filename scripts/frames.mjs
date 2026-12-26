// Turns speaker.mp4 into WebP frames for the scroll animation.
// Run with: npm run frames
//
// The video plays OPEN -> CLOSED. We save the frames in reverse, so
// frame-001 is the closed speaker and the last frame is fully open.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const INPUT = 'speaker.mp4';
const OUT = 'public/frames';
const TMP = '.frames-tmp';
const TARGET = 120; // how many frames to keep
const QUALITY = 82; // WebP quality, 0-100

if (!existsSync(INPUT)) {
  console.error(`${INPUT} is missing. Put it in the project folder and try again.`);
  process.exit(1);
}

// Use the ffmpeg on this computer, or the ffmpeg-static package if there is none.
async function findFfmpeg() {
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
    return 'ffmpeg';
  } catch {
    try {
      return (await import('ffmpeg-static')).default;
    } catch {
      console.error('ffmpeg was not found. Run: npm install -D ffmpeg-static');
      process.exit(1);
    }
  }
}
const ffmpeg = await findFfmpeg();
const run = (args) => execFileSync(ffmpeg, ['-v', 'error', ...args], { maxBuffer: 1024 ** 3 });

// 1. Read small grey copies of every frame, to measure how much moves.
const W = 180;
const H = 320;
const grey = run(['-i', INPUT, '-an', '-vf', `scale=${W}:${H},format=gray`, '-f', 'rawvideo', '-']);
const total = grey.length / (W * H);

function motion(a, b) {
  let changed = 0;
  for (let p = 0; p < W * H; p++) {
    if (Math.abs(grey[a * W * H + p] - grey[b * W * H + p]) > 10) changed++;
  }
  return changed;
}

// 2. Cut off the still parts at the start and end of the video.
const MOVING = 40; // fewer changed pixels than this counts as "not moving"
let first = 0;
while (first < total - 1 && motion(first, first + 1) < MOVING) first++;
let last = total - 1;
while (last > first && motion(last, last - 1) < MOVING) last--;

// 3. Drop the frames that add the least movement until TARGET are left.
//    Slow parts lose frames; the fast closing keeps all of its frames.
const keep = [];
for (let i = last; i >= first; i--) keep.push(i); // reversed: closed first
while (keep.length > TARGET) {
  let best = 1;
  let bestMotion = Infinity;
  for (let k = 1; k < keep.length - 1; k++) {
    const m = motion(keep[k - 1], keep[k + 1]);
    if (m < bestMotion) [best, bestMotion] = [k, m];
  }
  keep.splice(best, 1);
}

// 4. Give each frame a position from 0 (closed) to 1 (open), based on movement.
//    A big jump between two frames gets more scroll distance, so speed feels even.
const steps = keep.slice(1).map((f, k) => motion(keep[k], f));
const average = steps.reduce((a, b) => a + b, 0) / steps.length;
let sum = 0;
const positions = [0];
for (const step of steps) {
  sum += Math.max(step, average * 0.35); // a floor, so slow frames still get some scroll
  positions.push(sum);
}

// 5. Save the frames.
rmSync(TMP, { recursive: true, force: true });
rmSync(OUT, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });
mkdirSync(OUT, { recursive: true });
run(['-i', INPUT, '-an', '-fps_mode', 'passthrough', path.join(TMP, '%04d.png')]);

const name = (n) => `frame-${String(n).padStart(3, '0')}.webp`;
keep.forEach((source, k) => {
  run([
    '-i', path.join(TMP, `${String(source + 1).padStart(4, '0')}.png`),
    '-c:v', 'libwebp', '-quality', String(QUALITY), '-compression_level', '6',
    path.join(OUT, name(k + 1)),
  ]);
});
rmSync(TMP, { recursive: true, force: true });

writeFileSync(
  'src/frames.json',
  JSON.stringify({ count: keep.length, positions: positions.map((p) => +(p / sum).toFixed(4)) }) + '\n',
);

const bytes = readdirSync(OUT).reduce((t, f) => t + statSync(path.join(OUT, f)).size, 0);
console.log(`${keep.length} frames from video frames ${first}-${last}, ${(bytes / 1e6).toFixed(2)} MB`);
