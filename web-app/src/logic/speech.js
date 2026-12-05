// ─────────────────────────────────────────────────────────
// SAFE PLATFORM INIT: Static imports are resolved at build
// time by Vite. Runtime calls are guarded by isNative()
// and null checks to prevent crash if the native bridge
// fails (Capacitor 6 ↔ Plugin v5 compatibility).
// ─────────────────────────────────────────────────────────

import { Capacitor as _Capacitor } from '@capacitor/core';
import { TextToSpeech as _TextToSpeech } from '@capacitor-community/text-to-speech';
import { SpeechRecognition as _SpeechRecognition } from '@capacitor-community/speech-recognition';

// Safe references — if the module loaded but the plugin
// registration fails at runtime, these will still be set.
// The guards in isNative() + try/catch in each function
// prevent the actual crash.
const Capacitor = _Capacitor || null;
const TextToSpeech = _TextToSpeech || null;
const SpeechRecognition = _SpeechRecognition || null;

// Helper: check if we're on a native platform safely
function isNative() {
  try {
    return Capacitor && typeof Capacitor.isNativePlatform === 'function' && Capacitor.isNativePlatform();
  } catch (e) {
    return false;
  }
}

// Persistent speech rate helper (shared across learning, stories, and settings)
export function getStoredSpeechRate() {
  try {
    const saved = localStorage.getItem('repite_speech_rate');
    if (saved) {
      const parsed = parseFloat(saved);
      if (!isNaN(parsed) && parsed >= 0.4 && parsed <= 2.0) {
        return parsed;
      }
    }
  } catch (e) {}
  return 1.0;
}

export function setStoredSpeechRate(rate) {
  try {
    localStorage.setItem('repite_speech_rate', String(rate));
    window.dispatchEvent(new CustomEvent('repite_speech_rate_changed', { detail: rate }));
  } catch (e) {}
}

let cachedSpanishVoice = null;

export function getSpanishVoice() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  if (cachedSpanishVoice) return cachedSpanishVoice;

  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;

  // 1. Exact Spanish Spain (es-ES)
  let found = voices.find(v => v.lang === 'es-ES' || v.lang === 'es_ES');
  // 2. Any Spanish dialect (es-*)
  if (!found) found = voices.find(v => v.lang && v.lang.toLowerCase().startsWith('es'));
  // 3. Name includes Spanish or Español
  if (!found) found = voices.find(v => v.name && (/spanish|español/i).test(v.name));

  if (found) {
    cachedSpanishVoice = found;
  }
  return found;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    cachedSpanishVoice = null;
    getSpanishVoice();
  };
}

export async function playTTS(text, language = 'es-ES', onComplete = null, rate = null) {
  const effectiveRate = (rate !== null && rate !== undefined) ? rate : getStoredSpeechRate();

  if (isNative() && TextToSpeech) {
    try {
      await TextToSpeech.speak({
        text: text,
        lang: language,
        rate: effectiveRate,
        pitch: 1.0,
      });
      if (onComplete) onComplete();
    } catch (e) {
      console.error("Capacitor TTS Error:", e);
      // Fallback to web TTS if native fails
      playWebTTS(text, language, effectiveRate, onComplete);
    }
    return;
  }

  // Web fallback
  playWebTTS(text, language, effectiveRate, onComplete);
}

function playWebTTS(text, language, rate, onComplete) {
  if (!('speechSynthesis' in window)) {
    console.error("Text-to-speech not supported in this browser.");
    if (onComplete) onComplete();
    return;
  }
  
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = language;
  utterance.rate = rate;

  const voice = getSpanishVoice();
  if (voice && (language.startsWith('es') || language === 'es-ES')) {
    utterance.voice = voice;
  }
  
  if (onComplete) {
    utterance.onend = () => onComplete();
  }
  utterance.onerror = (e) => {
    console.error("TTS Error:", e);
    if (onComplete) onComplete(e);
  };
  
  window.speechSynthesis.speak(utterance);
}

