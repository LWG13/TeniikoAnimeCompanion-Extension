(function registerTinikoEnergyBalanceGame(global) {
  "use strict";

  const host = global.PET_MINIGAME_HOST;
  if (!host || typeof global.createEnergyBalanceGame !== "function") return;

  host.register("energyBalance", {
    title: "Cân Bằng Năng Lượng",
    stylePath: "characters/tiniko/energyBalanceGame/style.css",
    mount(mountEl, ctx) {
      const cfg = ctx.config || ctx.cfg || {};
      const ctrlKey =
        cfg.minigame?.controllerKey ||
        cfg.starGame?.controllerKey ||
        "TINIKO_ENERGY_GAME_CONTROLLER";

      const activeCtrl = global[ctrlKey] || global.tinikoEnergyController;
      if (activeCtrl) {
        global.tinikoEnergyController = activeCtrl;
        global[ctrlKey] = activeCtrl;
      }

      const page = document.createElement("main");
      page.className = "page tiniko-energy-frame";
      page.style.width = "100%";

      const gameRoot = document.createElement("section");
      gameRoot.id = "energy-game-root";
      gameRoot.className = "energy-game";

      page.appendChild(gameRoot);
      mountEl.appendChild(page);

      const assetsBase =
        typeof chrome !== "undefined" && chrome.runtime?.getURL
          ? chrome.runtime.getURL("characters/tiniko/energyBalanceGame/assets/")
          : "./assets/";

      const instance = global.createEnergyBalanceGame({
        root: gameRoot,
        assetsBase,
        controllerKey: ctrlKey,
        config: cfg,
        helpers: ctx.helpers,
        onClose: () => ctx.close(),
      });

      ctx._energyBalanceInstance = instance;
    },
    onClose(ctx) {
      ctx?._energyBalanceInstance?.destroy?.();
      if (ctx) ctx._energyBalanceInstance = null;
    },
  });
})(typeof window !== "undefined" ? window : globalThis);
