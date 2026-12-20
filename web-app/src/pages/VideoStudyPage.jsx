import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, RotateCcw, CheckCircle2, AlertTriangle, Film } from 'lucide-react';
import { TopBar } from '../ui/TopBar';
import VideoStudySession from '../ui/VideoStudySession';
import {
  allVideoLessons,
  getVideoStudyProgress,
  VIDEO_STUDY_EVENT,
  NEEDS_REVIEW_BELOW,
} from '../logic/videoStudy';

export default function VideoStudyPage() {
  const navigate = useNavigate();
  const [progress, setProgress] = useState(() => getVideoStudyProgress());
  const [onlyReview, setOnlyReview] = useState(false);
  const [active, setActive] = useState(null);

  useEffect(() => {
    const on = () => setProgress(getVideoStudyProgress());
    window.addEventListener(VIDEO_STUDY_EVENT, on);
    return () => window.removeEventListener(VIDEO_STUDY_EVENT, on);
  }, []);

  const videos = useMemo(() => allVideoLessons(), []);
  const reviewCount = videos.filter((v) => progress[v.id]?.needsReview).length;
  const done = videos.filter((v) => progress[v.id]?.isCompleted).length;
  const shown = onlyReview ? videos.filter((v) => progress[v.id]?.needsReview) : videos;

  return (
    <div className="rc-screen" style={{ paddingBottom: 90 }}>
      {active && (
        <VideoStudySession
          video={active}
          onClose={() => {
            setActive(null);
            setProgress(getVideoStudyProgress());
          }}
        />
      )}
      <TopBar title="دروس الفيديو" sub="استمع · مفردات · جمل · تدريب · اختبار" onBack={() => navigate(-1)} />
      <div className="rc-wrap" style={{ paddingTop: 8 }}>
        <div className="rc-card" style={{ padding: 14, marginBottom: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <div style={{ fontWeight: 800 }}>أكملت {done} من {videos.length} فيديو</div>
            <div className="rc-sub" style={{ fontSize: '0.76rem' }}>{Math.round((done / Math.max(1, videos.length)) * 100)}%</div>
          </div>
          <div style={{ height: 8, borderRadius: 6, background: 'var(--surface-2)', overflow: 'hidden', marginTop: 10 }}>
            <div style={{ width: `${Math.round((done / Math.max(1, videos.length)) * 100)}%`, height: '100%', background: 'var(--brand)' }} />
          </div>
          {reviewCount > 0 && (
            <button
              type="button"
              className="rc-btn rc-btn--soft rc-btn--sm"
              data-video-retry-only="true"
              style={{ marginTop: 10 }}
              onClick={() => setOnlyReview((x) => !x)}
            >
              <RotateCcw size={14} /> يحتاج مراجعة ({reviewCount})
            </button>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {shown.map((v) => {
            const st = progress[v.id] || {};
            return (
              <button
                key={v.id}
                type="button"
                className="rc-row"
                data-video-id={v.id}
                dir="rtl"
                style={{ textAlign: 'right', width: '100%', cursor: 'pointer' }}
                onClick={() => setActive(v)}
              >
                <div className="rc-row__icon" style={{ background: 'var(--brand-soft)', color: 'var(--brand-ink)' }}>
                  <Film size={18} />
                </div>
                <div className="rc-row__main">
                  <div className="rc-row__title">{v.title_ar}</div>
                  <div className="rc-row__sub" dir="ltr" style={{ textAlign: 'left' }}>{v.title_es}</div>
                  <div style={{ display: 'flex', gap: 6, marginTop: 4, alignItems: 'center', flexWrap: 'wrap' }}>
                    <span className="rc-chip" style={{ fontSize: '0.68rem', padding: '2px 8px' }}>{Math.round(v.duration_sec || 0)}ث</span>
                    <span className="rc-chip" style={{ fontSize: '0.68rem', padding: '2px 8px' }}>{v.vocabulary?.length || 0} كلمة</span>
                    <span className="rc-chip" style={{ fontSize: '0.68rem', padding: '2px 8px' }}>{(v.quiz?.length || 0) + (v.drills?.length || 0)} سؤال</span>
                    {st.isCompleted && !st.needsReview && (
                      <span style={{ fontSize: '0.72rem', color: 'var(--brand-ink)', display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                        <CheckCircle2 size={13} /> {st.lastScore}%
                      </span>
                    )}
                    {st.needsReview && (
                      <span style={{ fontSize: '0.72rem', color: 'var(--amber-ink)', display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                        <AlertTriangle size={13} /> تحتاج مراجعة ({st.lastAttempt ?? st.lastScore}%)
                      </span>
                    )}
                  </div>
                </div>
                <ChevronLeft size={18} className="rc-row__chev" />
              </button>
            );
          })}
          {!shown.length && (
            <div className="rc-sub" style={{ textAlign: 'center', padding: 20 }}>
              {onlyReview ? 'لا توجد فيديوهات تحتاج مراجعة 🎉' : 'لا توجد فيديوهات بعد.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
