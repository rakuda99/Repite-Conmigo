/**
 * encode-study-videos.cjs — copies the TikTok clips into the app as landscape
 * 720x540 (4:3) H.264/AAC files cropped to the centre of the cartoon strip (the important part of
 * the source screen recording). Resumable: skips files already present.
 *   node web-app/tools/video-study/encode-study-videos.cjs [--force]
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const SRC_DIR = 'D:/DTikTok_Learning';
const OUT_DIR = path.resolve(__dirname, '..', '..', 'public/assets/videos/tiktok');
const FFMPEG = 'D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe';
const FFPROBE = 'D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffprobe.exe';
const FORCE = process.argv.includes('--force');

fs.mkdirSync(OUT_DIR, { recursive: true });
const files = fs.readdirSync(SRC_DIR).filter((f) => f.endsWith('.mp4')).sort();
let done = 0;
for (const f of files) {
  const id = (f.match(/\[(\d+)\]/) || [])[1];
  if (!id) continue;
  const out = path.join(OUT_DIR, `${id}.mp4`);
  if (fs.existsSync(out) && !FORCE) { done += 1; continue; }
  const src = path.join(SRC_DIR, f);
  const transcript = path.resolve(__dirname, '..', '..', '..', 'scratch/tt-audio/transcripts', id + '.json');
  if (!fs.existsSync(transcript)) { console.log('skip (not a study-app recording)', id); continue; }
  const w = Number(execFileSync(FFPROBE, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width', '-of', 'csv=p=0:nk=1', src], { encoding: 'utf8' }).trim()) || 1080;
  if (w !== 1080 && w !== 720) { console.log('skip (unsupported layout ' + w + ')', id); continue; }
  const crop = w >= 1000 ? 'crop=1080:610:0:135,crop=813:610:133:0' : 'crop=720:410:0:83,crop=547:410:86:0';
  try {
    execFileSync(FFMPEG, ['-y', '-i', src,
      '-vf', `${crop},scale=720:540:flags=lanczos`,
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '27', '-r', '24',
      '-c:a', 'aac', '-b:a', '48k', '-ac', '1', '-movflags', '+faststart', out], { stdio: 'ignore' });
    done += 1;
    console.log(`[${done}/${files.length}] ${id} ${(fs.statSync(out).size / 1048576).toFixed(2)} MB`);
  } catch (e) {
    console.log('encode failed', id, String(e.message).slice(0, 80));
    fs.rmSync(out, { force: true });
    continue;
  }
}
console.log('encoded:', files.length, '→', (fs.readdirSync(OUT_DIR).filter((x) => x.endsWith('.mp4')).reduce((n, x) => n + fs.statSync(path.join(OUT_DIR, x)).size, 0) / 1048576).toFixed(1), 'MB');


