/* =========================================================================
   aiModels.js — the only place Groq model ids are written.

   Groq retired `llama-3.1-8b-instant`, which silently turned every AI call into
   a 404. Keeping the ids here means the next retirement is a one-line change
   (and a rebuild) instead of a hunt through the codebase.
   ========================================================================= */

/** Fast, cheap text model for short translations. */
export const TEXT_MODEL = 'qwen/qwen3.8-27b';

/** Fallback text model if the primary is unavailable (Arabic-tuned). */
export const TEXT_MODEL_FALLBACK = 'allam-2-7b';

/**
 * Do NOT use the `openai/gpt-oss-*` models here: they are reasoning models that
 * spend the token budget on `reasoning` and return empty `content` for short
 * prompts.
 */

/** Speech-to-text for pronunciation scoring. */
export const WHISPER_MODEL = 'whisper-large-v3-turbo';

export const GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions';
export const GROQ_STT_URL = 'https://api.groq.com/openai/v1/audio/transcriptions';

/**
 * One call, automatic model fallback. Returns the text or '' — never throws.
 * A retired model id (404/410) falls through to the fallback model instead of
 * silently breaking the feature.
 */
export async function groqChat({ key, messages, temperature = 0.1, maxTokens = 80, timeoutMs = 12000 }) {
  if (!key) return '';
  const models = [TEXT_MODEL, TEXT_MODEL_FALLBACK];

  for (const model of models) {
    try {
      const res = await fetch(GROQ_CHAT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
        body: JSON.stringify({ model, messages, temperature, max_tokens: maxTokens }),
        signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(timeoutMs) : undefined,
      });
      if (res.status === 404 || res.status === 410) continue; // retired model → next
      if (!res.ok) return '';
      const data = await res.json();
      const text = (data?.choices?.[0]?.message?.content || '').trim();
      if (text) return text;
    } catch (e) {
      /* try the next model */
    }
  }
  return '';
}
