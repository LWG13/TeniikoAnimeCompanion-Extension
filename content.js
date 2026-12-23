(function bootCompanion(global) {
  "use strict";

  const DEFAULT_CHAR_ID = "tiniko";

  const REGISTRY = Object.freeze({
    liliana: () => ({
      config: global.LILIANA_CONFIG,
      dialogues: global.LILIANA_DIALOGUES,
      sounds: global.LILIANA_SOUND,
    }),
    tiniko: () => ({
      config: global.TINIKO_CONFIG,
      dialogues: global.TINIKO_DIALOGUES,
      sounds: global.TINIKO_SOUND,
    }),
    
  });

  let currentEngine = null;
  let currentId = null;

  function mountCharacter(charId) {
    const targetId = REGISTRY[charId] ? charId : DEFAULT_CHAR_ID;
    if (currentEngine && currentId === targetId) return;

    const entry = REGISTRY[targetId]();
    if (!entry?.config || typeof global.createPetEngine !== "function") return;

    if (currentEngine) {
      currentEngine.destroy(false);
      const prevEl = document.getElementById(currentEngine.config.domId);
      if (prevEl) prevEl.remove();
      currentEngine = null;
    }

    currentId = targetId;
    currentEngine = global.createPetEngine(entry.config, {
      dialogues: entry.dialogues || {},
      sounds: entry.sounds || {}
    });
  }

  function hasStorage() {
    return typeof chrome !== "undefined" && Boolean(chrome.storage?.local);
  }

  if (hasStorage()) {
    chrome.storage.local.get(["activeCharacter"], (res) => {
      const saved = res?.activeCharacter;
      const initialId = saved && REGISTRY[saved] ? saved : DEFAULT_CHAR_ID;

      mountCharacter(initialId);

      if (!saved || !REGISTRY[saved]) {
        chrome.storage.local.set({ activeCharacter: DEFAULT_CHAR_ID }, () => {
          void chrome.runtime?.lastError;
        });
      }
    });

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local" || !changes.activeCharacter) return;
      const nextId = changes.activeCharacter.newValue;
      if (nextId && REGISTRY[nextId]) {
        mountCharacter(nextId);
      }
    });
  } else {
    mountCharacter(DEFAULT_CHAR_ID);
  }
})(typeof window !== "undefined" ? window : globalThis);
