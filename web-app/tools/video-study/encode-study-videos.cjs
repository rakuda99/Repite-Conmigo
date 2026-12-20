/**
 * encode-study-videos.cjs — copies the TikTok clips into the app as 540x960
 * H.264/AAC files (resumable; skips files already present).
 *   node web-app/tools/video-study/encode-study-videos.cjs
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const SRC_DIR = 'D:/DTikTok_Learning';
const OUT_DIR = path.resolve(__dirname, '..', '..', 'public/assets/videos/tiktok');
const FFMPEG = 'D:/tools/ffmpeg/ffmpeg-master-latest-win64-gpl/bin/ffmpeg.exe';

fs.mkdirSync(OUT_DIR, { recursive: true });
const files = fs.readdirSync(SRC_DIR).filter((f) => f.endsWith('.mp4')).sort();
let done = 0;
for (const f of files) {
  const id = (f.match(/\[(\d+)\]/) || [])[1];
  if (!id) continue;
  const out = path.join(OUT_DIR, `${id}.mp4`);
  if (fs.existsSync(out)) { done += 1; continue; }
  execFileSync(FFMPEG, ['-y', '-i', path.join(SRC_DIR, f),
    '-vf', 'scale=540:960:force_original_aspect_ratio=decrease,pad=540:960:(ow-iw)/2:(oh-ih)/2',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '31', '-r', '24',
    '-c:a', 'aac', '-b:a', '48k', '-ac', '1', '-movflags', '+faststart', out], { stdio: 'ignore' });
  done += 1;
  console.log(`[${done}/${files.length}] ${id} ${(fs.statSync(out).size / 1048576).toFixed(2)} MB`);
}
console.log('encoded:', files.length);
