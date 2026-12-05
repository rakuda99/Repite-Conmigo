import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Volume2, Check, X, RotateCcw, Headphones, ChevronLeft } from 'lucide-react';

import { TopBar } from '../ui/TopBar';
import { EmptyState } from '../ui/EmptyState';
import { ProgressRing } from '../ui/ProgressRing';
import { playTTS } from '../logic/speech';
import { rate, srsKey } from '../logic/srs';
import { getSavedCustomWords } from '../logic/storage';
import { useDecks } from '../logic/useDecks';
import { useToast } from '../ui/Toast';

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const QUESTIONS = 10;

export const ListenPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { allDecks } = useDecks([]);

  const pool = useMemo(() => {
    const saved = getSavedCustomWords();
    const fromDecks = allDecks.flatMap((d) => d.sentences || []);
    const merged = [...saved, ...fromDecks]
      .map((c) => ({ es: (c.es || c.text || '').trim(), ar: (c.ar || c.translation || '').trim() }))
      .filter((c) => c.es && c.ar);
    const seen = new Set();
    return merged.filter((c) => {
      const k = srsKey(c.es);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }, [allDecks]);

  const [round, setRound] = useState(0);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState(null);
  const [finished, setFinished] = useState(false);
  const timerRef = useRef(null);

  const questions = useMemo(() => {
    const base = shuffle(pool).slice(0, Math.min(QUESTIONS, pool.length));
    return base.map((q) => {
      const others = pool.filter((p) => p.ar !== q.ar);
      const distractors = shuffle(others).slice(0, 3).map((p) => p.ar);
      const options = shuffle([q.ar, ...distractors]);
      return { ...q, options };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pool, round]);

  const current = questions[index];

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const speak = useCallback((text) => {
    if (text) playTTS(text, 'es-ES');
  }, []);

  useEffect(() => {
    if (current) speak(current.es);
  }, [current, speak]);

  const answer = (option) => {
    if (picked !== null || !current) return;
    const correct = option === current.ar;
    setPicked(option);
    if (correct) setScore((s) => s + 1);
    rate(current.es, correct ? 2 : 1, { es: current.es, ar: current.ar });

    timerRef.current = setTimeout(() => {
      setPicked(null);
      if (index + 1 >= questions.length) setFinished(true);
      else setIndex(index + 1);
    }, 850);
  };

  const restart = () => {
    setRound((r) => r + 1);
    setIndex(0);
    setScore(0);
    setPicked(null);
    setFinished(false);
  };

  if (pool.length < 4) {
    return (
      <div className="rc-screen">
        <TopBar title="وضع الاستماع" onBack={() => navigate(-1)} />
        <div className="rc-wrap" style={{ paddingTop: 20 }}>
          <EmptyState
            icon={<Headphones size={26} />}
            title="تحتاج 4 كلمات على الأقل"
            text="أضف كلمات بترجماتها أولًا، ثم ارجع لتدرّب أذنك على التمييز بينها."
            action={
              <button type="button" className="rc-btn rc-btn--primary rc-btn--sm" onClick={() => navigate('/words')}>
                إضافة كلمات
              </button>
            }
          />
        </div>
      </div>
    );
  }

  if (finished) {
    const pct = Math.round((score / questions.length) * 100);
    return (
      <div className="rc-screen">
        <TopBar title="وضع الاستماع" sub="انتهت الجلسة" onBack={() => navigate(-1)} />
        <div className="rc-wrap" style={{ paddingTop: 24, textAlign: 'center' }}>
          <div className="rc-card">
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 10 }}>
              <ProgressRing value={pct} max={100} size={132} thickness={10} color="var(--brand)" track="var(--surface-3)">
                <div style={{ fontSize: '1.75rem', fontWeight: 800 }} className="rc-num">
                  {pct}%
                </div>
              </ProgressRing>
            </div>
            <div className="rc-h2" style={{ marginBottom: 4 }}>
              {pct >= 80 ? 'أذنك ممتازة 🎧' : pct >= 50 ? 'جيد، واصل التدريب' : 'يحتاج استماع أكثر'}
            </div>
            <div className="rc-sub" style={{ marginBottom: 16 }}>
              أجبت بشكل صحيح على {score} من {questions.length}
            </div>
            <button type="button" className="rc-btn rc-btn--primary rc-btn--block" onClick={restart}>
              <RotateCcw size={17} /> جلسة أخرى
            </button>
            <button
              type="button"
              className="rc-btn rc-btn--ghost rc-btn--block"
              style={{ marginTop: 8 }}
              onClick={() => navigate('/')}
            >
              الرئيسية
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rc-screen" style={{ paddingBottom: 24 }}>
      <TopBar
        title="وضع الاستماع"
        sub={`${index + 1} من ${questions.length}`}
        onBack={() => navigate(-1)}
        action={<span className="rc-chip rc-chip--brand">{score} صحيحة</span>}
      />

      <div className="rc-wrap" style={{ paddingTop: 10 }}>
        <div className="rc-progress" style={{ height: 6, marginBottom: 18 }}>
          <div className="rc-progress__bar" style={{ width: `${((index + (picked ? 1 : 0)) / questions.length) * 100}%` }} />
        </div>

        <div className="rc-flash" style={{ minHeight: 190 }}>
          <span className="rc-chip rc-chip--blue">
            <Headphones size={14} /> استمع واختر المعنى
          </span>
          <button
            type="button"
            onClick={() => speak(current.es)}
            aria-label="إعادة الاستماع"
            style={{
              width: 88,
              height: 88,
              borderRadius: '50%',
              border: 0,
              background: 'var(--brand)',
              color: '#fff',
              display: 'grid',
              placeItems: 'center',
              boxShadow: '0 10px 26px var(--brand-ring)',
              cursor: 'pointer',
              margin: '6px 0',
            }}
          >
            <Volume2 size={36} />
          </button>
          <div className="rc-flash__hint">اضغط السماعة لإعادة النطق</div>
        </div>

        <div className="rc-stack rc-gap-10" style={{ marginTop: 16 }}>
          {current.options.map((opt) => {
            const isCorrect = opt === current.ar;
            const isPicked = picked === opt;
            let cls = 'rc-btn rc-btn--ghost rc-btn--block';
            let style = { justifyContent: 'space-between', minHeight: 56 };
            if (picked !== null) {
              if (isCorrect) style = { ...style, background: 'var(--brand-soft)', color: 'var(--brand-ink)', borderColor: 'transparent' };
              else if (isPicked) style = { ...style, background: 'var(--red-soft)', color: 'var(--red-ink)', borderColor: 'transparent' };
              else style = { ...style, opacity: 0.55 };
            }
            return (
              <button key={opt} type="button" className={cls} style={style} onClick={() => answer(opt)} disabled={picked !== null}>
                <span>{opt}</span>
                {picked !== null && isCorrect && <Check size={18} />}
                {picked !== null && isPicked && !isCorrect && <X size={18} />}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className="rc-btn rc-btn--plain rc-btn--sm rc-btn--block"
          style={{ marginTop: 18 }}
          onClick={() => speak(current.es)}
        >
          <Volume2 size={15} /> أعد سماع الكلمة
        </button>

        <button
          type="button"
          className="rc-btn rc-btn--ghost rc-btn--sm rc-btn--block"
          style={{ marginTop: 8 }}
          onClick={() => {
            toast.show('يمكنك إنهاء الجلسة والعودة لاحقًا');
            navigate('/');
          }}
        >
          إنهاء والعودة
          <ChevronLeft size={15} />
        </button>
      </div>
    </div>
  );
};
