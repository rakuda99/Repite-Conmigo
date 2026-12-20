/* Every file in this folder is a video lesson (see tools/video-study).
   Dropping a new <id>.json here + its mp4 under public/assets/videos/tiktok/
   is all that is needed for the app to pick it up. */
const modules = import.meta.glob('./*.json', { eager: true, import: 'default' });

export const VIDEO_LESSONS = Object.values(modules)
  .filter((v) => v && v.id)
  .sort((a, b) => (a.title_ar || '').localeCompare(b.title_ar || '', 'ar'));

export default VIDEO_LESSONS;
