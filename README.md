# 🎵 Discover Mini – Spotify Discovery Replica

> **A comprehensive Product Management portfolio project demonstrating end-to-end product thinking**

A self-contained, static web prototype of a lightweight "Discover Weekly" experience that addresses discovery fatigue through focused weekly playlists, optimized previews, and intelligent feedback loops.

**🔗 Portfolio Highlights**: [Complete Showcase](PORTFOLIO-SHOWCASE.md) • [User Research](user-research.md) • [Competitive Analysis](competitive-analysis.md) • [Experiment Framework](experiment-framework.md) • [Metrics Dashboard](metrics-dashboard.html)

## ✨ Product Management Artifacts

- **Strategic Thinking**: User research, competitive analysis, opportunity sizing
- **Execution Excellence**: PRD, success metrics, experiment design  
- **Data-Driven Decisions**: Interactive dashboard, A/B test methodology
- **Technical Implementation**: Working prototype with realistic user flows

No backend required. Open `index.html` in any modern browser.

## Highlights

- Weekly playlist (30 tracks) with new-badge window and week label
- 15s inline previews (capped at 10 per session)
- Save and Not for me actions with local persistence
- Improve my feed (select genres/artists) with immediate re-ranking
- Diversity constraint (max 2 tracks per artist in the list)
- Event instrumentation and metrics panel, export events as JSON
- Opt-out toggle to simulate guardrail tracking

## Run locally

- Option 1: Double-click `index.html` to open in your browser.
- Option 2: Serve locally for nicer URL:
  - Python: `python -m http.server` then open `http://localhost:8000/discover-mini/`
  - Node: `npx serve .` then open the same path

## Files

- `index.html` – App shell and UI containers
- `styles.css` – Minimal, clean styling
- `data/tracks.js` – Sample catalog (~40 tracks) with preview URLs
- `app.js` – All client logic: weekly generation, ranking, playback, feedback, metrics

## Events Schema (key)

- `discover_mini_viewed` { playlist_id, surface, cohort_week, is_new_badge }
- `track_preview_started` { track_id, position_ms, network_type, latency_ms_to_start }
- `track_preview_completed` { track_id, listened_ms, autoplay }
- `track_saved_from_discover` { track_id, save_surface, preview_listened_ms }
- `feedback_submitted` { track_id, type, source }
- `improve_feed_opened` { surface, prefilled_signals }
- `improve_feed_applied` { selected_genres[], selected_artists[], regenerated }
- `playlist_refreshed_weekly` { playlist_id, algo_version, track_overlap_count }
- `guardrail_metrics` { skip_rate_session, opt_out, latency_ms_p95 }

Export via the Metrics panel → "Export events JSON".

## PM Case Study Mapping

- Problem: Discovery fatigue; new users need a low-friction way to find music.
- Solution: Weekly mini playlist with previews, quick feedback, and light personalization.
- Metrics: North-star = Weekly Discovery Saves per User. Inputs: opens, previews, save rate, feedback. Guardrails: skip, opt-out, perf.
- Scope: V0 static ranking; V1 re-ranking using feedback and reasons; V1.5 session-aware ordering.
- Instrumentation: Events as above; export for mock experiment readouts.

## Customize

- Add/modify tracks in `data/tracks.js` (genres, artists, preview URLs)
- Tune ranking weights in `rankTracks` within `app.js`
- Change UI copy and styles in `index.html` / `styles.css`

## Notes

- Audio previews use public sample MP3s (SoundHelix). 15s playback is enforced in the client.
- Data is stored in `localStorage` (saved, hidden, preferences, events). Use Metrics → Reset to clear. 