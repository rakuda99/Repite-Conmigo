import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { SpeechRecognition } from '@capacitor-community/speech-recognition';

export async function playTTS(text, language = 'es-ES', onComplete = null, rate = 0.9) {
  if (Capacitor.isNativePlatform()) {
    try {
      await TextToSpeech.speak({
        text: text,
        lang: language,
        rate: rate,
        pitch: 1.0,
      });
      if (onComplete) onComplete();
    } catch (e) {
      console.error("Capacitor TTS Error:", e);
      if (onComplete) onComplete(e);
    }
    return;
  }

  // Web fallback
  if (!('speechSynthesis' in window)) {
    console.error("Text-to-speech not supported in this browser.");
    if (onComplete) onComplete();
    return;
  }
  
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = language;
  utterance.rate = rate;
  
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
  rate = 1.0,
  onWordBoundary = null,
  onComplete = null
) {
  if (Capacitor.isNativePlatform()) {
    TextToSpeech.speak({
      text: text,
      lang: language,
      rate: rate,
      pitch: 1.0,
    }).then(() => {
      if (onComplete) onComplete();
    }).catch((e) => {
      console.error(e);
      if (onComplete) onComplete(e);
    });
    return () => { TextToSpeech.stop(); };
  }

  if (!('speechSynthesis' in window)) {
    if (onComplete) onComplete();
    return () => {};
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = language;
  utterance.rate = rate;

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
  const estimatedDurationMs = Math.max(500, (text.length * 75) / rate);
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
  if (Capacitor.isNativePlatform()) {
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

// Speech-to-Text (STT)
export async function startSTT(language = 'es-ES', onResult, onError, onEnd) {
  if (Capacitor.isNativePlatform()) {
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
        stop: () => SpeechRecognition.stop()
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
