# J.A.R.V.I.S. // SPECTRAL SOVEREIGN
A voice-first JavaScript demonstrator: Three.js, custom GLSL, Vite, Web Speech API, Web Audio API, and a Vercel serverless AI brain.

## Local
Node 20+. Run `npm ci`, `npm run dev`; `npm test` and `npm run build`. For local API routes use `npx vercel dev` after linking a project. Without a configured API the interface uses explicitly labeled concept/demo responses.

## Vercel
Import this project as Vite, build `npm run build`, output `dist`. API handlers live in `api/`.
- If you have a Google AI Studio free-tier key, set `GEMINI_API_KEY` and optional `GEMINI_MODEL` in Vercel project environment variables. Do not put any key in Vite client variables or Git.
- Alternatively, use Vercel AI Gateway with OIDC only after confirming the account is on the free-credit tier and the selected model supports it: `AI_GATEWAY_ENABLED=1`, optional `AI_GATEWAY_MODEL`. No purchase is required or recommended. Redeploy after setting variables; a fallback appears if unavailable.
- Default TTS uses browser speech synthesis for free (pitch 0.80, rate 0.95). Browser TTS cannot be routed through Web Audio, so reactive animation uses a synthetic rhythmic envelope. Optional Gemini TTS is disabled by default and only available with explicit `GEMINI_TTS_ENABLED=1` and a compatible key/model; remote audio is processed through EQ, convolution and FFT. Verify the provider's pricing before enabling.
- The catalogue in `src/catalog.js` is illustrative, not a verified campus inventory. Replace demo concepts with authorized product descriptions before presentation.
- The public API has input and output bounds, origin checks, and best-effort in-memory per-instance throttling. For sustained public use, add server-side auth and durable rate limits/budget controls. Do not submit confidential information.

## Demo
Use Chrome or Edge with HTTPS, tap activation, allow microphone, then say "Jarvis" or "Jarvis, jelaskan Smart Farming." Press Space or double-click the canvas for a local Q&A showcase. Wake-word speech recognition uses browser speech services; activated mic is not saved by this app, but speech providers may process audio. Mode switches to English after an English query; browser recognition is still subject to speech engine language support. No chat input, persistent controls or sidebar.
