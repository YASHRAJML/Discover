(function () {
  "use strict";

  // ---------- Config ----------
  const NUM_TRACKS = 30;
  const PREVIEW_DURATION_SECONDS = 15;
  const PREVIEW_MAX_PER_SESSION = 10;
  const NEW_BADGE_HIDE_AFTER_HOURS = 72;

  // ---------- DOM ----------
  const playlistContainer = document.getElementById("playlist");
  const weekLabelEl = document.getElementById("weekLabel");
  const newBadgeEl = document.getElementById("newBadge");
  const improveFeedBtn = document.getElementById("improveFeedBtn");
  const metricsBtn = document.getElementById("metricsBtn");
  const metricsPanel = document.getElementById("metricsPanel");
  const metricsContent = document.getElementById("metricsContent");
  const closeMetricsBtn = document.getElementById("closeMetricsBtn");
  const exportEventsBtn = document.getElementById("exportEventsBtn");
  const resetDataBtn = document.getElementById("resetDataBtn");
  const improveFeedDialog = document.getElementById("improveFeedDialog");
  const closeSheetBtn = document.getElementById("closeSheetBtn");
  const genreChips = document.getElementById("genreChips");
  const artistChips = document.getElementById("artistChips");
  const applyPrefsBtn = document.getElementById("applyPrefsBtn");
  const clearPrefsBtn = document.getElementById("clearPrefsBtn");
  const optOutToggle = document.getElementById("optOutToggle");

  // ---------- State ----------
  const STORAGE_KEYS = {
    userId: "dm_user_id",
    weeklyKey: "dm_week_key",
    weeklyTracks: "dm_week_tracks",
    saved: "dm_saved_tracks",
    hidden: "dm_hidden_tracks",
    preferences: "dm_preferences",
    events: "dm_events",
    optOut: "dm_opt_out",
  };

  const events = loadJson(STORAGE_KEYS.events) || [];
  const userId = getOrCreateUserId();
  let previewCountThisSession = 0;
  let currentAudio = null;
  let currentAudioTrackId = null;
  let currentWeekKey = computeWeekKey(new Date());
  let currentPlaylist = [];

  // ---------- Boot ----------
  init();

  function init() {
    const storedOptOut = !!localStorage.getItem(STORAGE_KEYS.optOut);
    optOutToggle.checked = storedOptOut;
    optOutToggle.addEventListener("change", onOptOutChange);

    const lastWeekKey = localStorage.getItem(STORAGE_KEYS.weeklyKey);
    const priorTracks = loadJson(STORAGE_KEYS.weeklyTracks) || [];
    const overlapCount = lastWeekKey ? countOverlap(priorTracks, []) : 0;

    const refreshed = ensureWeeklyPlaylist(lastWeekKey, priorTracks);
    if (refreshed.didRefresh) {
      logEvent("playlist_refreshed_weekly", {
        playlist_id: refreshed.weekKey,
        algo_version: "v0_static",
        track_overlap_count: overlapCount,
      });
    }

    // Render UI
    renderNewBadge();
    renderWeekLabel();
    renderPlaylist();

    // Bind UI
    improveFeedBtn.addEventListener("click", openImproveFeed);
    metricsBtn.addEventListener("click", openMetrics);
    closeMetricsBtn.addEventListener("click", closeMetrics);
    exportEventsBtn.addEventListener("click", exportEvents);
    resetDataBtn.addEventListener("click", resetAllData);
    closeSheetBtn.addEventListener("click", () => improveFeedDialog.close());
    applyPrefsBtn.addEventListener("click", applyPreferencesFromChips);
    clearPrefsBtn.addEventListener("click", clearPreferences);

    // First view event
    logEvent("discover_mini_viewed", {
      playlist_id: currentWeekKey,
      surface: "home",
      cohort_week: currentWeekKey,
      is_new_badge: isNewBadgeActive(),
    });
  }

  // ---------- Weekly playlist ----------
  function ensureWeeklyPlaylist(lastWeekKey, priorTracks) {
    const weekKey = currentWeekKey;
    const storedWeekKey = lastWeekKey;
    const needsRefresh = storedWeekKey !== weekKey;

    if (!needsRefresh) {
      const saved = loadJson(STORAGE_KEYS.weeklyTracks) || [];
      currentPlaylist = pickTracksByIds(saved);
      return { didRefresh: false, weekKey };
    }

    const preferences = loadJson(STORAGE_KEYS.preferences) || { genres: [], artists: [] };
    const generator = createWeeklyGenerator(weekKey, userId);
    const ranked = rankTracks(ALL_TRACKS, preferences, generator);
    const diversified = enforceArtistDiversity(ranked, 2);
    currentPlaylist = diversified.slice(0, NUM_TRACKS);

    saveJson(STORAGE_KEYS.weeklyTracks, currentPlaylist.map(t => t.id));
    localStorage.setItem(STORAGE_KEYS.weeklyKey, weekKey);

    const overlap = countOverlap(priorTracks, currentPlaylist.map(t => t.id));
    return { didRefresh: true, weekKey, overlap };
  }

  function pickTracksByIds(ids) {
    const map = new Map(ALL_TRACKS.map(t => [t.id, t]));
    return ids.map(id => map.get(id)).filter(Boolean);
  }

  function countOverlap(prevIds, nextIds) {
    const prev = new Set(prevIds);
    return nextIds.filter(id => prev.has(id)).length;
  }

  function createWeeklyGenerator(weekKey, seedSalt) {
    const seed = `${weekKey}__${seedSalt}`;
    const h = xmur3(seed);
    return mulberry32(h());
  }

  function rankTracks(tracks, preferences, rng) {
    const savedSet = new Set(loadJson(STORAGE_KEYS.saved) || []);
    const hiddenSet = new Set(loadJson(STORAGE_KEYS.hidden) || []);

    const genrePrefs = new Set(preferences.genres || []);
    const artistPrefs = new Set(preferences.artists || []);

    const scored = [];
    for (const track of tracks) {
      if (hiddenSet.has(track.id)) continue;

      let score = 0;
      score += rng() * 0.5; // exploration jitter
      if (genrePrefs.has(track.genre)) score += 0.6;
      if (artistPrefs.has(track.artist)) score += 0.6;
      score += track.energy * 0.2;
      if (savedSet.has(track.id)) score -= 0.8; // de-prioritize repeats

      scored.push({ track, score });
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.map(s => s.track);
  }

  function enforceArtistDiversity(tracks, maxPerArtist) {
    const artistCounts = new Map();
    const result = [];
    for (const t of tracks) {
      const count = artistCounts.get(t.artist) || 0;
      if (count >= maxPerArtist) continue;
      artistCounts.set(t.artist, count + 1);
      result.push(t);
      if (result.length >= NUM_TRACKS) break;
    }
    return result;
  }

  // ---------- Rendering ----------
  function renderWeekLabel() {
    weekLabelEl.textContent = `Week ${formatWeekLabel(new Date())}`;
  }

  function renderNewBadge() {
    if (isNewBadgeActive()) {
      newBadgeEl.classList.remove("hidden");
    } else {
      newBadgeEl.classList.add("hidden");
    }
  }

  function isNewBadgeActive() {
    const now = new Date();
    const mondayNine = getMondayAtHour(now, 9);
    const msSince = now.getTime() - mondayNine.getTime();
    return msSince >= 0 && msSince <= NEW_BADGE_HIDE_AFTER_HOURS * 3600 * 1000;
  }

  function renderPlaylist() {
    const savedSet = new Set(loadJson(STORAGE_KEYS.saved) || []);

    playlistContainer.innerHTML = "";
    currentPlaylist.forEach((track, index) => {
      const row = document.createElement("div");
      row.className = "track-row";
      row.dataset.trackId = track.id;

      const img = document.createElement("img");
      img.className = "cover";
      img.src = track.artwork;
      img.alt = `${track.title} cover`;

      const main = document.createElement("div");
      main.className = "track-main";
      const title = document.createElement("div");
      title.className = "title";
      title.textContent = track.title;

      const meta = document.createElement("div");
      meta.className = "meta";
      meta.textContent = `${index + 1}. ${track.artist} • ${track.genre} • ${track.mood}`;

      const reason = document.createElement("div");
      reason.className = "reason";
      const reasonText = buildReasonCaption(track);
      reason.textContent = reasonText ? `Because you like ${reasonText}` : "";

      main.appendChild(title);
      main.appendChild(meta);
      if (reasonText) main.appendChild(reason);

      const actions = document.createElement("div");
      actions.className = "track-actions";

      const previewBtn = document.createElement("button");
      previewBtn.className = "btn-secondary";
      previewBtn.textContent = "▶ Preview";
      previewBtn.addEventListener("click", () => onPreviewClick(track, previewBtn));

      const saveBtn = document.createElement("button");
      saveBtn.className = "btn";
      saveBtn.textContent = savedSet.has(track.id) ? "Saved" : "Save";
      if (savedSet.has(track.id)) saveBtn.disabled = true;
      saveBtn.addEventListener("click", () => onSaveClick(track, saveBtn));

      const notForMeBtn = document.createElement("button");
      notForMeBtn.className = "btn btn-secondary";
      notForMeBtn.textContent = "Not for me";
      notForMeBtn.addEventListener("click", () => onNotForMeClick(track));

      actions.appendChild(previewBtn);
      actions.appendChild(saveBtn);
      actions.appendChild(notForMeBtn);

      row.appendChild(img);
      row.appendChild(main);
      row.appendChild(actions);

      playlistContainer.appendChild(row);
    });
  }

  function buildReasonCaption(track) {
    const prefs = loadJson(STORAGE_KEYS.preferences) || { genres: [], artists: [] };
    if (prefs.artists.includes(track.artist)) return track.artist;
    if (prefs.genres.includes(track.genre)) return track.genre;
    const savedIds = new Set(loadJson(STORAGE_KEYS.saved) || []);
    if (savedIds.size > 0 && Math.random() < 0.3) return "similar artists";
    return "";
  }

  // ---------- Actions ----------
  function onPreviewClick(track, btn) {
    if (previewCountThisSession >= PREVIEW_MAX_PER_SESSION) {
      btn.disabled = true;
      return;
    }

    // Stop any existing preview
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.currentTime = 0;
    }

    const audio = new Audio(track.previewUrl);
    currentAudio = audio;
    currentAudioTrackId = track.id;

    const startTime = performance.now();
    let completed = false;

    audio.addEventListener("canplay", () => {
      const latency = Math.round(performance.now() - startTime);
      logEvent("track_preview_started", {
        track_id: track.id,
        position_ms: 0,
        network_type: navigator.connection ? navigator.connection.effectiveType : "unknown",
        latency_ms_to_start: latency,
      });
      audio.play().catch(() => {});
    });

    audio.addEventListener("ended", () => {
      if (!completed) {
        completed = true;
        logEvent("track_preview_completed", {
          track_id: track.id,
          listened_ms: Math.round(audio.currentTime * 1000),
          autoplay: false,
        });
      }
    });

    audio.currentTime = 0;
    audio.play().catch(() => {});

    // Stop after PREVIEW_DURATION_SECONDS
    const stopAt = PREVIEW_DURATION_SECONDS * 1000;
    setTimeout(() => {
      if (currentAudio === audio) {
        audio.pause();
        if (!completed) {
          completed = true;
          logEvent("track_preview_completed", {
            track_id: track.id,
            listened_ms: PREVIEW_DURATION_SECONDS * 1000,
            autoplay: false,
          });
        }
        previewCountThisSession += 1;
        if (previewCountThisSession >= PREVIEW_MAX_PER_SESSION) {
          disableAllPreviewButtons();
        }
      }
    }, stopAt);
  }

  function disableAllPreviewButtons() {
    document.querySelectorAll(".track-actions .btn-secondary").forEach(btn => {
      if (btn.textContent.includes("Preview")) btn.setAttribute("disabled", "true");
    });
  }

  function onSaveClick(track, btn) {
    const saved = new Set(loadJson(STORAGE_KEYS.saved) || []);
    if (saved.has(track.id)) return;
    saved.add(track.id);
    saveJson(STORAGE_KEYS.saved, Array.from(saved));
    btn.textContent = "Saved";
    btn.disabled = true;

    logEvent("track_saved_from_discover", {
      track_id: track.id,
      save_surface: "discover_mini",
      preview_listened_ms: currentAudioTrackId === track.id && currentAudio ? Math.round(currentAudio.currentTime * 1000) : 0,
    });
  }

  function onNotForMeClick(track) {
    const hidden = new Set(loadJson(STORAGE_KEYS.hidden) || []);
    if (hidden.has(track.id)) return;
    hidden.add(track.id);
    saveJson(STORAGE_KEYS.hidden, Array.from(hidden));

    logEvent("feedback_submitted", {
      track_id: track.id,
      type: "not_for_me",
      source: "inline",
    });

    // Remove from current view and backfill next ranked track if available
    currentPlaylist = currentPlaylist.filter(t => t.id !== track.id);

    // Fill to 30 if possible
    const prefs = loadJson(STORAGE_KEYS.preferences) || { genres: [], artists: [] };
    const generator = createWeeklyGenerator(currentWeekKey, userId + "_fill");
    const ranked = rankTracks(ALL_TRACKS, prefs, generator);
    const diversified = enforceArtistDiversity(ranked, 2);
    for (const t of diversified) {
      if (currentPlaylist.find(x => x.id === t.id)) continue;
      currentPlaylist.push(t);
      if (currentPlaylist.length >= NUM_TRACKS) break;
    }

    saveJson(STORAGE_KEYS.weeklyTracks, currentPlaylist.map(t => t.id));
    renderPlaylist();
  }

  function onOptOutChange(e) {
    if (optOutToggle.checked) {
      localStorage.setItem(STORAGE_KEYS.optOut, "1");
      document.getElementById("playlistSection").classList.add("hidden");
      logEvent("guardrail_metrics", { skip_rate_session: 0, opt_out: true, latency_ms_p95: 0 });
    } else {
      localStorage.removeItem(STORAGE_KEYS.optOut);
      document.getElementById("playlistSection").classList.remove("hidden");
      logEvent("guardrail_metrics", { skip_rate_session: 0, opt_out: false, latency_ms_p95: 0 });
    }
  }

  // ---------- Improve My Feed ----------
  function openImproveFeed() {
    renderPreferenceChips();
    logEvent("improve_feed_opened", {
      surface: "discover_mini",
      prefilled_signals: loadJson(STORAGE_KEYS.preferences) || { genres: [], artists: [] },
    });
    improveFeedDialog.showModal();
  }

  function renderPreferenceChips() {
    const prefs = loadJson(STORAGE_KEYS.preferences) || { genres: [], artists: [] };

    const allGenres = Array.from(new Set(ALL_TRACKS.map(t => t.genre))).sort();
    const allArtists = Array.from(new Set(ALL_TRACKS.map(t => t.artist))).slice(0, 12);

    genreChips.innerHTML = "";
    for (const g of allGenres) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "chip" + (prefs.genres.includes(g) ? " selected" : "");
      chip.textContent = g;
      chip.addEventListener("click", () => chip.classList.toggle("selected"));
      genreChips.appendChild(chip);
    }

    artistChips.innerHTML = "";
    for (const a of allArtists) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "chip" + (prefs.artists.includes(a) ? " selected" : "");
      chip.textContent = a;
      chip.addEventListener("click", () => chip.classList.toggle("selected"));
      artistChips.appendChild(chip);
    }
  }

  function applyPreferencesFromChips() {
    const selectedGenres = Array.from(genreChips.querySelectorAll(".chip.selected")).map(el => el.textContent);
    const selectedArtists = Array.from(artistChips.querySelectorAll(".chip.selected")).map(el => el.textContent);

    const prev = loadJson(STORAGE_KEYS.preferences) || { genres: [], artists: [] };
    const isRegenerated = JSON.stringify(prev.genres.sort()) !== JSON.stringify(selectedGenres.slice().sort()) ||
      JSON.stringify(prev.artists.sort()) !== JSON.stringify(selectedArtists.slice().sort());

    const newPrefs = { genres: selectedGenres, artists: selectedArtists };
    saveJson(STORAGE_KEYS.preferences, newPrefs);

    logEvent("improve_feed_applied", {
      selected_genres: selectedGenres,
      selected_artists: selectedArtists,
      regenerated: isRegenerated,
    });

    // Re-rank within current week
    const generator = createWeeklyGenerator(currentWeekKey, userId + "_rerank");
    const ranked = rankTracks(ALL_TRACKS, newPrefs, generator);
    const diversified = enforceArtistDiversity(ranked, 2);
    currentPlaylist = diversified.slice(0, NUM_TRACKS);
    saveJson(STORAGE_KEYS.weeklyTracks, currentPlaylist.map(t => t.id));

    renderPlaylist();
    improveFeedDialog.close();
  }

  function clearPreferences() {
    saveJson(STORAGE_KEYS.preferences, { genres: [], artists: [] });
    renderPreferenceChips();
  }

  // ---------- Metrics ----------
  function openMetrics() {
    metricsPanel.classList.remove("hidden");
    metricsPanel.setAttribute("aria-hidden", "false");
    renderMetrics();
  }
  function closeMetrics() {
    metricsPanel.classList.add("hidden");
    metricsPanel.setAttribute("aria-hidden", "true");
  }

  function renderMetrics() {
    const ev = loadJson(STORAGE_KEYS.events) || [];
    const counts = summarizeEvents(ev);
    const kpi = [
      ["Playlist opens", counts.discover_mini_viewed || 0],
      ["Previews started", counts.track_preview_started || 0],
      ["Preview completions", counts.track_preview_completed || 0],
      ["Saves", counts.track_saved_from_discover || 0],
      ["Feedback", counts.feedback_submitted || 0],
      ["Improve feed applied", counts.improve_feed_applied || 0],
      ["Opt-outs", counts.guardrail_opt_outs || 0],
    ];

    metricsContent.innerHTML = kpi
      .map(([label, val]) => `<div>${label}: <span class="kpi">${val}</span></div>`) 
      .join("");
  }

  function summarizeEvents(ev) {
    const counts = {};
    let optOuts = 0;
    for (const e of ev) {
      const key = e.name;
      counts[key] = (counts[key] || 0) + 1;
      if (key === "guardrail_metrics" && e.props && e.props.opt_out) optOuts += 1;
    }
    counts.guardrail_opt_outs = optOuts;
    return counts;
  }

  function exportEvents() {
    const data = loadJson(STORAGE_KEYS.events) || [];
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `discover-mini-events-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function resetAllData() {
    const keys = Object.values(STORAGE_KEYS);
    keys.forEach(k => localStorage.removeItem(k));
    window.location.reload();
  }

  // ---------- Analytics ----------
  function logEvent(name, props) {
    const event = {
      name,
      props: props || {},
      ts: new Date().toISOString(),
      user_id: userId,
    };
    events.push(event);
    saveJson(STORAGE_KEYS.events, events);
    // Also mirror to console for easy debugging
    console.debug("event", event);
  }

  // ---------- Utilities ----------
  function getOrCreateUserId() {
    const existing = localStorage.getItem(STORAGE_KEYS.userId);
    if (existing) return existing;
    const id = "u_" + Math.random().toString(36).slice(2, 10);
    localStorage.setItem(STORAGE_KEYS.userId, id);
    return id;
  }

  function loadJson(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch { return null; }
  }
  function saveJson(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function computeWeekKey(date) {
    const { year, week } = isoWeek(date);
    return `${year}_w${String(week).padStart(2, "0")}`;
  }

  function formatWeekLabel(date) {
    const { year, week } = isoWeek(date);
    return `${week}, ${year}`;
  }

  function isoWeek(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    return { year: d.getUTCFullYear(), week: weekNo };
  }

  function getMondayAtHour(date, hour) {
    const d = new Date(date);
    const day = d.getDay();
    const diff = (day === 0 ? -6 : 1) - day; // to Monday
    d.setDate(d.getDate() + diff);
    d.setHours(hour, 0, 0, 0);
    return d;
  }

  // Seeded RNG helpers
  function xmur3(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    return function () {
      h = Math.imul(h ^ (h >>> 16), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      return (h ^= h >>> 16) >>> 0;
    };
  }
  function mulberry32(a) {
    return function () {
      let t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
})(); 