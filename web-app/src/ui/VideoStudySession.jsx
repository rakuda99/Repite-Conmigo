/* VideoStudySession — one video lesson from D:\DTikTok_Learning:
   watch (video + synced Arabic caption) → vocabulary → sentences →
   drills → quiz (mcq + trap_fix + speaking) → score (needsReview < 75%). */
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { X, Check, RotateCcw, Sparkles, ListChecks, Play, Pause, Volume2, VolumeX } from 'lucide-react';
import { PronounceButton } from './PronounceButton';
import { recordVideoScore, NEEDS_REVIEW_BELOW } from '../logic/videoStudy';

const BASE = import.meta.env.BASE_URL || '/';
const assetUrl = (p) => {
  if (!p) return '';
  if (/^https?:|^data:|^blob:/.test(p)) return p;
  return `${BASE}${String(p).replace(/^\//, '')}`;
};
const norm = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[¿?¡!.,;:"'()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const fmtTime = (s) => {
  const sec = Math.max(0, Math.floor(Number(s) || 0));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
};

const STEPS = [
  ['watch', 'الفيديو'],
  ['vocab', 'المفردات'],
  ['sentences', 'الجمل'],
  ['drills', 'تدريب'],
  ['quiz', 'اختبار'],
];

export default function VideoStudySession({ video, onClose }) {
  const [phase, setPhase] = useState('watch');
  const [time, setTime] = useState(0);
  const videoRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);

  /* drills */
  const [drillState, setDrillState] = useState({});
  /* quiz */
  const [qIdx, setQIdx] = useState(0);
  const [qResults, setQResults] = useState({});
  const [qEvaluated, setQEvaluated] = useState(false);
  const [pick, setPick] = useState('');
  const [fix, setFix] = useState('');
  const [speakScore, setSpeakScore] = useState(null);
  const [finalScore, setFinalScore] = useState(null);

  const quiz = video.quiz || [];
  const item = quiz[qIdx];
  const subs = video.subtitles || [];

  const currentLine = useMemo(() => {
    if (!subs.length) return null;
    return subs.find((s) => time >= s.start_sec && time < s.end_sec) || (time > subs[subs.length - 1].end_sec ? subs[subs.length - 1] : subs[0]);
  }, [subs, time]);

  const seek = useCallback((sec) => {
    const v = videoRef.current;
    setTime(sec);
    if (v) {
      try {
        v.currentTime = sec;
        v.play().catch(() => {});
      } catch {}
    }
  }, []);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      const next = !m;
      if (videoRef.current) videoRef.current.muted = next;
      return next;
    });
  }, []);

  const drillPassed = useMemo(() => Object.values(drillState).filter((d) => d?.ok).length, [drillState]);

  const finish = useCallback(() => {
    const drillTotal = (video.drills || []).length;
    const quizTotal = quiz.length;
    const total = drillTotal + quizTotal;
    const passed = drillPassed + Object.values(qResults).filter(Boolean).length;
    const score = total ? Math.round((passed / total) * 100) : 0;
    recordVideoScore(video.id, score);
    setFinalScore(score);
    setPhase('result');
  }, [video.drills, quiz.length, drillPassed, qResults, video.id]);

  const evaluateQ = (ok) => {
    setQResults((r) => ({ ...r, [qIdx]: ok }));
    setQEvaluated(true);
  };
  const nextQ = () => {
    if (qIdx + 1 < quiz.length) {
      setQIdx(qIdx + 1);
      setQEvaluated(false);
      setPick('');
      setFix('');
      setSpeakScore(null);
    } else {
      finish();
    }
  };

  const reset = () => {
    setQIdx(0);
    setQResults({});
    setQEvaluated(false);
    setPick('');
    setFix('');
    setSpeakScore(null);
    setDrillState({});
    setFinalScore(null);
    setPhase('quiz');
  };

  const wrap = { position: 'fixed', inset: 0, zIndex: 320, background: '#f7f5ef', overflowY: 'auto', padding: '8px 8px 20px' };
  const header = (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
      <button
        type="button"
        data-video-close="true"
        aria-label="إغلاق"
        onClick={onClose}
        style={{ width: 30, height: 30, borderRadius: 9, border: 0, background: 'var(--surface-2)', display: 'grid', placeItems: 'center', cursor: 'pointer', flexShrink: 0 }}
      >
        <X size={15} />
      </button>
      <div style={{ flex: 1, minWidth: 0, fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {video.title_ar}
      </div>
      <div className="rc-sub" style={{ fontSize: '0.66rem', whiteSpace: 'nowrap', flexShrink: 0 }}>
        {STEPS.find(([k]) => k === phase)?.[1] || (phase === 'result' ? 'النتيجة' : '')} · {Math.round(video.duration_sec || 0)}ث
      </div>
    </div>
  );

  if (phase === 'result') {
    const passed = finalScore >= 75;
    return (
      <div style={wrap} data-video-session="true" data-video-phase="result">
        <div className="rc-wrap" style={{ maxWidth: 480, margin: '0 auto' }}>
          <div className="rc-card rc-slide-up" style={{ padding: 18, textAlign: 'center' }}>
            <div className="rc-eyebrow">نتيجة الدرس</div>
            <div style={{ fontSize: '2.4rem', fontWeight: 900, color: passed ? 'var(--brand)' : 'var(--amber)' }} data-video-score={finalScore}>
              {finalScore}%
            </div>
            <div className="rc-sub" style={{ marginTop: 6 }}>{video.title_ar}</div>
            <div style={{ marginTop: 12, fontSize: '0.86rem', fontWeight: 700, color: passed ? 'var(--brand-ink)' : 'var(--amber-ink)' }}>
              {passed ? 'أحسنت! أتممت الدرس.' : `النتيجة أقل من ${NEEDS_REVIEW_BELOW}% — ستظهر ضمن «يحتاج مراجعة».`}
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
              <button type="button" className="rc-btn rc-btn--soft" data-video-retry="true" onClick={reset}>
                <RotateCcw size={15} /> إعادة الاختبار
              </button>
              <button type="button" className="rc-btn rc-btn--primary" data-video-done="true" onClick={onClose}>
                <Check size={15} /> عُد إلى الفيديوهات
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={wrap} data-video-session="true" data-video-phase={phase}>
      <div className="rc-wrap" style={{ maxWidth: 480, margin: '0 auto' }}>
        {header}

        {/* compact stage tabs (small): jump between الفيديو/المفردات/الجمل/تدريب/اختبار */}
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 6 }} data-video-steps="true">
          {STEPS.map(([k, label]) => {
            const active = k === phase;
            return (
              <button
                key={k}
                type="button"
                data-video-step={k}
                onClick={() => {
                  if (phase !== k) setPhase(k);
                }}
                style={{
                  fontFamily: 'inherit',
                  fontSize: '0.64rem',
                  fontWeight: 700,
                  padding: '3px 8px',
                  borderRadius: 999,
                  border: `1px solid ${active ? 'var(--brand)' : 'var(--line)'}`,
                  background: active ? 'var(--brand-soft)' : 'var(--surface)',
                  color: active ? 'var(--brand-ink)' : 'var(--ink-3)',
                  cursor: 'pointer',
                  lineHeight: 1.4,
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        {phase === 'watch' && (
          <div data-video-watch="true">
            <div>
              <video
                ref={videoRef}
                src={assetUrl(video.local_path)}
                playsInline
                muted={muted}
                preload="metadata"
                onClick={togglePlay}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
                style={{ width: 'calc(100% + 16px)', marginInline: -8, aspectRatio: '16 / 9', maxHeight: '52dvh', background: '#000', borderRadius: 10, objectFit: 'contain', display: 'block', cursor: 'pointer' }}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '8px 2px 0' }}>
              <button type="button" className="rc-btn rc-btn--soft rc-btn--sm" data-video-play="true" aria-label={playing ? 'إيقاف' : 'تشغيل'} onClick={togglePlay}>
                {playing ? <Pause size={15} /> : <Play size={15} />}
              </button>
              <span className="rc-sub" dir="ltr" style={{ fontSize: '0.72rem', fontVariantNumeric: 'tabular-nums' }}>
                {fmtTime(time)} / {fmtTime(video.duration_sec || 0)}
              </span>
              <input
                type="range"
                min={0}
                max={Math.max(1, Math.round(video.duration_sec || 1))}
                step={1}
                value={Math.round(time)}
                aria-label="موضع الفيديو"
                onChange={(e) => seek(Number(e.target.value))}
                style={{ flex: 1, accentColor: 'var(--brand)', direction: 'ltr' }}
              />
              <button type="button" className="rc-btn rc-btn--soft rc-btn--sm" data-video-mute="true" aria-label={muted ? 'إلغاء الكتم' : 'كتم'} onClick={toggleMute}>
                {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
              </button>
            </div>
            {currentLine && (
              <div
                data-video-caption="true"
                dir="rtl"
                style={{
                  margin: '8px 0 0',
                  height: 160,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 4,
                  textAlign: 'center',
                  background: 'var(--surface-2)',
                  borderRadius: 12,
                  padding: '8px 14px',
                  overflow: 'hidden',
                }}
              >
                <div
                  dir="ltr"
                  style={{
                    fontWeight: 800,
                    fontSize: '1.08rem',
                    lineHeight: 1.35,
                    display: '-webkit-box',
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {currentLine.es}
                </div>
                <div
                  style={{
                    fontWeight: 800,
                    fontSize: '1rem',
                    lineHeight: 1.45,
                    color: 'var(--brand-ink)',
                    display: '-webkit-box',
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {currentLine.ar}
                </div>
              </div>
            )}
            <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {subs.map((s, i) => {
                return (
                  <button
                    key={i}
                    type="button"
                    data-video-line={i}
                    onClick={() => seek(s.start_sec)}
                    style={{
                      textAlign: 'right',
                      border: '1px solid var(--line)',
                      background: 'var(--surface)',
                      borderRadius: 10,
                      padding: '7px 10px',
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                    }}
                  >
                    <div dir="ltr" style={{ textAlign: 'left', fontSize: '0.94rem', fontWeight: 800 }}>{s.es}</div>
                    <div style={{ fontSize: '0.86rem', fontWeight: 600, marginTop: 3 }}>{s.ar}</div>
                  </button>
                );
              })}
            </div>
            <button type="button" className="rc-btn rc-btn--primary rc-btn--block rc-btn--lg" data-video-goto="vocab" style={{ marginTop: 12 }} onClick={() => setPhase('vocab')}>
              التالي: المفردات
            </button>
          </div>
        )}

        {phase === 'vocab' && (
          <div data-video-vocab="true">
            {(video.vocabulary || []).map((v, i) => (
              <div key={i} className="rc-card" style={{ padding: 12, marginBottom: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span dir="ltr" style={{ fontWeight: 900, fontSize: '1.05rem' }}>{v.word}</span>
                  {v.gender && (
                    <span className="rc-chip" style={{ fontSize: '0.66rem', padding: '2px 8px' }}>
                      {v.gender === 'f' ? 'مؤنّث' : 'مذكّر'}
                      {v.plural ? ` · ${v.plural}` : ''}
                    </span>
                  )}
                  <span className="rc-chip rc-chip--blue" style={{ fontSize: '0.66rem', padding: '2px 8px' }}>{v.pos}</span>
                </div>
                <div style={{ marginTop: 4 }}>{v.ar}</div>
                {v.phonetic_ar && <div className="rc-sub" style={{ fontSize: '0.74rem' }}>النطق: {v.phonetic_ar}</div>}
                <div style={{ marginTop: 6 }}>
                  <PronounceButton text={v.word} label="تدرّب على النطق" compact />
                </div>
              </div>
            ))}
            {!(video.vocabulary || []).length && <div className="rc-sub" style={{ padding: 16, textAlign: 'center' }}>لا توجد مفردات لهذا الفيديو بعد.</div>}
            <button type="button" className="rc-btn rc-btn--primary rc-btn--block rc-btn--lg" data-video-goto="sentences" style={{ marginTop: 8 }} onClick={() => setPhase('sentences')}>
              التالي: الجمل
            </button>
          </div>
        )}

        {phase === 'sentences' && (
          <div data-video-sentences="true">
            {(video.sentences || []).map((s, i) => (
              <button
                key={i}
                type="button"
                data-video-sentence={i}
                onClick={() => { if (s.start_sec != null) seek(s.start_sec); }}
                style={{ display: 'block', width: '100%', textAlign: 'right', border: '1px solid var(--line)', background: 'var(--surface)', borderRadius: 10, padding: '8px 10px', marginBottom: 6, cursor: 'pointer', fontFamily: 'inherit' }}
              >
                <div dir="ltr" style={{ textAlign: 'left', fontWeight: 800 }}>{s.es}</div>
                <div className="rc-sub">{s.ar}</div>
                {s.tip_ar && (
                  <div className="rc-sub" style={{ marginTop: 4, color: 'var(--brand-ink)' }}>💡 {s.tip_ar}</div>
                )}
              </button>
            ))}
            <button type="button" className="rc-btn rc-btn--primary rc-btn--block rc-btn--lg" data-video-goto="drills" style={{ marginTop: 8 }} onClick={() => setPhase('drills')}>
              التالي: التدريب
            </button>
          </div>
        )}

        {phase === 'drills' && (
          <div data-video-drills="true">
            {(video.drills || []).map((d, i) => {
              const st = drillState[i] || {};
              return (
                <div key={i} className="rc-card" style={{ padding: 14, marginBottom: 10 }} data-drill={i} data-drill-type={d.type}>
                  <div className="rc-eyebrow">{d.type === 'fill_blank' ? 'أكمل الفراغ' : 'ترجمة'}</div>
                  <div style={{ fontWeight: 800, marginTop: 4, lineHeight: 1.7 }}>{d.prompt_ar}</div>
                  {d.type === 'fill_blank' && d.sentence && (
                    <div dir="ltr" style={{ textAlign: 'left', marginTop: 8, fontWeight: 800 }}>{d.sentence}</div>
                  )}
                  <input
                    className="rc-input"
                    dir="ltr"
                    data-drill-input={i}
                    aria-label={`إجابة التدريب ${i + 1}`}
                    placeholder="اكتب الإجابة بالإسبانية"
                    value={st.value || ''}
                    disabled={st.checked}
                    onChange={(e) => setDrillState((s) => ({ ...s, [i]: { value: e.target.value, checked: false, ok: false } }))}
                    style={{ marginTop: 10 }}
                  />
                  {!st.checked ? (
                    <button
                      type="button"
                      className="rc-btn rc-btn--primary rc-btn--block"
                      data-drill-check={i}
                      style={{ marginTop: 8 }}
                      onClick={() => {
                        const ok = norm(st.value) === norm(d.answer);
                        setDrillState((s) => ({ ...s, [i]: { ...s[i], checked: true, ok } }));
                      }}
                    >
                      تحقّق
                    </button>
                  ) : (
                    <div className="rc-sub" data-drill-feedback={i} style={{ marginTop: 8, lineHeight: 1.7 }}>
                      {st.ok ? '✓ إجابة صحيحة.' : `✗ الإجابة الصحيحة: ${d.answer}.`} {d.hint_ar ? `(${d.hint_ar})` : ''}
                    </div>
                  )}
                </div>
              );
            })}
            {!(video.drills || []).length && <div className="rc-sub" style={{ padding: 12 }}>لا توجد تمارين لهذا الفيديو بعد.</div>}
            <button type="button" className="rc-btn rc-btn--primary rc-btn--block rc-btn--lg" data-video-goto="quiz" style={{ marginTop: 8 }} onClick={() => setPhase('quiz')}>
              التالي: الاختبار ({quiz.length} أسئلة)
            </button>
          </div>
        )}

        {phase === 'quiz' && item && (
          <div data-video-quiz="true" data-quiz-type={item.type} data-quiz-index={qIdx + 1}>
            <div className="rc-sub" style={{ fontSize: '0.76rem', marginBottom: 6 }}>
              سؤال {qIdx + 1} من {quiz.length} · {item.type === 'mcq' ? 'اختيار' : item.type === 'trap_fix' ? 'تصحيح' : 'نطق'}
            </div>
            {item.type === 'mcq' && (
              <div className="rc-card" style={{ padding: 14 }}>
                <div style={{ fontWeight: 800, lineHeight: 1.7 }}>{item.question_ar}</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
                  {(item.options || []).map((opt, i) => {
                    const isAnswer = opt === item.answer;
                    const show = qEvaluated && (opt === pick || isAnswer);
                    return (
                      <button
                        key={i}
                        type="button"
                        className="rc-btn rc-btn--soft"
                        data-quiz-option={i}
                        disabled={qEvaluated}
                        onClick={() => {
                          setPick(opt);
                          evaluateQ(opt === item.answer);
                        }}
                        style={{ textAlign: 'right', opacity: qEvaluated && !show ? 0.55 : 1, border: show ? `2px solid ${isAnswer ? 'var(--brand)' : 'var(--red)'}` : undefined }}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {qEvaluated && (
                  <div className="rc-sub" data-quiz-feedback="true" style={{ marginTop: 10, lineHeight: 1.7 }}>
                    {qResults[qIdx] ? '✓ إجابة صحيحة. ' : `✗ الإجابة الصحيحة: ${item.answer}. `}
                    {item.explanation_ar}
                  </div>
                )}
              </div>
            )}

            {item.type === 'trap_fix' && (
              <div className="rc-card" style={{ padding: 14 }}>
                <div style={{ fontWeight: 800 }}>{item.question_ar || 'صحّح الجملة'}</div>
                <div dir="ltr" style={{ textAlign: 'left', marginTop: 10, fontWeight: 800, color: 'var(--red-ink)' }}>✗ {item.error || item.prompt_es}</div>
                <input
                  className="rc-input"
                  dir="ltr"
                  data-quiz-input="true"
                  aria-label="الإجابة"
                  placeholder="اكتب الجملة الصحيحة"
                  value={fix}
                  disabled={qEvaluated}
                  onChange={(e) => setFix(e.target.value)}
                  style={{ marginTop: 10 }}
                />
                {!qEvaluated ? (
                  <button type="button" className="rc-btn rc-btn--primary rc-btn--block" data-quiz-check="true" style={{ marginTop: 10 }} onClick={() => evaluateQ(norm(fix) === norm(item.correct || item.answer))}>
                    تحقّق
                  </button>
                ) : (
                  <div className="rc-sub" data-quiz-feedback="true" style={{ marginTop: 10, lineHeight: 1.7 }}>
                    {qResults[qIdx] ? '✓ إجابة صحيحة. ' : `✗ الصحيح: ${item.correct || item.answer}. `}
                    {item.explanation_ar}
                  </div>
                )}
              </div>
            )}

            {item.type === 'speaking' && (
              <div className="rc-card" style={{ padding: 14, textAlign: 'center' }}>
                <div className="rc-eyebrow">انطق العبارة</div>
                <div dir="ltr" style={{ textAlign: 'left', fontWeight: 800, fontSize: '1.05rem', margin: '10px 0' }}>{item.prompt_es}</div>
                <PronounceButton
                  text={item.prompt_es}
                  label="سجّل نطقك"
                  onResult={(res) => {
                    const sc = res?.score ?? null;
                    setSpeakScore(sc);
                    evaluateQ(sc != null && sc >= (item.min_score || 80));
                  }}
                />
                {speakScore != null && (
                  <div className="rc-sub" data-quiz-feedback="true" style={{ marginTop: 10, lineHeight: 1.7 }}>
                    {qResults[qIdx] ? `✓ نطق جيد (${speakScore}%). ` : `✗ النتيجة ${speakScore}% — المطلوب ${item.min_score || 80}%. `}
                    {item.explanation_ar}
                  </div>
                )}
                {!qEvaluated && (
                  <button type="button" className="rc-btn rc-btn--ghost rc-btn--sm" data-quiz-skip="true" style={{ marginTop: 8 }} onClick={() => evaluateQ(false)}>
                    لا أستطيع التسجيل الآن — تخطَّ
                  </button>
                )}
              </div>
            )}

            <button type="button" className="rc-btn rc-btn--primary rc-btn--block" data-quiz-next="true" disabled={!qEvaluated} onClick={nextQ} style={{ marginTop: 10 }}>
              {qIdx + 1 < quiz.length ? 'السؤال التالي' : 'أظهر النتيجة'}
            </button>
          </div>
        )}

        {phase === 'quiz' && !item && (
          <div className="rc-card" style={{ padding: 14, textAlign: 'center' }}>
            <ListChecks size={20} />
            <div style={{ fontWeight: 800, marginTop: 6 }}>لا توجد أسئلة اختبار لهذا الفيديو</div>
            <button type="button" className="rc-btn rc-btn--primary" style={{ marginTop: 10 }} onClick={finish}>
              <Sparkles size={15} /> أظهر النتيجة
            </button>
          </div>
        )}
      </div>
    </div>
  );
}







