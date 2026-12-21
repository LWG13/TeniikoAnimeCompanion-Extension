(function attachMinigameHost(global) {
  "use strict";

  const HOST_ID = "pet-minigame-host";
  const Z_BACKDROP = 2147483640;
  const Z_MODAL = 2147483645;
  const Z_PET = 2147483650;

  const registry = new Map();
  let activeSession = null;

  const BASE_SHADOW_CSS = `
    :host {
      all: initial;
      position: fixed;
      inset: 0;
      z-index: ${Z_BACKDROP};
      display: none;
      pointer-events: none;
    }
    :host(.is-open) {
      display: block;
    }
    .backdrop {
      position: fixed;
      inset: 0;
      background: rgba(5, 13, 25, 0.62);
      pointer-events: auto;
    }
    .panel {
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      z-index: ${Z_MODAL};
      pointer-events: auto;
      width: min(94vw, 620px);
      max-height: 88vh;
      overflow: auto;
      border-radius: 16px;
      background: #0d1b2a;
      color: #f4f6ff;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.45);
      font-family: system-ui, -apple-system, sans-serif;
      padding: 12px;
    }
  `;

  function resolveUrl(path) {
    if (!path) return "";
    if (/^(https?:|chrome-extension:|data:|blob:)/i.test(path)) return path;
    if (typeof chrome !== "undefined" && chrome.runtime?.getURL) {
      return chrome.runtime.getURL(path.replace(/^\/+/, ""));
    }
    return path;
  }

  function raisePetAboveGame(cfg) {
    const petRoot = document.getElementById(cfg?.domId || "liliana");
    if (petRoot) petRoot.style.zIndex = String(Z_PET);
    const bubble =
      petRoot?.querySelector("#pet-speech-bubble") ||
      document.getElementById("pet-speech-bubble");
    if (bubble) bubble.style.zIndex = String(Z_PET + 10);
  }

  function ensureHost() {
    let host = document.getElementById(HOST_ID);
    if (!host) {
      host = document.createElement("div");
      host.id = HOST_ID;
      (document.body || document.documentElement).appendChild(host);
    }
    const shadow = host.shadowRoot || host.attachShadow({ mode: "open" });
    if (!shadow.querySelector("style[data-pet-host]")) {
      const style = document.createElement("style");
      style.setAttribute("data-pet-host", "1");
      style.textContent = BASE_SHADOW_CSS;
      shadow.appendChild(style);
    }
    return { host, shadow };
  }

  function injectGameStyle(shadow, stylePath) {
    const href = resolveUrl(stylePath);
    if (!href) return;
    const prev = shadow.querySelector("link[data-game-style]");
    if (prev) prev.remove();
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.setAttribute("data-game-style", "1");
    link.href = href;
    shadow.appendChild(link);
  }

  function register(gameId, adapter) {
    if (!gameId || !adapter) return;
    registry.set(gameId, adapter);
    if (gameId === "bucketStar") {
      global.PET_STAR_GAME_ADAPTER = adapter;
    }
  }

  function close() {
    const host = document.getElementById(HOST_ID);
    if (activeSession) {
      const { adapter, ctx } = activeSession;
      try {
        adapter?.onClose?.(ctx);
      } catch {
        // Bỏ qua lỗi dọn dẹp khi đóng game
      }
      activeSession = null;
    }
    if (!host) return;
    host.classList.remove("is-open");
    host.shadowRoot?.querySelectorAll("[data-game-root]").forEach((el) => el.remove());
    host.shadowRoot?.querySelectorAll("link[data-game-style]").forEach((el) => el.remove());
  }

  function open(cfg, helpers = {}) {
    close();

    const { host, shadow } = ensureHost();
    const gameId = cfg?.minigame?.id || (cfg?.hasStarGame ? "bucketStar" : "");

    helpers.ensureVisible?.();
    raisePetAboveGame(cfg);

    const adapter =
      registry.get(gameId) ||
      (gameId === "bucketStar"
        ? global.PET_STAR_GAME_ADAPTER
        : global.PET_ENERGY_GAME_ADAPTER);

    const stylePath = adapter?.stylePath || cfg?.starGame?.stylePath || "";
    injectGameStyle(shadow, stylePath);

    const container = document.createElement("div");
    container.setAttribute("data-game-root", gameId || "game");
    container.innerHTML = `
      <div class="backdrop"></div>
      <div class="panel" role="dialog" aria-modal="true">
        <div data-mount></div>
      </div>
    `;

    container.querySelector(".backdrop")?.addEventListener("click", close);
    shadow.appendChild(container);
    host.classList.add("is-open");

    const mountEl = container.querySelector("[data-mount]");
    const ctx = {
      shadow,
      mountEl,
      config: cfg,
      cfg,
      helpers,
      close,
    };

    activeSession = { adapter, ctx };

    if (!adapter?.mount) {
      if (mountEl) {
        mountEl.textContent = `Chưa đăng ký adapter cho minigame "${gameId}".`;
      }
      return;
    }

    if (adapter.mount.length >= 2) {
      adapter.mount(mountEl, ctx);
    } else {
      adapter.mount(ctx);
    }
  }

  global.PET_MINIGAME_HOST = {
    register,
    open,
    close,
    raisePetAboveGame,
  };
})(typeof window !== "undefined" ? window : globalThis);
