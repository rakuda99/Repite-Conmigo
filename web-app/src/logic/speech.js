// ─────────────────────────────────────────────────────────
// SAFE PLATFORM INIT: Static imports are resolved at build
// time by Vite. Runtime calls are guarded by isNative()
// and null checks to prevent crash if the native bridge
// fails (Capacitor 6 ↔ Plugin v5 compatibility).
// ─────────────────────────────────────────────────────────

import { Capacitor as _Capacitor } from '@capacitor/core';
import { TextToSpeech as _TextToSpeech } from '@capacitor-community/text-to-speech';
import { SpeechRecognition as _SpeechRecognition } from '@capacitor-community/speech-recognition';
import { getPrefs, setPref, SPEEDS } from './prefs';

const Capacitor = _Capacitor || null;
const TextToSpeech = _TextToSpeech || null;
const SpeechRecognition = _SpeechRecognition || null;

function isNative() {
  try {
    return Capacitor && typeof Capacitor.isNativePlatform === 'function' && Capacitor.isNativePlatform();
  } catch (e) {
    return false;
  }
}

/* ---------------- speech rate (backed by prefs) ---------------- */
export function getStoredSpeechRate() {
  const rate = Number(getPrefs().speed);
  return SPEEDS.includes(rate) ? rate : 1.0;
}

export function setStoredSpeechRate(rate) {
  const n = Number(rate);
  setPref('speed', SPEEDS.includes(n) ? n : 1.0);
  try {
    window.dispatchEvent(new CustomEvent('repite_speech_rate_changed', { detail: n }));
  } catch (e) {}
}

/* ---------------- voices ---------------- */
let cachedVoices = null;

/**
 * Normalised list of installed Spanish voices.
 * { id, name, lang, native, index?, uri? }
 */
export async function getSpanishVoices(force = false) {
  if (cachedVoices && !force) return cachedVoices;

  const out = [];

  if (isNative() && TextToSpeech) {
    try {
      const res = await TextToSpeech.getSupportedVoices();
      const voices = (res && res.voices) || [];
      voices.forEach((v, i) => {
        const lang = v.lang || '';
        if (!/^es/i.test(lang)) return;
        out.push({
          id: `native:${i}`,
          name: v.name || `${lang} ${i + 1}`,
          lang,
          native: true,
          index: i,
          uri: null,
        });
      });
    } catch (e) {
      console.warn('getSupportedVoices failed', e);
    }
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      const voices = window.speechSynthesis.getVoices() || [];
      voices.forEach((v) => {
        if (!v.lang || !/^es/i.test(v.lang)) return;
        out.push({
          id: `web:${v.voiceURI || v.name}`,
          name: v.name || v.lang,
          lang: v.lang,
          native: false,
          index: null,
          uri: v.voiceURI || v.name,
        });
      });
    } catch (e) {}
  }

  cachedVoices = out;
  return out;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    cachedVoices = null;
  };
}

function resolveWebVoice(prefs) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;
  if (prefs.voiceURI) {
    const byUri = voices.find((v) => v.voiceURI === prefs.voiceURI || v.name === prefs.voiceURI);
    if (byUri) return byUri;
  }
  return (
    voices.find((v) => v.lang === 'es-ES' || v.lang === 'es_ES') ||
    voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('es')) ||
    voices.find((v) => v.name && /spanish|español/i.test(v.name)) ||
    null
  );
}

/* ---------------- TTS ---------------- */
export async function playTTS(text, language = 'es-ES', onComplete = null, rate = null) {
  if (!text) {
    if (onComplete) onComplete();
    return;
  }
  const prefs = getPrefs();
  const effectiveRate = rate !== null && rate !== undefined ? Number(rate) : getStoredSpeechRate();

  if (isNative() && TextToSpeech) {
    try {
      /* stop anything still queued, otherwise a previous word keeps speaking
         over the new card (the «claro / vale» mismatch) */
      try {
        await TextToSpeech.stop();
      } catch (e) {}
      const options = {
        text,
        lang: language,
        rate: effectiveRate,
        pitch: 1.0,
      };
      if (Number.isInteger(prefs.voiceIndex)) options.voice = prefs.voiceIndex;
      await TextToSpeech.speak(options);
      if (onComplete) onComplete();
    } catch (e) {
      console.error('Capacitor TTS Error:', e);
      playWebTTS(text, language, effectiveRate, onComplete);
    }
    return;
  }

  playWebTTS(text, language, effectiveRate, onComplete);
}

