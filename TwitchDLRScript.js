// ==UserScript==
// @name         Twitch: Keep Quality in Background Tab (Firefox)
// @namespace    https://twitch.tv/
// @version      2.1
// @description  Stops Twitch from lowering stream resolution when the tab is hidden or unfocused
// @match        https://www.twitch.tv/*
// @match        https://m.twitch.tv/*
// @match        https://player.twitch.tv/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  const CONFIG = {
    spoofFocus: true,
    forceSourceQuality: false // best-effort; set true to pin "Source"
  };

  // Make replaced functions report as native
  const nativeToString = Function.prototype.toString;
  const fakeNatives = new WeakMap();
  Function.prototype.toString = new Proxy(nativeToString, {
    apply(target, thisArg, args) {
      return fakeNatives.has(thisArg)
        ? fakeNatives.get(thisArg)
        : Reflect.apply(target, thisArg, args);
    }
  });
  const disguise = (fn, name) => {
    fakeNatives.set(fn, `function ${name}() { [native code] }`);
    return fn;
  };

  const spoof = (prop, value) => {
    const getter = disguise(() => value, `get ${prop}`);
    for (const target of [Document.prototype, document]) {
      try {
        Object.defineProperty(target, prop, { get: getter, configurable: true });
      } catch (e) {}
    }
  };

  spoof('hidden', false);
  spoof('visibilityState', 'visible');

  // Register first (document-start) so these run before Twitch's listeners
  const stop = (e) => e.stopImmediatePropagation();
  document.addEventListener('visibilitychange', stop, true);
  window.addEventListener('visibilitychange', stop, true);

  if (CONFIG.spoofFocus) {
    try {
      Document.prototype.hasFocus = disguise(() => true, 'hasFocus');
    } catch (e) {}

    // Window-level blur only, so inputs like chat keep working
    window.addEventListener('blur', (e) => {
      if (e.target === window) e.stopImmediatePropagation();
    }, true);
  }

  if (CONFIG.forceSourceQuality) {
    try {
      localStorage.setItem('video-quality', JSON.stringify({ default: 'chunked' }));
    } catch (e) {}
  }
})();
