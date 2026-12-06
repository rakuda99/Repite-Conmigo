import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, Check, X, ChevronLeft, MessagesSquare } from 'lucide-react';
import { playTTS } from '../logic/speech';

/** Arabic replies used as distractors when a dialogue has too few turns. */
const FALLBACK_DISTRACTORS = [
  'No entiendo, ¿puede repetir?',
  'Lo siento, no sé.',
  'Muchas gracias por todo.',
  'Sí, claro, ahora mismo.',
];

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/**
 * Conversation practice: a short dialogue where every B line must be produced
 * by the learner (pick the right reply). A lines are read automatically.
 */
export function DialogueRunner({ dialogue, onDone, onExit }) {
  const turns = dialogue?.turns || [];

  const questions = useMemo(() => {
    const replies = turns.filter((t) => t.speaker === 'B').map((t) => t.es);
    return turns
      .map((turn, i) => (turn.speaker === 'B' ? { turn, i, prev: turns[i - 1] || null } : null))
      .filter(Boolean)
      .map((q, idx) => {
        const others = [...replies.filter((r) => r !== q.turn.es), ...FALLBACK_DISTRACTORS];
        const options = shuffle([q.turn.es, ...shuffle(others).slice(0, 2)]);
        return { ...q, options, idx };
      });
  }, [turns]);

  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState(null);
  const [correctCount, setCorrect] = useState(0);
  const [finished, setFinished] = useState(false);
  const timerRef = useRef(null);

  const current = questions[step];

  useEffect(() => {
    if (!current) return;
    if (current.prev?.es) playTTS(current.prev.es, 'es-ES');
  }, [current]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const answer = (option) => {
    if (picked || !current) return;
    const ok = option === current.turn.es;
    setPicked(option);
    if (ok) setCorrect((c) => c + 1);
    playTTS(current.turn.es, 'es-ES');

    timerRef.current = setTimeout(() => {
      setPicked(null);
      if (step + 1 >= questions.length) {
        setFinished(true);
        if (onDone) onDone({ correct: correctCount + (ok ? 1 : 0), total: questions.length });
      } else {
        setStep(step + 1);
      }
    }, 1100);
  };

  if (!questions.length) return null;

  if (finished) {
    const acc = Math.round((correctCount / questions.length) * 100);
    return (
      <div className="rc-screen">
        <div className="rc-wrap" style={{ paddingTop: 40, textAlign: 'center' }}>
          <div className="rc-card">
            <div className="rc-h2">{acc >= 70 ? 'محادثة ناجحة 🎉' : 'تحتاج محاولة أخرى'}</div>
            <div className="rc-sub" style={{ margin: '8px 0 16px' }}>
              أجبت بشكل صحيح على {correctCount} من {questions.length}
            </div>
            <button type="button" className="rc-btn rc-btn--primary rc-btn--block" onClick={onExit}>
              العودة إلى المسار
              <ChevronLeft size={18} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="rc-card rc-card--tint" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <MessagesSquare size={16} style={{ color: 'var(--purple)' }} />
        <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>{dialogue?.context || 'محادثة'}</span>
        <span className="rc-chip" style={{ marginInlineStart: 'auto' }}>
          {step + 1}/{questions.length}
        </span>
      </div>

      {/* the prompt line (speaker A) */}
      <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
        <div
          style={{
            maxWidth: '85%',
            background: 'var(--surface-2)',
            borderRadius: '16px 16px 16px 4px',
            padding: '10px 14px',
          }}
        >
          <div className="rc-es" style={{ fontWeight: 700, fontSize: '1.02rem' }} dir="ltr">
            {current.prev?.es || '…'}
          </div>
          {current.prev?.ar && (
            <div className="rc-sub" style={{ fontSize: '0.78rem', marginTop: 2 }}>
              {current.prev.ar}
            </div>
          )}
          <button
            type="button"
            className="rc-iconbtn"
            style={{ width: 30, height: 30, marginTop: 4 }}
            onClick={() => playTTS(current.prev?.es || '', 'es-ES')}
            aria-label="استمع"
          >
            <Volume2 size={15} />
          </button>
        </div>
      </div>

      <div className="rc-sub" style={{ textAlign: 'center', fontSize: '0.82rem', fontWeight: 700 }}>
        ماذا ترد؟ اختر الرد المناسب
      </div>

      <div className="rc-stack rc-gap-10">
        {current.options.map((opt) => {
          const isAnswer = opt === current.turn.es;
          const isPicked = picked === opt;
          let style = { justifyContent: 'space-between', minHeight: 54 };
          if (picked) {
            if (isAnswer) style = { ...style, background: 'var(--brand-soft)', color: 'var(--brand-ink)', borderColor: 'transparent' };
            else if (isPicked) style = { ...style, background: 'var(--red-soft)', color: 'var(--red-ink)', borderColor: 'transparent' };
            else style = { ...style, opacity: 0.5 };
          }
          return (
            <button
              key={opt}
              type="button"
              className="rc-btn rc-btn--ghost rc-btn--block"
              style={style}
              disabled={Boolean(picked)}
              onClick={() => answer(opt)}
            >
              <span className="rc-es" dir="ltr" style={{ textAlign: 'left' }}>
                {opt}
              </span>
              {picked && isAnswer && <Check size={18} />}
              {picked && isPicked && !isAnswer && <X size={18} />}
            </button>
          );
        })}
      </div>

      {picked && (
        <div className="rc-card rc-card--tint" style={{ textAlign: 'center' }}>
          <div className="rc-es" style={{ fontWeight: 700 }} dir="ltr">
            {current.turn.es}
          </div>
          <div className="rc-sub" style={{ marginTop: 2 }}>
            {current.turn.ar}
          </div>
        </div>
      )}
    </div>
  );
}
