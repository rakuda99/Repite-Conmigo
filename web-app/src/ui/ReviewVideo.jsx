/* =========================================================================
   ReviewVideo.jsx — the 30–45 s «مراجعة مرئية» at the end of a lesson.

   Plays a locally bundled clip (assets/videos/<lesson>_review.mp4) with
   time-aligned Spanish/Arabic captions, highlights the lesson's target words,
   lets the learner replay any line, and closes on the bridge to the next lesson.

   The clip is optional: until it lands, the same captions play on a timer over
   a poster, so the feature can be reviewed and tested today.
   ========================================================================= */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, X, Volume2, VolumeX, ChevronLeft, ChevronRight } from 'lucide-react';

const BASE = import.meta.env.BASE_URL || '/';

const assetUrl = (p) => {
  if (!p) return '';
  if (/^https?:|^data:|^blob:/.test(p)) return p;
  const clean = String(p).replace(/^\//, '');
  return `${BASE}${clean}`;
};

const escapeRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Wraps every target word inside the sentence so it can be styled and replayed. */
function highlight(text, words) {
  const list = (words || []).filter(Boolean).slice().sort((a, b) => b.length - a.length);
  if (!list.length) return [text];
  const re = new RegExp(`(${list.map(escapeRe).join('|')})`, 'gi');
  return String(text || '').split(re);
}

export default function ReviewVideo({ review, onClose, onNext }) {
  const cfg = review?.video_config || {};
  const duration = Number(cfg.duration_sec) || 30;
  const burned = Boolean(cfg.burned_subtitles);
  const videoUrl = assetUrl(cfg.local_path);
  const poster = review?.poster ? assetUrl(review.poster) : assetUrl(cfg.local_path || '').replace(/\.mp4$/i, '_poster.png');

  const videoRef = useRef(null);
  const rafRef = useRef(null);
  const timeRef = useRef(0);
  const [clockKey, setClockKey] = useState(0);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(true);
  /* the clip is silent anyway, and muted autoplay is the only kind a WebView
     allows without a fresh gesture */
  const [muted, setMuted] = useState(true);
  const [videoOk, setVideoOk] = useState(true);
  const [ended, setEnded] = useState(false);

  const subtitles = useMemo(() => review?.subtitles || [], [review]);


  /* position: from the video when it exists, otherwise a local timer */
  const tick = useCallback(() => {
    const v = videoRef.current;
    if (v && videoOk) {
      const ct = Math.max(0, Math.min(duration, v.currentTime));
      timeRef.current = ct;
      setT(ct);
    }
    rafRef.current = requestAnimationFrame(tick);
  }, [videoOk, duration]);

  useEffect(() => {
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [tick]);

  /* start the clip on mount; if the platform refuses, stay paused so the play
     button is the way in */
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = true;
    const p = v.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => setPlaying(false));
    }
  }, []);

  /* fallback clock when no mp4 is present yet */
  useEffect(() => {
    if (videoOk) return undefined;
    if (!playing || ended) return undefined;
    const started = Date.now() - timeRef.current * 1000;
    const id = setInterval(() => {
      const next = Math.max(0, (Date.now() - started) / 1000);
      if (next >= duration) {
        timeRef.current = duration;
        setT(duration);
        setEnded(true);
        setPlaying(false);
      } else {
        timeRef.current = next;
        setT(next);
      }
    }, 100);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoOk, playing, ended, duration, clockKey]);

  useEffect(() => {
    if (t >= duration - 0.05) {
      setEnded(true);
      setPlaying(false);
    }
  }, [t, duration]);

  const active = useMemo(
    () => subtitles.find((s) => t >= s.start_sec && t < s.end_sec) || subtitles[subtitles.length - 1],
    [t, subtitles]
  );

  const seek = useCallback(
    (sec) => {
      const target = Math.max(0, Math.min(duration, sec));
      timeRef.current = target;
      setClockKey((k) => k + 1);
      setEnded(false);
      setT(target);
      const v = videoRef.current;
      if (v && videoOk) {
        try {
          v.currentTime = target;
        } catch {}
      }
    },
    [videoOk, duration]
  );

  const toggle = useCallback(async () => {
    const v = videoRef.current;
    if (ended) {
      seek(0);
      setEnded(false);
      setPlaying(true);
      if (v && videoOk) {
        try {
          await v.play();
        } catch {}
      }
      return;
    }
    setPlaying((p) => {
      const next = !p;
      if (v && videoOk) {
        try {
          if (next) v.play();
          else v.pause();
        } catch {}
      }
      return next;
    });
  }, [ended, seek, videoOk]);

  const replayLine = useCallback(() => {
    if (!active) return;
    seek(active.start_sec);
    setPlaying(true);
    const v = videoRef.current;
    if (v && videoOk) {
      try {
        v.play();
      } catch {}
    }
  }, [active, seek, videoOk]);

  const jumpLine = useCallback(
    (dir) => {
      if (!subtitles.length) return;
      const idx = subtitles.findIndex((s) => s.id === active?.id);
      const next = subtitles[Math.max(0, Math.min(subtitles.length - 1, idx + dir))];
      if (next) seek(next.start_sec);
    },
    [active, subtitles, seek]
  );

  const progress = duration ? Math.round((t / duration) * 100) : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="مراجعة مرئية"
      data-review-video="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 320,
        background: '#0a1210',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'stretch',
        overflowY: 'auto',
      }}
    >
      <div style={{ width: '100%', maxWidth: 480, padding: 14, display: 'flex', flexDirection: 'column', gap: 10, background: '#0a1210' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '1rem', fontWeight: 800, color: '#fff', direction: 'rtl' }}>{review.title_ar}</div>
            <div className="rc-sub" style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.7)', direction: 'ltr', textAlign: 'right' }}>
              {review.title_es}
            </div>
          </div>
          <button
            type="button"
            data-review-close="true"
            aria-label="إغلاق"
            onClick={onClose}
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              border: 0,
              background: 'rgba(255,255,255,0.12)',
              color: '#fff',
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* stage */}
        <div
          data-review-stage="true"
          style={{
            position: 'relative',
            flex: '0 0 auto',
            height: 'min(56dvh, 620px)',
            aspectRatio: '9 / 16',
            maxWidth: '100%',
            margin: '0 auto',
            borderRadius: 18,
            overflow: 'hidden',
            background: '#0b1512',
          }}
        >
          <video
            ref={videoRef}
            src={videoUrl}
            poster={poster}
            playsInline
            muted={muted}
            preload="metadata"
            onError={() => setVideoOk(false)}
            onEnded={() => {
              setEnded(true);
              setPlaying(false);
            }}
            onClick={toggle}
            style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
          />

          {!videoOk && (
            <div
              data-review-placeholder="true"
              style={{
                position: 'absolute',
                inset: 0,
                display: 'grid',
                placeItems: 'center',
                padding: 20,
                textAlign: 'center',
                color: '#fff',
                background: 'linear-gradient(160deg, #16352c, #0c221d)',
                pointerEvents: 'none',
              }}
            >
              <div>
                <div style={{ fontSize: '0.9rem', fontWeight: 800 }}>{review.title_es}</div>
                <div className="rc-sub" style={{ fontSize: '0.72rem', marginTop: 6, color: 'rgba(255,255,255,0.75)' }}>
                  الفيديو لم يُضف بعد — تُعرض الترجمة بالتوقيت الآن.
                </div>
              </div>
            </div>
          )}

          {/* caption */}
          {active && (
            <div
              style={{
                position: 'absolute',
                insetInline: 10,
                bottom: 12,
                textAlign: 'center',
                pointerEvents: 'none',
              }}
            >
              {burned ? (
                /* a real clip with its own burned-in Spanish/English captions only
                   needs the Arabic line from us */
                <div
                  data-review-caption="true"
                  data-review-active-id={active.id}
                  dir="rtl"
                  style={{
                    display: 'inline-block',
                    padding: '8px 14px',
                    borderRadius: 12,
                    background: 'rgba(5, 10, 9, 0.78)',
                    color: '#fff',
                    fontWeight: 800,
                    fontSize: '1rem',
                    lineHeight: 1.6,
                  }}
                >
                  {active.ar}
                </div>
              ) : (
                <>
                  <div
                    data-review-caption="true"
                    data-review-active-id={active.id}
                    dir="ltr"
                    style={{
                      display: 'inline-block',
                      padding: '8px 12px',
                      borderRadius: 12,
                      background: 'rgba(5, 10, 9, 0.72)',
                      color: '#fff',
                      fontWeight: 800,
                      fontSize: '1rem',
                      lineHeight: 1.5,
                    }}
                  >
                    {highlight(active.es, active.target_words).map((part, i) =>
                      (active.target_words || []).some((w) => w.toLowerCase() === String(part).toLowerCase()) ? (
                        <span key={i} data-target-word="true" style={{ color: '#ffd766' }}>
                          {part}
                        </span>
                      ) : (
                        <React.Fragment key={i}>{part}</React.Fragment>
                      )
                    )}
                  </div>
                  <div
                    className="rc-sub"
                    style={{
                      marginTop: 6,
                      color: 'rgba(255,255,255,0.9)',
                      fontSize: '0.86rem',
                      textShadow: '0 1px 6px rgba(0,0,0,0.6)',
                    }}
                  >
                    {active.ar}
                  </div>
                  <div style={{ marginTop: 2, fontSize: '0.68rem', color: 'rgba(255,255,255,0.65)' }}>
                    {active.speaker}
                  </div>
                </>
              )}
            </div>
          )}

          {ended && (
            <div
              data-review-bridge="true"
              style={{
                position: 'absolute',
                inset: 0,
                background: 'rgba(6, 12, 10, 0.82)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 12,
                padding: 22,
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#fff' }}>انتهت المراجعة</div>
              <div className="rc-sub" style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.85)', lineHeight: 1.7 }}>
                {review.next_lesson_bridge_ar}
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                <button type="button" className="rc-btn rc-btn--ghost rc-btn--sm" onClick={() => seek(0)}>
                  <RotateCcw size={14} /> أعِد من البداية
                </button>
                {onNext && (
                  <button type="button" className="rc-btn rc-btn--primary rc-btn--sm" data-review-next="true" onClick={onNext}>
                    الدرس التالي
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* transport */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            data-review-jump="-1"
            aria-label="السطر السابق"
            onClick={() => jumpLine(-1)}
            style={iconBtn}
          >
            <ChevronRight size={18} />
          </button>
          <button
            type="button"
            data-review-play="true"
            aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل'}
            onClick={toggle}
            style={{ ...iconBtn, width: 48, height: 48, background: 'var(--brand)', color: 'var(--on-brand)' }}
          >
            {playing ? <Pause size={20} /> : <Play size={20} />}
          </button>
          <button
            type="button"
            data-review-replay="true"
            aria-label="أعد السطر"
            onClick={replayLine}
            style={{
              ...iconBtn,
              flex: 1,
              width: 'auto',
              height: 48,
              gap: 6,
              fontSize: '0.82rem',
              fontWeight: 800,
              color: '#fff',
            }}
          >
            <RotateCcw size={16} /> أعد السطر
          </button>
          <button
            type="button"
            data-review-jump="1"
            aria-label="السطر التالي"
            onClick={() => jumpLine(1)}
            style={iconBtn}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            aria-label={muted ? 'إلغاء الكتم' : 'كتم'}
            onClick={() => {
              setMuted((m) => !m);
              if (videoRef.current) videoRef.current.muted = !muted;
            }}
            style={iconBtn}
          >
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
        </div>

        {/* progress */}
        <div style={{ height: 6, borderRadius: 4, background: 'rgba(255,255,255,0.16)', overflow: 'hidden' }}>
          <div style={{ width: `${progress}%`, height: '100%', background: 'var(--brand)' }} />
        </div>

        {/* script lines: tap to replay that line */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingBottom: 8 }}>
          {subtitles.map((line) => {
            const isActive = line.id === active?.id;
            return (
              <button
                key={line.id}
                type="button"
                data-review-line={line.id}
                onClick={() => {
                  seek(line.start_sec);
                  setPlaying(true);
                  if (videoRef.current && videoOk) {
                    try {
                      videoRef.current.play();
                    } catch {}
                  }
                }}
                style={{
                  textAlign: 'right',
                  border: `1px solid ${isActive ? 'var(--brand)' : 'rgba(255,255,255,0.12)'}`,
                  background: isActive ? 'rgba(47,125,102,0.28)' : 'rgba(255,255,255,0.04)',
                  color: '#fff',
                  borderRadius: 10,
                  padding: '8px 10px',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                <div dir="ltr" style={{ textAlign: 'left', fontSize: '0.82rem', fontWeight: 700 }}>
                  {line.es}
                </div>
                <div className="rc-sub" style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.72)' }}>
                  {line.ar}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const iconBtn = {
  width: 44,
  height: 44,
  borderRadius: 14,
  border: 0,
  background: 'rgba(255,255,255,0.12)',
  color: '#fff',
  display: 'grid',
  placeItems: 'center',
  cursor: 'pointer',
  flexShrink: 0,
};










