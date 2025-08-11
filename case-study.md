# Case Study: Discover Mini – Spotify Discovery Replica

## Problem
Listeners experience “discovery fatigue” and often churn when it feels hard to find great new music. New users also suffer from cold start, with little signal to personalize recommendations.

## Goal
Increase weekly discovery saves per user (WDSU) by delivering a low-effort, trustworthy discovery surface with quick previews and lightweight feedback to steer personalization.

## Solution
A weekly, 30-track “Discover Mini” playlist with 15-second inline previews, Save / Not for me actions, and an “Improve my feed” sheet (genre/artist toggles). Built-in instrumentation and a metrics panel allow rapid iteration and mock experiment readouts.

## Scope & Constraints
- V0: Static ranking with diversity constraint (≤2 tracks/artist), previews capped at 10/session, Save/Not for me, preferences sheet, new-week badge, local persistence.
- Non-goals: Full-scale recommender or backend; social features.

## Experience
- Entry: Home hero → playlist. New badge for 72h post-weekly refresh.
- Flow: Open → Preview (15s) → Save or Not for me → Continue. Improve feed applies immediate re-ranking.
- Empty/error: Graceful preview fallback; opt-out toggle.

## Metrics
- North star: Weekly Discovery Saves per User (WDSU)
- Inputs: opens, previews/user, preview completion rate, save rate, feedback events
- Guardrails: skip rate, opt-out rate, preview latency P95 (<150ms target)

## Instrumentation (key events)
- discover_mini_viewed, track_preview_started/completed, track_saved_from_discover
- feedback_submitted, improve_feed_opened/applied, playlist_refreshed_weekly, guardrail_metrics

## Results (target for V0 prototype)
- +15% saves vs. control baseline (simulated)
- Opt-out <1%; preview start P95 <150ms (local prototype)

## Learnings
- Ultra-light feedback (one-tap Not for me, simple chips) gets used; heavy forms don’t.
- Diversification quotas prevent echo chambers and improve perceived freshness.
- Reason captions (e.g., “Because you like indie”) improve trust; plan for V1.

## Next Steps (V1/V1.5)
- V1: Re-rank using feedback and “Because you liked…” captions; replay prevention.
- V1.5: Session-aware ordering; mood/energy sliders; daily micro-refresh for heavy users.

## Implementation Notes
- Static, no backend. Data stored in `localStorage`. Audio previews from public MP3s. All code and events exportable for portfolio review.

Repo folder: `discover-mini/`. Open `index.html` in a modern browser to try it.

## Project Structure
```
discover-mini/
├── index.html          (3.4KB) - Main app page
├── styles.css          (5.4KB) - Clean, dark theme styling
├── app.js             (21KB) - Full client logic
├── data/
│   └── tracks.js      (2.6KB) - Sample catalog (40 tracks)
├── README.md          (2.9KB) - Setup & usage guide
└── case-study.md      (2.5KB) - Portfolio case study
```

**What you can do now:**
1. **Run locally**: Double-click `discover-mini/index.html` or serve at http://localhost:8000/discover-mini/
2. **Push to GitHub**: Navigate to the `discover-mini/` folder and run:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Discover Mini Spotify replica"
   gh repo create yashrajml/discover-mini --public --source . --push
   ```
3. **Portfolio ready**: Use `case-study.md` for your PM portfolio