// ==UserScript==
// @name         Twitch: Keep Quality in Background Tab
// @namespace    https://twitch.tv/
// @version      2.0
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
    spoofFocus: true,        // make the page think the window is focused
    forceSourceQuality: false // set true to pin quality to "Source" (chunked)
  };

  // Makes replaced functions/getters look native (harder for the page to detect)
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

  // Override a getter on both the prototype and the document instance
  const spoof = (prop, value) => {
    const getter = disguise(() => value, `get ${prop}`);
    for (const target of [Document.prototype, document]) {
      try {
        Object.defineProperty(target, prop, { get: getter, configurable: true });
      } catch (e) { /* property not available in this browser */ }
    }
  };

  spoof('hidden', false);
  spoof('webkitHidden', false);
  spoof('visibilityState', 'visible');
  spoof('webkitVisibilityState', 'visible');

  // Swallow visibility events before the page's listeners see them
  const stop = (e) => e.stopImmediatePropagation();
  ['visibilitychange', 'webkitvisibilitychange'].forEach((evt) => {
    document.addEventListener(evt, stop, true);
    window.addEventListener(evt, stop, true);
  });

  if (CONFIG.spoofFocus) {
    try {
      Document.prototype.hasFocus = disguise(() => true, 'hasFocus');
    } catch (e) {}

    // Only block blur/focus-loss on the window itself, not on inputs inside the page
    const stopWindowOnly = (e) => {
      if (e.target === window || e.target === document) e.stopImmediatePropagation();
    };
    window.addEventListener('blur', stopWindowOnly, true);
    window.addEventListener('pagehide', stopWindowOnly, true);
  }

  // Optional: pin the saved quality preference to Source
  if (CONFIG.forceSourceQuality) {
    try {
      localStorage.setItem('video-quality', JSON.stringify({ default: 'chunked' }));
    } catch (e) {}
  }
})();
