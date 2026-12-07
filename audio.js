/* Shared music player for index / lobby / game. Each page sets window.DC_MUSIC to its
 * track path before loading this script (one line + <script src="audio.js">). Handles the
 * browser autoplay rule (music starts on first interaction), a top-right mute toggle that
 * persists across pages/reloads, and a short fade-in so it doesn't start at full blast. */
(function () {
  'use strict';
  var src = window.DC_MUSIC;
  if (!src) return;

  var LS_KEY = '__dc_music__';
  var state = { muted: false, vol: 0.5 }; // starts ON at 50%
  try {
    var saved = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
    if (saved && typeof saved.muted === 'boolean') state.muted = saved.muted;
  } catch (e) {}

  var audio = new Audio(src);
  audio.loop = true;
  audio.preload = 'auto';
  audio.volume = state.muted ? 0 : state.vol;

  // Top-right speaker button + its style, injected so the pages stay clean.
  var st = document.createElement('style');
  st.textContent = '#dcMusicBtn{position:fixed;top:10px;right:10px;z-index:9999;width:34px;height:34px;' +
    'border:none;border-radius:8px;background:rgba(10,15,28,.72);color:#ffd24a;font-size:18px;line-height:1;' +
    'display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer;' +
    'box-shadow:0 1px 3px rgba(0,0,0,.5);-webkit-tap-highlight-color:transparent;}';
  document.head.appendChild(st);

  var btn = document.createElement('button');
  btn.id = 'dcMusicBtn';
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Toggle music');
  document.body.appendChild(btn);

  function updateIcon() { btn.textContent = state.muted ? '\u{1F507}' : '\u{1F50A}'; } // 🔇 / 🔊
  updateIcon();

  var rampTimer = null;
  function rampTo(target, ms) {
    if (rampTimer) { clearInterval(rampTimer); rampTimer = null; }
    var from = audio.volume, steps = 20, i = 0;
    rampTimer = setInterval(function () {
      i++;
      audio.volume = from + (target - from) * (i / steps);
      if (i >= steps) { clearInterval(rampTimer); rampTimer = null; audio.volume = target; }
    }, ms / steps);
  }

  function playNow() { // begin/ensure playback, fading up to full volume
    if (state.muted) return;
    audio.volume = Math.min(audio.volume, state.vol); // no jump if already audible
    var p = audio.play();
    if (p && p.catch) p.catch(function () {});
    rampTo(state.vol, 400);
  }

  function persist() { try { localStorage.setItem(LS_KEY, JSON.stringify({ muted: state.muted, vol: state.vol })); } catch (e) {} }

  btn.addEventListener('click', function () {
    state.muted = !state.muted;
    persist();
    updateIcon();
    if (state.muted) { rampTo(0, 250); setTimeout(function () { if (state.muted && !audio.paused) audio.pause(); }, 260); }
    else playNow();
  });

  /* Hide while an option menu / full-screen overlay is open, so the button never sits on
   * top of them (e.g. the Final Scores player list) and can't be mistaken for a close
   * control. It reappears as soon as the menu closes. Covers game.html's menus + lobby's
   * settings overlay; index has none. */
  var MENU_SELECTORS = [
    '#peek.show', '#heroScreen.show', '#discardScreen.show', '#choiceModal.show',
    '#resultsOverlay.show', '#confirmOverlay.show', '.overlay.open'
  ];
  function anyMenuOpen() {
    for (var i = 0; i < MENU_SELECTORS.length; i++) if (document.querySelector(MENU_SELECTORS[i])) return true;
    var po = document.getElementById('personaOverlay'); // pre-game picker: shown via display, not a class
    if (po && getComputedStyle(po).display !== 'none') return true;
    return false;
  }
  function syncMenuBtn() { btn.style.display = anyMenuOpen() ? 'none' : ''; }
  setInterval(syncMenuBtn, 250);
  syncMenuBtn();

  // Browsers block autoplay until the user interacts; start on their first tap/click/key.
  function arm() {
    document.removeEventListener('pointerdown', arm, true);
    window.removeEventListener('keydown', arm, true);
    playNow();
  }
  document.addEventListener('pointerdown', arm, true);
  window.addEventListener('keydown', arm, true);
})();