function playWebTTS(text, language, rate, onComplete) {
  if (!('speechSynthesis' in window)) {
    console.error('Text-to-speech not supported in this browser.');
    if (onComplete) onComplete();
    return;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = language;
  utterance.rate = rate;

  const voice = resolveWebVoice(getPrefs());
  if (voice && (language.startsWith('es') || language === 'es-ES')) utterance.voice = voice;

  if (onComplete) utterance.onend = () => onComplete();
  utterance.onerror = (e) => {
    // "interrupted" is normal when a new utterance starts
    if (e && e.error !== 'interrupted' && e.error !== 'canceled') console.warn('TTS Error:', e.error || e);
    if (onComplete) onComplete(e);
  };

  window.speechSynthesis.speak(utterance);
}

/** Preview a specific voice without changing the saved preference. */
export async function previewVoice(voice, text = 'Hola, bienvenido a Repite Conmigo.') {
  const prefs = getPrefs();
  const effectiveRate = getStoredSpeechRate();

  if (isNative() && TextToSpeech) {
    try {
      const options = { text, lang: 'es-ES', rate: effectiveRate, pitch: 1.0 };
      if (voice && Number.isInteger(voice.index)) options.voice = voice.index;
      else if (Number.isInteger(prefs.voiceIndex)) options.voice = prefs.voiceIndex;
      await TextToSpeech.speak(options);
      return true;
    } catch (e) {
      console.warn('previewVoice native failed', e);
    }
  }

  if (!('speechSynthesis' in window)) return false;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'es-ES';
  utterance.rate = effectiveRate;
  if (voice && voice.uri) {
    const match = (window.speechSynthesis.getVoices() || []).find(
      (v) => v.voiceURI === voice.uri || v.name === voice.uri
    );
    if (match) utterance.voice = match;
  }
  window.speechSynthesis.speak(utterance);
  return true;
}

export function playSentenceWithKaraoke(text, language = 'es-ES', rate = null, onWordBoundary = null, onComplete = null) {
  const prefs = getPrefs();
  const effectiveRate = rate !== null && rate !== undefined ? Number(rate) : getStoredSpeechRate();

  if (isNative() && TextToSpeech) {
    const options = { text, lang: language, rate: effectiveRate, pitch: 1.0 };
    if (Number.isInteger(prefs.voiceIndex)) options.voice = prefs.voiceIndex;

    TextToSpeech.speak(options)
      .then(() => {
        if (onComplete) onComplete();
      })
      .catch((e) => {
        console.error(e);
        if (onComplete) onComplete(e);
      });

    return () => {
      try {
        TextToSpeech.stop();
      } catch (e) {}
    };
  }

  if (!('speechSynthesis' in window)) {
    if (onComplete) onComplete();
    return () => {};
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = language;
  utterance.rate = effectiveRate;

  const voice = resolveWebVoice(prefs);
  if (voice && (language.startsWith('es') || language === 'es-ES')) utterance.voice = voice;

  const words = text.split(' ').filter(Boolean);
  let curIndex = 0;
  const wordRanges = words.map((w, idx) => {
    const start = text.indexOf(w, curIndex);
    const end = start !== -1 ? start + w.length : curIndex + w.length;
    curIndex = end;
    return { start, end, index: idx, word: w };
  });

  let boundaryFired = false;
  utterance.onboundary = (event) => {
    boundaryFired = true;
    if (typeof event.charIndex === 'number') {
      const found = wordRanges.find((r) => event.charIndex >= r.start && event.charIndex <= r.end);
      if (found && onWordBoundary) onWordBoundary(found.index);
    }
  };

  const estimatedDurationMs = Math.max(500, (text.length * 75) / effectiveRate);
  const stepMs = Math.max(120, estimatedDurationMs / Math.max(1, words.length));
  let stepIdx = 0;

  const fallbackInterval = setInterval(() => {
    if (!boundaryFired && stepIdx < words.length) {
      if (onWordBoundary) onWordBoundary(stepIdx);
      stepIdx += 1;
    }
  }, stepMs);

  let isCompleted = false;
  const finish = (err) => {
    if (isCompleted) return;
    isCompleted = true;
    if (fallbackInterval) clearInterval(fallbackInterval);
    if (onWordBoundary) onWordBoundary(-1);
    if (onComplete) onComplete(err);
  };

  utterance.onend = () => finish();
  utterance.onerror = (e) => {
    if (e && e.error !== 'interrupted' && e.error !== 'canceled') console.warn('TTS Error:', e.error || e);
    finish(e);
  };

  window.speechSynthesis.speak(utterance);

  return () => {
    if (fallbackInterval) clearInterval(fallbackInterval);
    window.speechSynthesis.cancel();
  };
}

export async function stopTTS() {
  if (isNative() && TextToSpeech) {
    try {
      await TextToSpeech.stop();
    } catch (e) {
      console.error(e);
    }
    return;
  }

  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

/* ---------------- STT (unchanged contract) ---------------- */
export async function startSTT(language = 'es-ES', onResult, onError, onEnd) {
  if (isNative() && SpeechRecognition) {
    try {
      const hasPermission = await SpeechRecognition.checkPermissions();
      if (hasPermission.speechRecognition !== 'granted') {
        const req = await SpeechRecognition.requestPermissions();
        if (req.speechRecognition !== 'granted') {
          if (onError) onError('Microphone permission denied');
          if (onEnd) onEnd();
          return null;
        }
      }

      SpeechRecognition.start({
        language,
        maxResults: 1,
        prompt: 'حدثني بالإسبانية...',
        partialResults: false,
        popup: false,
      })
        .then((result) => {
          if (result && result.matches && result.matches.length > 0) {
            if (onResult) onResult(result.matches[0], true);
          }
          if (onEnd) onEnd();
        })
        .catch((e) => {
          console.error('Capacitor Speech Error:', e);
          if (onError) onError(e.message || 'Error occurred');
          if (onEnd) onEnd();
        });

      return {
        stop: () => {
          try {
            SpeechRecognition.stop();
          } catch (e) {}
        },
      };
    } catch (e) {
      console.error('Capacitor STT init error:', e);
      if (onError) onError(e.message);
      if (onEnd) onEnd();
      return null;
    }
  }

  const WebSpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!WebSpeechRecognition) {
    if (onError) onError('Speech recognition not supported in this browser.');
    if (onEnd) onEnd();
    return null;
  }

  const recognition = new WebSpeechRecognition();
  recognition.lang = language;
  recognition.continuous = false;
  recognition.interimResults = true;

  recognition.onresult = (event) => {
    let finalTranscript = '';
    let interimTranscript = '';

    for (let i = event.resultIndex; i < event.results.length; ++i) {
      if (event.results[i].isFinal) finalTranscript += event.results[i][0].transcript;
      else interimTranscript += event.results[i][0].transcript;
    }

    if (onResult) onResult(finalTranscript || interimTranscript, finalTranscript !== '');
  };

  recognition.onerror = (event) => {
    if (onError) onError(event.error);
  };

  recognition.onend = () => {
    if (onEnd) onEnd();
  };

  try {
    recognition.start();
    return recognition;
  } catch (e) {
    console.error(e);
    if (onError) onError(e.message);
    if (onEnd) onEnd();
    return null;
  }
}
