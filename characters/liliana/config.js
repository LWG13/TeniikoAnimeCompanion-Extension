(function attachLilianaConfig(global) {
  "use strict";

  const JSDELIVR_GH_BASE = global.JSDELIVR_GH_BASE || "https://cdn.jsdelivr.net/gh";
  const PET_REPO = global.PET_REPO || "LWG13/TeniikoAnimeCompanion-Extension";
  const LILIANA_REF = global.LILIANA_REF || global.PET_REF || "v1.0.4";

  const LILIANA_ROOT = "asset";

  const LILIANA_MOOD_LEVELS = Object.freeze({
    SOFT: "soft",
    NEUTRAL: "neutral",
    POUTING: "pouting",
  });

  function resolveLilianaMoodLevel(moodValue = 50) {
    if (typeof moodValue === "string") {
      const key = moodValue.trim().toUpperCase();
      if (LILIANA_MOOD_LEVELS[key]) return LILIANA_MOOD_LEVELS[key];
    }
    const score = Number(moodValue);
    if (Number.isNaN(score) || score >= 65) return LILIANA_MOOD_LEVELS.SOFT;
    if (score >= 35) return LILIANA_MOOD_LEVELS.NEUTRAL;
    return LILIANA_MOOD_LEVELS.POUTING;
  }

  function buildLilianaAssetUrl(relativePath) {
    const cleanRoot = String(LILIANA_ROOT || "").replace(/^\/+|\/+$/g, "");
    const cleanPath = String(relativePath || "").replace(/^\/+/, "");
    return `${JSDELIVR_GH_BASE}/${PET_REPO}@${LILIANA_REF}/${cleanRoot}/${cleanPath}`;
  }

  function rangeLilianaPng(folder, prefix, count) {
    return Array.from({ length: count }, (_, i) =>
      buildLilianaAssetUrl(`${folder}/${prefix}${i + 1}.png`)
    );
  }

  const LILIANA_CONFIG = Object.freeze({
    id: "liliana",
    name: "Liliana",
    companionTitle: "Liliana Companion",
    stylePath: "characters/liliana/style.css",
    pronouns: Object.freeze({ self: "tớ", target: "cậu" }),
    storageKey: "lilianaState",
    domId: "liliana",
    assetRef: LILIANA_REF,
    assetRoot: LILIANA_ROOT,
    assetBase: `${JSDELIVR_GH_BASE}/${PET_REPO}@${LILIANA_REF}/${LILIANA_ROOT}`,

    supportsTailBrush: true,
    hasStarGame: true,
    starGame: Object.freeze({
      controllerKey: "LILIANA_STAR_GAME_CTRL",
      hostId: "lili-game-host",
      stylePath: "characters/liliana/bucketStarGame/style.css",
      assetsBase: "characters/liliana/bucketStarGame/assets/",
    }),
    minigame: Object.freeze({
      id: "bucketStar",
      label: "Game hứng sao",
      hostId: "lili-game-host",
    }),

    mood: Object.freeze({
      levels: LILIANA_MOOD_LEVELS,
      defaultScore: 50,
      minScore: 0,
      maxScore: 100,
      changeFramesOnMood: false,
      deltas: Object.freeze({
        hitbox: 1,
        hello: 3,
        complimentBeauty: 10,
        complimentTail: 10,
        tailBrush: 8,
        pokeSpam: -6,
        catchStar: 2,
        missStar: -2,
        gameWin: 12,
        gameLose: -8,
      }),
    }),

    scales: Object.freeze({
      standing: 2.4,
      sitting: 2.4,
      sittingFall: 1.75,
      left: 2.4,
      right: 2.4,
      sleep: 1.75,
      interaction: 2.42,
      dragging: 2.4,
      falling: 2.4,
      sitDown: 2.4,
    }),

    images: Object.freeze({
      standing: rangeLilianaPng("standing", "standing", 3),
      sitting: rangeLilianaPng("sitting", "sitting", 3),
      sittingFall: [buildLilianaAssetUrl("sitting/sitting4.png")],
      sitDown: [
        buildLilianaAssetUrl("standing/standing1.png"),
        ...rangeLilianaPng("sitDown", "sitDown", 3),
      ],
      sitUpFallback: [buildLilianaAssetUrl("waking/waking4.png")],
      sleep: rangeLilianaPng("sleep", "sleep", 8),
      waking: rangeLilianaPng("waking", "waking", 4),
      walking: Object.freeze({
        left: [buildLilianaAssetUrl("walking/walkLeft.png")],
        right: [buildLilianaAssetUrl("walking/walkRight.png")],
      }),
      handWave: rangeLilianaPng("handWave", "handWave", 2),
      tailBrush: rangeLilianaPng("tailBrush", "tailBrush", 5),
      interaction: Object.freeze({
        head: rangeLilianaPng("interaction", "clickHead", 3),
        body: rangeLilianaPng("interaction", "clickBody", 3),
        tail: rangeLilianaPng("interaction", "clickTail", 3),
        ear: rangeLilianaPng("interaction", "clickEar", 2),
        drag: [buildLilianaAssetUrl("interaction/drag.png")],
        falling: [buildLilianaAssetUrl("interaction/falling.png")],
      }),
      compliment: Object.freeze({
        beauty: [
          buildLilianaAssetUrl("compliment/surprise.png"),
          ...rangeLilianaPng("compliment/beautyCompliment", "beautiful", 4),
        ],
        tail: [
          buildLilianaAssetUrl("compliment/surprise.png"),
          ...rangeLilianaPng("compliment/tailCompliment", "showTail", 4),
        ],
      }),
      gameEmotion: Object.freeze({
        win: rangeLilianaPng("gameEmotion/win", "win", 2),
        loss: [buildLilianaAssetUrl("gameEmotion/loss/loss.png")],
        catchStar: rangeLilianaPng("gameEmotion/catchStar", "catchStar", 2),
        missStar: rangeLilianaPng("gameEmotion/missStar", "missStar", 2),
      }),
    }),

    resolveMoodLevel: resolveLilianaMoodLevel,

    resolveLifecycleFrames(stage) {
      const imgs = LILIANA_CONFIG.images;
      if (stage === "left") return imgs.walking.left;
      if (stage === "right") return imgs.walking.right;
      if (stage === "dragging") return imgs.interaction.drag;
      if (stage === "falling") return imgs.interaction.falling;
      return imgs[stage] || [];
    },

    resolveHitboxFrames(zone) {
      const zones = LILIANA_CONFIG.images.interaction;
      return zones[zone] || zones.body;
    },

    resolvePopupFrames(actionKey) {
      const c = LILIANA_CONFIG.images.compliment;
      if (actionKey === "complimentBeauty" || actionKey === "beauty") return c.beauty;
      if (actionKey === "complimentTail" || actionKey === "tail") return c.tail;
      return [];
    },
  });

  global.LILIANA_CONFIG = LILIANA_CONFIG;
})(typeof window !== "undefined" ? window : globalThis);
