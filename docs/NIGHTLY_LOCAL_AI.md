# Local model (TinyLlama) — what it can and cannot do here

Measured on this machine, 2026-12-12.

## Environment

| Fact | Value |
|---|---|
| CPU cores | 4 |
| GPU | Vulkan device (integrated) — llama.cpp offloads to it |
| CUDA | none (`torch 2.14.1+cpu`, `cuda False`) |
| Ollama | not installed |
| llama.cpp | bundled with Unsloth: `%USERPROFILE%\.unsloth\llama.cpp\build\bin\Release\llama-server.exe` (build 13146) |
| TinyLlama | downloaded to `D:\OllamaModels\tinyllama\tinyllama-1.1b-chat.Q4_K_M.gguf` (637.8 MB) |

## Speed (llama-server, Vulkan, ctx 1024)

| Task | Result |
|---|---|
| llama-bench prompt 32 | 14.8 t/s |
| llama-bench generate 16 | 9.05 t/s |
| Real request, 20 tokens | 14.9 s → **1.3 t/s** |
| Real request, 160 tokens | 26.6 s → **6 t/s** |
| One nightly word (prompt + ~120 tokens) | **22 s** |

## Quality — the decisive part

Same prompt the app uses for the teaching card:

> Write 3 short Spanish A1 sentences using «hola». JSON only.

TinyLlama returned:

```
1. "¡Hola!" - This is the most common greeting in Spanish…
2. "¡Hoy, qué rico!" - This means "today, it's great!"
… 7 items, English explanations, repeated
```

- ignores the JSON contract completely
- writes explanations in English instead of the requested data
- the Spanish is often wrong (`¡Hoy, qué rico!` is not "today it's great")
- Arabic output is unusable (`أنه مثلثاً لدينا للحماية من أي منظور`)

A 4B model on the same machine (`Qwen3-4B-Thinking`, already on disk) runs at
**2.5 t/s** and is far better at Arabic, but it is a *thinking* model: it spends
the whole budget in the reasoning channel and needs `/no_think` plus stripping.

## Conclusion

**TinyLlama-1.1B is not usable for Spanish–Arabic content generation.** It is fine
for short English-only micro-tasks (sorting, classifying, form checks) where the
output is one token.

Do not generate teaching sentences with it. What *does* work, and is now built:

## `tools/nightly-local.mjs` — the overnight worker

```bash
# terminal 1: start the local server (already tested)
"%USERPROFILE%\.unsloth\llama.cpp\build\bin\Release\llama-server.exe" ^
  --model "D:\OllamaModels\tinyllama\tinyllama-1.1b-chat.Q4_K_M.gguf" ^
  --host 127.0.0.1 --port 8099 --ctx-size 1024 --n-gpu-layers 99

# terminal 2: let it run while you sleep
npm run nightly              # Spanish only, free, no tokens billed
npm run nightly:translate    # + Arabic via Groq (~25 tokens per sentence)
```

Design:

- **resumable** — `scratch/nightly/state.json` remembers finished words
- **validated** — every candidate must be JSON-shaped, 4–9 words, Latin script
  only, contain the target word, and (if translating) carry Arabic letters.
  Anything else is rejected and counted; the run above rejected **3/3** TinyLlama
  sentences, which is exactly the intended behaviour
- **cheap** — the local model writes the Spanish (0 tokens), and only the short
  translation hits the paid API
- **output** — `web-app/src/data/nightlyExamples.json`, merged into the offline
  bank that `examplesFor()` already reads, so the app gains examples with no
  network at all

## What I recommend instead

1. Keep Groq for Arabic generation (it is the only model here that writes correct
   Arabic at usable speed).
2. Use the nightly worker with **Qwen3-4B** (`--endpoint http://127.0.0.1:8100 --no-think`)
   if you want zero cloud cost; expect ~2–3 min per word, so 60–100 words a night.
3. Use TinyLlama only for English-side chores (e.g. generating cloze distractors
   from a fixed word list) where a wrong answer costs nothing because the
   validator rejects it.
