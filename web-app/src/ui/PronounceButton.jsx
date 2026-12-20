import React, { useCallback, useRef, useState } from 'react';
import { Mic, Square, RotateCw, Sparkles } from 'lucide-react';
import { evaluatePronunciation, } from '../logic/pronunciationEvaluator';
import { startSTT } from '../logic/speech';

/**
 * Record + score pronunciation for one phrase.
 * Self-contained: no props beyond the target text, so it can be dropped into
 * the lesson "learn" step, the story reader or the study screen.
 */
export function PronounceButton({ text, label = 'تدرّب على النطق', compact = false, onResult = null }) {
  const [recording, setRecording] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const mediaRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const transcriptRef = useRef('');

  const finish = useCallback((r) => {
    setResult(r);
    if (onResult) onResult(r);
  }, [onResult]);

  const stopTracks = () => {
    if (streamRef.current) {
      try {
        streamRef.current.getTracks().forEach((t) => t.stop());
      } catch (e) {}
      streamRef.current = null;
    }
  };

  const stop = useCallback(() => {
    setRecording(false);
    if (mediaRef.current && mediaRef.current.state !== 'inactive') {
      try {
        mediaRef.current.stop();
      } catch (e) {}
    }
  }, []);

  const start = useCallback(async () => {
    if (recording) {
      stop();
      return;
    }
    setError('');
    setResult(null);
    transcriptRef.current = '';

    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('no mic');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const rec = new MediaRecorder(stream);
      mediaRef.current = rec;
      rec.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = async () => {
        stopTracks();
        if (!chunksRef.current.length) return;
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setEvaluating(true);
        try {
          let res = await evaluatePronunciation(blob, text || '', transcriptRef.current);
          if (!res || res.isInconclusive) {
            const startedAt = Date.now();
            while (!transcriptRef.current && Date.now() - startedAt < 1600) {
              await new Promise((r) => setTimeout(r, 120));
            }
            if (transcriptRef.current) res = await evaluatePronunciation(blob, text || '', transcriptRef.current);
          }
          finish(res);
        } catch (e) {
          finish({ score: null, grade: 'تعذّر التحليل', feedback: 'أعد المحاولة.' });
        } finally {
          setEvaluating(false);
        }
      };

      rec.start();
      setRecording(true);

      try {
        startSTT(
          'es-ES',
          (t) => {
            transcriptRef.current = t || transcriptRef.current;
          },
          () => {},
          () => {}
        );
      } catch (e) {}
    } catch (e) {
      setRecording(false);
      setError('تعذر فتح الميكروفون — تحقق من الصلاحيات.');
    }
  }, [recording, stop, text, onResult, finish]);

  const color =
    result?.score == null
      ? 'var(--ink-3)'
      : result.score >= 85
        ? 'var(--brand)'
        : result.score >= 70
          ? 'var(--amber)'
          : 'var(--red)';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
      <button
        type="button"
        onClick={start}
        aria-label={recording ? 'إيقاف التسجيل' : label}
        style={{
          minHeight: compact ? 40 : 48,
          padding: compact ? '0 14px' : '0 18px',
          borderRadius: 'var(--r-full)',
          border: 0,
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          fontWeight: 800,
          fontSize: compact ? '0.8rem' : '0.88rem',
          fontFamily: 'inherit',
          background: recording ? 'var(--red)' : 'var(--brand-soft)',
          color: recording ? '#fff' : 'var(--brand-ink)',
          transition: 'all .15s ease',
        }}
      >
        {evaluating ? (
          <RotateCw size={16} className="animate-spin" />
        ) : recording ? (
          <Square size={16} />
        ) : (
          <Mic size={16} />
        )}
        {evaluating ? 'جاري التحليل…' : recording ? 'أوقف وأقيّم' : label}
      </button>

      {recording && (
        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--red-ink)' }}>🔴 تحدث الآن…</span>
      )}

      {result && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '6px 12px',
            borderRadius: 'var(--r-sm)',
            background: 'var(--surface-2)',
            maxWidth: '100%',
          }}
        >
          <Sparkles size={14} style={{ color, flexShrink: 0 }} />
          <span style={{ fontWeight: 800, color, fontSize: '0.9rem' }}>
            {result.score == null ? '—' : `${result.score}%`}
          </span>
          <span style={{ fontSize: '0.76rem', color: 'var(--ink-2)' }}>
            {result.grade}
          </span>
        </div>
      )}

      {error && <span style={{ fontSize: '0.75rem', color: 'var(--red-ink)' }}>{error}</span>}
    </div>
  );
}


