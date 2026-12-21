/* MapSession — one Visual Map: rule → examples → trap → tip → practice →
   review (key points + recall) → quiz (mcq + trap_fix + speaking) → score.
   Score is persisted by logic/maps.js; needsReview is auto-flagged below 75. */
import React, { useState } from 'react';
import { X, Check, RotateCcw, AlertTriangle, Lightbulb } from 'lucide-react';
import { recordMapScore, NEEDS_REVIEW_BELOW } from '../logic/maps';
import { PronounceButton } from './PronounceButton';

const norm = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[¿?¡!.,;:"'()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export default function MapSession({ map, onClose }) {
  const [phase, setPhase] = useState('learn');
  const [idx, setIdx] = useState(0);
  const [results, setResults] = useState({});
  const [evaluated, setEvaluated] = useState(false);
  const [pick, setPick] = useState('');
  const [fix, setFix] = useState('');
  const [speakScore, setSpeakScore] = useState(null);
  const [finalScore, setFinalScore] = useState(null);

  const quiz = map.quiz || [];
  const item = quiz[idx];

  const resetQuiz = () => {
    setIdx(0);
    setResults({});
    setEvaluated(false);
    setPick('');
    setFix('');
    setSpeakScore(null);
  };

  const finish = (allResults) => {
    const total = quiz.length || 1;
    const passed = Object.values(allResults).filter(Boolean).length;
    const score = Math.round((passed / total) * 100);
    recordMapScore(map.id, score);
    setFinalScore(score);
    setPhase('result');
  };

  const evaluate = (ok) => {
    setResults((r) => ({ ...r, [idx]: ok }));
    setEvaluated(true);
  };

  const next = () => {
    if (idx + 1 < quiz.length) {
      setIdx(idx + 1);
      setEvaluated(false);
      setPick('');
      setFix('');
      setSpeakScore(null);
    } else {
      finish({ ...results, [idx]: Boolean(results[idx]) });
    }
  };

  const wrap = {
    position: 'fixed',
    inset: 0,
    zIndex: 320,
    background: 'var(--bg)',
    overflowY: 'auto',
    padding: 14,
  };

  if (phase === 'result') {
    const passed = finalScore >= 75;
    return (
      <div style={wrap} data-map-session="true" data-map-phase="result" role="dialog" aria-modal="true">
        <div className="rc-wrap" style={{ maxWidth: 480, margin: '0 auto' }}>
          <div className="rc-card rc-slide-up" style={{ padding: 18, textAlign: 'center' }}>
            <div className="rc-eyebrow">نتيجة الخريطة</div>
            <div style={{ fontSize: '2.4rem', fontWeight: 900, color: passed ? 'var(--brand)' : 'var(--amber)' }} data-map-score={finalScore}>
              {finalScore}%
            </div>
            <div className="rc-sub" style={{ marginTop: 6 }}>
              {map.title?.ar}
            </div>
            <div style={{ marginTop: 12, fontSize: '0.86rem', fontWeight: 700, color: passed ? 'var(--brand-ink)' : 'var(--amber-ink)' }}>
              {passed ? 'أحسنت! أتممت الخريطة.' : `النتيجة أقل من ${NEEDS_REVIEW_BELOW}% — ستظهر ضمن «إعادة الأخطاء فقط».`}
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
              <button
                type="button"
                className="rc-btn rc-btn--soft"
                data-map-retry="true"
                onClick={() => {
                  resetQuiz();
                  setPhase('quiz');
                }}
              >
                <RotateCcw size={15} /> إعادة الاختبار
              </button>
              <button type="button" className="rc-btn rc-btn--primary" data-map-close="true" onClick={onClose}>
                <Check size={15} /> عُد إلى الخرائط
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={wrap} data-map-session="true" data-map-phase={phase} role="dialog" aria-modal="true" aria-label={map.title?.ar}>
      <div className="rc-wrap" style={{ maxWidth: 480, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <button
            type="button"
            className="rc-icon-btn"
            data-map-close="true"
            aria-label="إغلاق"
            onClick={onClose}
            style={{ width: 40, height: 40, borderRadius: 12, border: 0, background: 'var(--surface-2)', display: 'grid', placeItems: 'center', cursor: 'pointer' }}
          >
            <X size={18} />
          </button>
          <div style={{ flex: 1 }}>
            <div className="rc-sub" style={{ fontSize: '0.72rem' }}>
              {map.level} · {map.track === 'grammar' ? 'قاعدة' : map.track === 'survival' ? 'أساسيات البقاء' : 'مفردات'}
            </div>
            <div style={{ fontWeight: 800 }}>{map.title?.ar}</div>
            <div className="rc-sub" dir="ltr" style={{ textAlign: 'left', fontSize: '0.78rem' }}>
              {map.title?.es}
            </div>
          </div>
        </div>

        {phase === 'learn' && (
          <div data-map-learn="true" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="rc-card" style={{ padding: 14 }}>
              <div className="rc-eyebrow">القاعدة</div>
              <div style={{ fontWeight: 800, marginTop: 4 }}>{map.rule?.summary_ar}</div>
              <div className="rc-sub" style={{ marginTop: 6, lineHeight: 1.7 }}>{map.rule?.details_ar}</div>
            </div>
            <div className="rc-card" style={{ padding: 14 }}>
              <div className="rc-eyebrow" style={{ marginBottom: 8 }}>أمثلة</div>
              {(map.examples || []).map((ex, i) => (
                <div key={i} style={{ padding: '7px 0', borderBottom: '1px solid var(--line)' }}>
                  <div dir="ltr" style={{ textAlign: 'left', fontWeight: 800 }}>{ex.es}</div>
                  <div className="rc-sub">{ex.ar}</div>
                </div>
              ))}
            </div>
            {map.learner_trap && (
              <div className="rc-card" style={{ padding: 14, border: '1px solid var(--amber)', background: 'var(--amber-soft)' }}>
                <div style={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <AlertTriangle size={15} /> المصيدة الشائعة
                </div>
                <div dir="ltr" style={{ textAlign: 'left', marginTop: 6, color: 'var(--red-ink)', textDecoration: 'line-through' }}>
                  {map.learner_trap.wrong}
                </div>
                <div dir="ltr" style={{ textAlign: 'left', fontWeight: 800, color: 'var(--brand-ink)' }}>
                  ✓ {map.learner_trap.correct}
                </div>
                <div className="rc-sub" style={{ marginTop: 4 }}>{map.learner_trap.note_ar}</div>
              </div>
            )}
            <div className="rc-card" style={{ padding: 14 }}>
              <div style={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Lightbulb size={15} /> نصيحة سريعة
              </div>
              <div className="rc-sub" style={{ marginTop: 4 }}>{map.quick_tip_ar}</div>
              {map.practice_sentence && (
                <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--line)' }}>
                  <div className="rc-eyebrow">جملة التدريب</div>
                  <div dir="ltr" style={{ textAlign: 'left', fontWeight: 800, marginTop: 4 }}>{map.practice_sentence.es}</div>
                  <div className="rc-sub">{map.practice_sentence.ar}</div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                    {(map.practice_sentence.focus_words || []).map((w) => (
                      <span key={w} className="rc-chip" dir="ltr">{w}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <button type="button" className="rc-btn rc-btn--primary rc-btn--lg rc-btn--block" data-map-goto="review" onClick={() => setPhase('review')}>
              إلى المراجعة
            </button>
          </div>
        )}

        {phase === 'review' && (
          <div data-map-review="true" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="rc-card" style={{ padding: 14 }}>
              <div className="rc-eyebrow">أهم النقاط</div>
              <ul style={{ margin: '8px 0 0', paddingInlineStart: 18, lineHeight: 1.9 }}>
                {(map.review?.key_points_ar || []).map((k, i) => <li key={i}>{k}</li>)}
              </ul>
            </div>
            <div className="rc-card" style={{ padding: 14 }}>
              <div className="rc-eyebrow">تذكّر</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                {(map.review?.recall_items || []).map((r, i) => (
                  <span key={i} className="rc-chip" dir="ltr" style={{ fontSize: '0.9rem', padding: '8px 12px' }}>{r}</span>
                ))}
              </div>
            </div>
            <button type="button" className="rc-btn rc-btn--primary rc-btn--lg rc-btn--block" data-map-goto="quiz" onClick={() => setPhase('quiz')}>
              ابدأ الاختبار ({quiz.length} أسئلة)
            </button>
          </div>
        )}

        {phase === 'quiz' && item && (
          <div data-map-quiz="true" data-quiz-type={item.type} data-quiz-index={idx + 1} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="rc-sub" style={{ fontSize: '0.76rem' }}>
              سؤال {idx + 1} من {quiz.length} · {item.type === 'mcq' ? 'اختيار' : item.type === 'trap_fix' ? 'تصحيح' : 'نطق'}
            </div>
            {item.type === 'mcq' && (
              <div className="rc-card" style={{ padding: 14 }}>
                <div style={{ fontWeight: 800, lineHeight: 1.7 }}>{item.question_ar}</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
                  {(item.options || []).map((opt, i) => {
                    const isAnswer = opt === item.answer;
                    const show = evaluated && (opt === pick || isAnswer);
                    return (
                      <button
                        key={i}
                        type="button"
                        className="rc-btn rc-btn--soft"
                        data-quiz-option={i}
                        disabled={evaluated}
                        onClick={() => {
                          setPick(opt);
                          evaluate(opt === item.answer);
                        }}
                        style={{
                          textAlign: 'right',
                          opacity: evaluated && !show ? 0.55 : 1,
                          border: show ? `2px solid ${isAnswer ? 'var(--brand)' : 'var(--red)'}` : undefined,
                        }}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {evaluated && (
                  <div className="rc-sub" data-quiz-feedback="true" style={{ marginTop: 10, lineHeight: 1.7 }}>
                    {results[idx] ? '✓ إجابة صحيحة. ' : `✗ الإجابة الصحيحة: ${item.answer}. `}
                    {item.explanation_ar}
                  </div>
                )}
              </div>
            )}

            {item.type === 'trap_fix' && (
              <div className="rc-card" style={{ padding: 14 }}>
                <div style={{ fontWeight: 800 }}>{item.question_ar || 'صحّح الجملة'}</div>
                <div dir="ltr" style={{ textAlign: 'left', marginTop: 10, fontWeight: 800, color: 'var(--red-ink)', textDecorationLine: evaluated && results[idx] ? 'line-through' : 'none' }}>
                  ✗ {item.error}
                </div>
                <input
                  className="rc-input"
                  dir="ltr"
                  data-quiz-input="true"
                  aria-label="الإجابة"
                  placeholder="اكتب الجملة الصحيحة"
                  value={fix}
                  disabled={evaluated}
                  onChange={(e) => setFix(e.target.value)}
                  style={{ marginTop: 10 }}
                />
                {!evaluated ? (
                  <button type="button" className="rc-btn rc-btn--primary rc-btn--block" data-quiz-check="true" style={{ marginTop: 10 }} onClick={() => evaluate(norm(fix) === norm(item.correct))}>
                    تحقّق
                  </button>
                ) : (
                  <div className="rc-sub" data-quiz-feedback="true" style={{ marginTop: 10, lineHeight: 1.7 }}>
                    {results[idx] ? '✓ إجابة صحيحة. ' : `✗ الصحيح: ${item.correct}. `}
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
                    evaluate(sc != null && sc >= (item.min_score || 80));
                  }}
                />
                {speakScore != null && (
                  <div className="rc-sub" data-quiz-feedback="true" style={{ marginTop: 10, lineHeight: 1.7 }}>
                    {results[idx] ? `✓ نطق جيد (${speakScore}%). ` : `✗ النتيجة ${speakScore}% — المطلوب ${item.min_score || 80}%. `}
                    {item.explanation_ar}
                  </div>
                )}
                {!evaluated && (
                  <button type="button" className="rc-btn rc-btn--ghost rc-btn--sm" data-quiz-skip="true" style={{ marginTop: 8 }} onClick={() => evaluate(false)}>
                    لا أستطيع التسجيل الآن — تخطَّ
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              className="rc-btn rc-btn--primary rc-btn--block"
              data-quiz-next="true"
              disabled={!evaluated}
              onClick={next}
            >
              {idx + 1 < quiz.length ? 'السؤال التالي' : 'أظهر النتيجة'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}



