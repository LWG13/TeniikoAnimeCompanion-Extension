(function attachTinikoConfig(global) {
  "use strict";

  const JSDELIVR_GH_BASE = global.JSDELIVR_GH_BASE || "https://cdn.jsdelivr.net/gh";
  const PET_REPO = global.PET_REPO || "LWG13/TeniikoAnimeCompanion-Extension";
  const TINIKO_REF = global.TINIKO_REF || global.PET_REF || "v1.0.4";

  const TINIKO_ROOT = "assetTiniko";

  const TINIKO_MOOD_LEVELS = Object.freeze({
    SOFT: "soft",
    NEUTRAL: "neutral",
    POUTING: "pouting",
  });

  function resolveTinikoMoodLevel(moodValue = 50) {
    if (typeof moodValue === "string") {
      const key = moodValue.trim().toUpperCase();
      if (TINIKO_MOOD_LEVELS[key]) return TINIKO_MOOD_LEVELS[key];
    }
    const score = Number(moodValue);
    if (Number.isNaN(score) || score >= 65) return TINIKO_MOOD_LEVELS.SOFT;
    if (score >= 35) return TINIKO_MOOD_LEVELS.NEUTRAL;
    return TINIKO_MOOD_LEVELS.POUTING;
  }

  function buildTinikoAssetUrl(relativePath) {
    const cleanRoot = String(TINIKO_ROOT || "").replace(/^\/+|\/+$/g, "");
    const cleanPath = String(relativePath || "").replace(/^\/+/, "");
    return `${JSDELIVR_GH_BASE}/${PET_REPO}@${TINIKO_REF}/${cleanRoot}/${cleanPath}`;
  }

  function rangeTinikoPng(folder, prefix, count) {
    return Array.from({ length: count }, (_, i) =>
      buildTinikoAssetUrl(`${folder}/${prefix}${i + 1}.png`)
    );
  }

  function buildPopupActionFrames(folder, prefix, poutingFile) {
    const base = rangeTinikoPng(folder, prefix, 2);
    const normalLast = buildTinikoAssetUrl(`${folder}/${prefix}3.png`);
    const poutingLast = buildTinikoAssetUrl(`${folder}/${poutingFile}`);
    return Object.freeze({
      normal: Object.freeze([...base, normalLast]),
      pouting: Object.freeze([...base, poutingLast]),
    });
  }

  const TINIKO_CONFIG = Object.freeze({
    id: "tiniko",
    name: "Tiniko",
    companionTitle: "Tiniko Companion",
    stylePath: "characters/tiniko/style.css",
    pronouns: Object.freeze({ self: "tôi", target: "cậu" }),
    storageKey: "tinikoState",
    domId: "tiniko",
    assetRef: TINIKO_REF,
    assetRoot: TINIKO_ROOT,
    assetBase: `${JSDELIVR_GH_BASE}/${PET_REPO}@${TINIKO_REF}/${TINIKO_ROOT}`,

    supportsTailBrush: false,
    hasStarGame: false,
    energyBalance: null,
    minigame: Object.freeze({
      id: "energyBalance",
      label: "Cân bằng năng lượng",
      hostId: "tiniko-energy-game-host",
      controllerKey: "TINIKO_ENERGY_GAME_CONTROLLER",
    }),

    mood: Object.freeze({
      levels: TINIKO_MOOD_LEVELS,
      defaultScore: 50,
      minScore: 0,
      maxScore: 100,
      changeFramesOnMood: true,
      deltas: Object.freeze({
        hitbox: 1,
        hello: 2,
        complimentKimono: 10,
        soothe: 8,
        tease: -4,
        pokeSpam: -6,
        energyBalanceWin: 10,
        energyBalanceLose: -5,
      }),
    }),

    scales: Object.freeze({
      standing: 2.4,
      sitting: 2.4,
      sittingFall: 1.75,
      left: 2.4,
      right: 2.3,
      sleep: 1.65,
      interaction: 2.42,
      dragging: 2.4,
      falling: 2.4,
      sitDown: 1.75,
    }),

    images: Object.freeze({
      standing: rangeTinikoPng("standing", "tinikoStanding", 3),
      sitDown: rangeTinikoPng("sitDown", "tinikoSitDown", 3),
      sitting: rangeTinikoPng("sitting", "tinikoSitting", 4),
      sittingFall: [buildTinikoAssetUrl("sitting/tinikoSittingFall.png")],
      sleep: rangeTinikoPng("sleep", "tinikoSleep", 7),
      waking: rangeTinikoPng("waking", "tinikoWaking", 4),
      walking: Object.freeze({
        left: [buildTinikoAssetUrl("walking/tinikoWalkLeft.png")],
        right: [buildTinikoAssetUrl("walking/tinikoWalkRight.png")],
      }),
      interaction: Object.freeze({
        head: rangeTinikoPng("interaction", "tinikoClickHead", 3),
        ear: rangeTinikoPng("interaction", "tinikoClickEar", 3),
        body: rangeTinikoPng("interaction", "tinikoClickBody", 3),
        tail: rangeTinikoPng("interaction", "tinikoClickTail", 3),
        drag: [buildTinikoAssetUrl("interaction/tinikoDrag.png")],
        falling: [buildTinikoAssetUrl("interaction/tinikoFalling.png")],
      }),
      popupActions: Object.freeze({
        complimentKimono: buildPopupActionFrames(
          "complimentKimono",
          "tinikoComplimentKimono",
          "tinikoComplimentKimonoPouting3.png"
        ),
        soothe: buildPopupActionFrames(
          "soothe",
          "tinikoSoothe",
          "tinikoSoothePouting3.png"
        ),
        tease: buildPopupActionFrames(
          "tease",
          "tinikoTease",
          "tinikoTeasePouting3.png"
        ),
      }),
      gameEmotion: Object.freeze({
        win: rangeTinikoPng("gameEmotion/win", "tinikoWin", 2),
        loss: [buildTinikoAssetUrl("gameEmotion/loss/tinikoLoss.png")],
        inPart: rangeTinikoPng("gameEmotion/inPart", "tinikoInPart", 2),
        overPart: rangeTinikoPng("gameEmotion/overPart", "tinikoOverPart", 2),
        underPart: rangeTinikoPng("gameEmotion/underPart", "tinikoUnderPart", 2),
      }),
    }),

    resolveMoodLevel: resolveTinikoMoodLevel,

    resolveLifecycleFrames(stage) {
      const imgs = TINIKO_CONFIG.images;
      if (stage === "left") return imgs.walking.left;
      if (stage === "right") return imgs.walking.right;
      if (stage === "dragging") return imgs.interaction.drag;
      if (stage === "falling") return imgs.interaction.falling;
      if (stage === "tailBrush") return [];
      return imgs[stage] || [];
    },

    resolveHitboxFrames(zone) {
      const zones = TINIKO_CONFIG.images.interaction;
      return zones[zone] || zones.body;
    },

    resolvePopupFrames(actionKey, moodValue = 50) {
      const entry = TINIKO_CONFIG.images.popupActions[actionKey];
      if (!entry) return [];
      const moodLevel = resolveTinikoMoodLevel(moodValue);
      return moodLevel === TINIKO_MOOD_LEVELS.POUTING ? entry.pouting : entry.normal;
    },

    resolveGameEmotionFrames(emotionKey, fallback = []) {
      const emotions = TINIKO_CONFIG.images.gameEmotion;
      return emotions[emotionKey] || fallback;
    },
  });

  global.TINIKO_CONFIG = TINIKO_CONFIG;
})(typeof window !== "undefined" ? window : globalThis);
