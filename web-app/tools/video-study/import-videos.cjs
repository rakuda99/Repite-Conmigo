/**
 * import-videos.cjs — one command to add new videos in the future:
 *   1. encodes every new mp4 from D:\DTikTok_Learning into
 *      public/assets/videos/tiktok/<clip-id>.mp4 (540x960, skip existing)
 *   2. ensures a transcript (.srt in the folder, else local Whisper)
 *   3. builds the study JSON under src/data/videoStudy/<clip-id>.json
 *
 *   node web-app/tools/video-study/import-videos.cjs
 *
 * Add videos to D:\DTikTok_Learning (name must contain "[<clip-id>]") and re-run.
 */
const path = require('path');
const { execFileSync } = require('child_process');

for (const script of ['encode-study-videos.cjs', 'build-study.cjs']) {
  console.log('▶', script);
  execFileSync(process.execPath, [path.join(__dirname, script)], { stdio: 'inherit' });
}
console.log('✓ done — rebuild the app (npm run build, cap sync) to ship the new videos.');
