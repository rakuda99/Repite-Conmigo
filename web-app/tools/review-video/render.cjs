/* Renders the 39-second visual-review clip locally:
 *   data/reviews/lesson_01.json  →  frames (headless Chromium screenshots)
 *                                →  ffmpeg H.264 MP4 (9:16, 720x1280)
 * No AI video service involved; this is the "elegant educational slide" version
 * that ships now and can be replaced by an AI-generated clip later.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const puppeteer = require(path.join(__dirname, '..', '..', 'node_modules', 'puppeteer'));

const ROOT = path.resolve(__dirname, '..', '..', '..');
const WEB = path.join(ROOT, 'web-app');
const REVIEW = path.join(WEB, 'src/data/reviews/lesson_01.json');
const HTML = path.join(__dirname, 'render.html');
const FRAMES = path.join(ROOT, 'scratch/review-video/frames');
const OUT = path.join(WEB, 'public/assets/videos/lesson_01_review.mp4');
const POSTER = path.join(WEB, 'public/assets/videos/lesson_01_poster.png');
const FFMPEG = process.env.FFMPEG || 'D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe';

const FPS = 12;
const W = 720;
const H = 1280;

(async () => {
  const data = JSON.parse(fs.readFileSync(REVIEW, 'utf8'));
  const duration = Number(data.video_config.duration_sec) || 39;
  fs.rmSync(FRAMES, { recursive: true, force: true });
  fs.mkdirSync(FRAMES, { recursive: true });

  const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--allow-file-access-from-files'] });
  const page = await browser.newPage();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error('pageerror:', e.message));
  await page.goto('file:///' + HTML.replace(/\\/g, '/') + '?bare=1', { waitUntil: 'load' });
  await page.evaluate((d) => {
    window.__REVIEW__ = d;
  }, data);

  const total = Math.round(duration * FPS);
  for (let i = 0; i < total; i += 1) {
    const t = i / FPS;
    await page.evaluate((time) => window.renderFrame(time), t);
    await page.screenshot({
      path: path.join(FRAMES, `f_${String(i).padStart(5, '0')}.jpg`),
      type: 'jpeg',
      quality: 88,
    });
    if (i % 60 === 0) console.log(`frame ${i}/${total}`);
  }

  // poster from a nice moment (first line, fully entered)
  await page.evaluate(() => window.renderFrame(1.2));
  await page.screenshot({ path: POSTER, type: 'png' });
  await browser.close();

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  execFileSync(
    FFMPEG,
    [
      '-y',
      '-framerate', String(FPS),
      '-i', path.join(FRAMES, 'f_%05d.jpg'),
      '-c:v', 'libx264',
      '-preset', 'medium',
      '-crf', '26',
      '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart',
      '-vf', `scale=${W}:${H}`,
      OUT,
    ],
    { stdio: 'inherit' }
  );

  const stat = fs.statSync(OUT);
  console.log(`done: ${OUT} (${(stat.size / 1024 / 1024).toFixed(2)} MB, ${duration}s @ ${FPS}fps)`);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});