export function playSentenceWithKaraoke(
  text,
  language = 'es-ES',
  rate = null,
  onWordBoundary = null,
  onComplete = null
) {
  const effectiveRate = (rate !== null && rate !== undefined) ? rate : getStoredSpeechRate();

  if (isNative() && TextToSpeech) {
    TextToSpeech.speak({
      text: text,
      lang: language,
      rate: effectiveRate,
      pitch: 1.0,
    }).then(() => {
      if (onComplete) onComplete();
    }).catch((e) => {
      console.error(e);
      if (onComplete) onComplete(e);
    });
    return () => { try { TextToSpeech.stop(); } catch(e) {} };
  }

  if (!('speechSynthesis' in window)) {
    if (onComplete) onComplete();
    return () => {};
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = language;
  utterance.rate = effectiveRate;

  const voice = getSpanishVoice();
  if (voice && (language.startsWith('es') || language === 'es-ES')) {
    utterance.voice = voice;
  }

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
    if (event.name === 'word' || event.name === '' || typeof event.charIndex === 'number') {
      const cIdx = event.charIndex;
      const found = wordRanges.find(r => cIdx >= r.start && cIdx <= r.end);
      if (found && onWordBoundary) {
        onWordBoundary(found.index);
      }
    }
  };

  // Fallback timer if speech engine does not fire onboundary
  let fallbackInterval = null;
  const estimatedDurationMs = Math.max(500, (text.length * 75) / effectiveRate);
  const stepMs = Math.max(120, estimatedDurationMs / Math.max(1, words.length));
  let stepIdx = 0;

  fallbackInterval = setInterval(() => {
    if (!boundaryFired && stepIdx < words.length) {
      if (onWordBoundary) onWordBoundary(stepIdx);
      stepIdx++;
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
  utterance.onerror = (e) => finish(e);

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

// ─────────────────────────────────────────────────────────
// Speech-to-Text (STT)
// IMPORTANT: Only called from user-gesture handlers (onClick),
// never from useEffect or automatic initialization.
// ─────────────────────────────────────────────────────────
export async function startSTT(language = 'es-ES', onResult, onError, onEnd) {
  if (isNative() && SpeechRecognition) {
    try {
      // Request permissions if needed
      const hasPermission = await SpeechRecognition.checkPermissions();
      if (hasPermission.speechRecognition !== 'granted') {
        const req = await SpeechRecognition.requestPermissions();
        if (req.speechRecognition !== 'granted') {
          if (onError) onError("Microphone permission denied");
          if (onEnd) onEnd();
          return null;
        }
      }

      // Capacitor SpeechRecognition plugin starts listening
      SpeechRecognition.start({
        language: language,
        maxResults: 1,
        prompt: "حدثني بالإسبانية...",
        partialResults: false,
        popup: false,
      }).then(result => {
        if (result && result.matches && result.matches.length > 0) {
           if (onResult) onResult(result.matches[0], true);
        }
        if (onEnd) onEnd();
      }).catch(e => {
        console.error("Capacitor Speech Error:", e);
        if (onError) onError(e.message || 'Error occurred');
        if (onEnd) onEnd();
      });

      // Return a dummy object with a stop method
      return {
        stop: () => { try { SpeechRecognition.stop(); } catch(e) {} }
      };
    } catch (e) {
      console.error("Capacitor STT init error:", e);
      if (onError) onError(e.message);
      if (onEnd) onEnd();
      return null;
    }
  }

  // Web fallback
  const WebSpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  
  if (!WebSpeechRecognition) {
    if (onError) onError("Speech recognition not supported in this browser.");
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
      if (event.results[i].isFinal) {
        finalTranscript += event.results[i][0].transcript;
      } else {
        interimTranscript += event.results[i][0].transcript;
      }
    }
    
    if (onResult) {
      onResult(finalTranscript || interimTranscript, finalTranscript !== '');
    }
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
