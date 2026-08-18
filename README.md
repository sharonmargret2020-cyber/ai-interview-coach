# AI Interview Coach

Upload your **résumé** and paste a real **job description**. The app analyses both,
plans an interview for that exact role, asks one question at a time and **adapts
each question to your last answer**, scores every answer across five dimensions,
and finishes with a full **candidate report**.

React + Vite + Tailwind on the frontend, a small Express backend to keep API keys
out of the browser.

## The flow

```
1  Application  résumé (PDF / text) + job description
                  → role brief, must-have skills, gap analysis, fit score, question plan
2  Interview    one question at a time, adapted to how the last answer scored
                  → scored on relevance · clarity · technical knowledge · communication
                    · confidence & structure, plus a model answer
3  Report       overall score, strong/weak areas with evidence, the questions you
                struggled with (and how to fix them), improvements, topics to study
```

## Which AI answers?

The backend picks a provider per request, so the app works with or without paid
credit (`server/llm.js`):

| Order | Provider | When it's used | Cost |
| ----- | -------- | -------------- | ---- |
| 1 | **Claude** (`claude-opus-5`) | `DEMO_MODE=false` **and** a funded `sk-ant-` key | paid |
| 2 | **Gemini** (free tier) | whenever `GEMINI_API_KEY` is set | **free** |
| 3 | **demo** | no keys at all — clearly-labelled canned data | free |

With just a free Gemini key the whole app runs on real AI at zero cost. The header
badge and `GET /api/status` both show which one is live.

### Living inside the free tier

Gemini free-tier request quotas are **per model** and small, so the app spreads
load across two of them and degrades instead of failing:

| Work | Model | Why |
| ---- | ----- | --- |
| Scoring an answer, writing the next question | `GEMINI_MODEL` (default `gemini-3.5-flash-lite`) | Runs many times per interview — latency matters most (~1s) |
| Analysing the application, writing the report | `GEMINI_FALLBACK_MODEL` (default `gemini-3.6-flash`) | Runs once per interview — depth matters more than speed |

Each falls back to the other when its quota runs out, so one exhausted model
can't stop an interview. If **both** are exhausted, the API returns `429` with a
`retryAfter` (in seconds) and the UI shows a live countdown on the button that
failed, keeping your typed answer intact.

> `gemini-2.5-*` models return **404 on newly created keys** — they're retired for
> new users. To see what your key can actually use:
> ```powershell
> curl -H "x-goog-api-key: $env:GEMINI_API_KEY" https://generativelanguage.googleapis.com/v1beta/models
> ```

## Setup

> Requires [Node.js](https://nodejs.org/) 18+.

1. **Install**
   ```powershell
   npm install
   ```

2. **Add a key**
   ```powershell
   Copy-Item .env.example .env
   ```
   Set **`GEMINI_API_KEY`** — free, no credit card, from
   <https://aistudio.google.com/app/apikey>. Optionally add `ANTHROPIC_API_KEY`
   and set `DEMO_MODE=false` to run on Claude instead.

3. **Run**
   ```powershell
   npm run dev
   ```
   Open <http://localhost:5173>.

## How it works

```
Browser (React) ──/api/coach/*──▶ Express ──▶ Gemini (free) or Claude
                ──/api/status───▶ (keys live here)
```

| Endpoint | In | Out |
| -------- | -- | --- |
| `POST /api/coach/analyze` | résumé (text or base64 PDF) + job description | role brief, skill lists, gap analysis, fit score, interview plan, opening question |
| `POST /api/coach/next-question` | brief + transcript so far | the next adaptive question (+ area, type, difficulty, rationale) |
| `POST /api/coach/evaluate` | question + answer | 5 dimension scores, summary, strengths, improvements, missed points, model answer |
| `POST /api/coach/report` | brief + full transcript | verdict, readiness, strong/weak areas, struggled questions, improvements, study topics, next steps |
| `GET /api/status` | — | `{ provider, demoMode }` |

Design decisions worth knowing:

- **Schema-constrained JSON everywhere** — Anthropic structured outputs
  (`output_config.format`) for Claude, `responseSchema` for Gemini. No string
  parsing, no "please reply in JSON and hope".
- **PDFs are sent to the model as base64**, so there is no PDF-parsing dependency.
- **All report arithmetic is done in JS** from the stored per-answer scores, so the
  numbers can never contradict the model's prose.
- **The next question is prefetched** while you read your scorecard, and the report
  is prefetched while you read the last one — so those clicks feel instant.
- **Rate limits are handled deliberately.** On `503`/`500` the backend retries blind
  (1.5s / 4s / 9s). On `429` it reads the `retryDelay` Google sends: waits it out if
  it's ≤20s, otherwise fails fast and hands the client a `retryAfter` so the UI can
  run a countdown. Retrying sooner than Google asks always fails *and* spends more
  quota — that's what made an exhausted quota look like an infinite spinner.
- Prefetching is **suspended while throttled** — a speculative request is exactly
  what you can't afford when quota is the scarce resource.

## Project structure

```
server/
  index.js                   Express app + /api/status
  llm.js                     provider picker + JSON-schema generation helper
  coach.js                   the four interview routes
  legacy/classic.js          old routes, NOT mounted (see src/legacy/README.md)
src/
  api.js                     fetch helpers for /api
  App.jsx                    layout shell
  index.css                  violet theme tokens + component classes
  data/dimensions.js         the five scoring dimensions + colour scale
  hooks/useSpeechRecognition.js   Web Speech API wrapper
  sound.js                   Web Audio score cues
  components/
    Avatar.jsx               animated CSS interviewer
    AnswerBox.jsx            textarea + mic
    coach/
      Coach.jsx              header, steps, phase state, prefetching
      CoachSetup.jsx         résumé drop zone + job description
      CoachInterview.jsx     question, answer, scorecard, progress
      CandidateReport.jsx    the final report
      DimensionScores.jsx    score ring + per-dimension bars
      useStagedMessage.js    narrates long model calls
  legacy/                    the old role-picker prep hub, unwired — see its README
```

## Notes

- **Theme:** violet / purple / fuchsia on plum, defined as CSS variables at the top
  of `src/index.css`. Deliberately no blue — change `--v-*` there to reskin.
- **Voice input** needs a Chromium browser (Chrome/Edge) and mic permission.
  Typing always works.
- Résumé uploads are capped at 5 MB and are sent to the model for that request
  only — nothing is written to disk.
- `src/legacy/` and `server/legacy/` hold the removed classic mode. Nothing imports
  them and they're excluded from the build; delete them when you're sure.
- For production: add rate limiting and auth to the backend, and deploy Express
  separately with the keys as environment variables.
