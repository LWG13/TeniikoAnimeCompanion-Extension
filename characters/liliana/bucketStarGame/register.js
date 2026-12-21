(function registerLilianaBucketStarGame(global) {
  "use strict";

  const host = global.PET_MINIGAME_HOST;
  if (!host || typeof global.createBucketStarGame !== "function") return;

  host.register("bucketStar", {
    title: "Catch the Stars",
    stylePath: "characters/liliana/bucketStarGame/style.css",
    mount(mountEl, ctx) {
      const cfg = ctx.config || {};
      const ctrlKey = cfg.starGame?.controllerKey || "LILIANA_STAR_GAME_CTRL";

      const activeCtrl = global[ctrlKey] || global.lilianaGameController;
      if (activeCtrl) {
        global.lilianaGameController = activeCtrl;
        global[ctrlKey] = activeCtrl;
      }

      const page = document.createElement("main");
      page.className = "page lili-star-frame";
      page.style.width = "100%";

      const gameRoot = document.createElement("section");
      gameRoot.id = "game-root";
      gameRoot.className = "game";

      page.appendChild(gameRoot);
      mountEl.appendChild(page);

      const assetsBase =
        typeof chrome !== "undefined" && chrome.runtime?.getURL
          ? chrome.runtime.getURL("characters/liliana/bucketStarGame/assets/")
          : "./assets/";

      const instance = global.createBucketStarGame({
        root: gameRoot,
        assetsBase,
        controllerKey: ctrlKey,
        onClose: () => ctx.close(),
      });

      ctx._bucketStarInstance = instance;
    },
    onClose(ctx) {
      ctx?._bucketStarInstance?.destroy?.();
      ctx._bucketStarInstance = null;
    },
  });
})(typeof window !== "undefined" ? window : globalThis);
