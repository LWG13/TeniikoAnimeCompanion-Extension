(function attachTinikoConfig(global) {
  "use strict";

  const JSDELIVR_GH_BASE = global.JSDELIVR_GH_BASE || "https://cdn.jsdelivr.net/gh";
  const PET_REPO = global.PET_REPO || "LWG13/TeniikoAnimeCompanion-Extension";
  const TINIKO_REF = global.TINIKO_REF || global.PET_REF || "v1";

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

    // Tiniko không có game hứng sao hay chải đuôi
    hasStarGame: false,
    starGame: null,
    supportsTailBrush: false,
    minigame: Object.freeze({
      id: "energyBalance",
      label: "Cân bằng năng lượng",
      hostId: "tiniko-energy-game-host",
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

    popupActions: Object.freeze({
      complimentKimono: Object.freeze({
        folder: "complimentKimono",
        base: Object.freeze([
          "tinikoComplimentKimono1.png",
          "tinikoComplimentKimono2.png",
        ]),
        f3: Object.freeze({
          normal: "tinikoComplimentKimono3.png",
          pouting: "tinikoComplimentKimonoPouting3.png",
        }),
      }),
      soothe: Object.freeze({
        folder: "soothe",
        base: Object.freeze([
          "tinikoSoothe1.png",
          "tinikoSoothe2.png",
        ]),
        f3: Object.freeze({
          normal: "tinikoSoothe3.png",
          pouting: "tinikoSoothePouting3.png",
        }),
      }),
      tease: Object.freeze({
        folder: "tease",
        base: Object.freeze([
          "tinikoTease1.png",
          "tinikoTease2.png",
        ]),
        f3: Object.freeze({
          normal: "tinikoTease3.png",
          pouting: "tinikoTeasePouting3.png",
        }),
      }),
    }),

    hitbox: Object.freeze({
      folder: "interaction",
      changeFramesOnMood: false,
      zones: Object.freeze({
        head: Object.freeze([
          "tinikoClickHead1.png",
          "tinikoClickHead2.png",
          "tinikoClickHead3.png",
        ]),
        ear: Object.freeze([
          "tinikoClickEar1.png",
          "tinikoClickEar2.png",
          "tinikoClickEar3.png",
        ]),
        body: Object.freeze([
          "tinikoClickBody1.png",
          "tinikoClickBody2.png",
          "tinikoClickBody3.png",
        ]),
        tail: Object.freeze([
          "tinikoClickTail1.png",
          "tinikoClickTail2.png",
          "tinikoClickTail3.png",
        ]),
      }),
      drag: "tinikoDrag.png",
      falling: "tinikoFalling.png",
    }),

    lifecycle: Object.freeze({
      standing: Object.freeze({ folder: "standing", prefix: "tinikoStanding", count: 3 }),
      sitDown: Object.freeze({ folder: "sitDown", prefix: "tinikoSitDown", count: 3 }),
      sitting: Object.freeze({ folder: "sitting", prefix: "tinikoSitting", count: 4 }),
      sittingFall: "sitting/tinikoSittingFall.png",
      sleep: Object.freeze({ folder: "sleep", prefix: "tinikoSleep", count: 7 }),
      waking: Object.freeze({ folder: "waking", prefix: "tinikoWaking", count: 4 }),
      walking: Object.freeze({
        left: "walking/tinikoWalkLeft.png",
        right: "walking/tinikoWalkRight.png",
      }),
    }),

    resolveMoodLevel: resolveTinikoMoodLevel,

    resolvePopupFrames(actionKey, moodValue = 50) {
      const entry = TINIKO_CONFIG.popupActions[actionKey];
      if (!entry) return [];
      const moodLevel = resolveTinikoMoodLevel(moodValue);
      const f3File =
        moodLevel === TINIKO_MOOD_LEVELS.POUTING
          ? entry.f3.pouting
          : entry.f3.normal;
      return [...entry.base, f3File].map((file) =>
        buildTinikoAssetUrl(`${entry.folder}/${file}`)
      );
    },

    resolveHitboxFrames(zone) {
      const zones = TINIKO_CONFIG.hitbox.zones;
      const files = zones[zone] || zones.body;
      return files.map((file) =>
        buildTinikoAssetUrl(`${TINIKO_CONFIG.hitbox.folder}/${file}`)
      );
    },

    resolveLifecycleFrames(stage) {
      const lc = TINIKO_CONFIG.lifecycle;
      if (stage === "left") {
        return [buildTinikoAssetUrl(lc.walking.left)];
      }
      if (stage === "right") {
        return [buildTinikoAssetUrl(lc.walking.right)];
      }
      if (stage === "dragging") {
        return [buildTinikoAssetUrl(`${TINIKO_CONFIG.hitbox.folder}/${TINIKO_CONFIG.hitbox.drag}`)];
      }
      if (stage === "falling") {
        return [buildTinikoAssetUrl(`${TINIKO_CONFIG.hitbox.folder}/${TINIKO_CONFIG.hitbox.falling}`)];
      }
      if (stage === "tailBrush") {
        return [];
      }

      const spec = lc[stage];
      if (!spec) return [];
      if (typeof spec === "string") return [buildTinikoAssetUrl(spec)];
      return Array.from({ length: spec.count }, (_, idx) =>
        buildTinikoAssetUrl(`${spec.folder}/${spec.prefix}${idx + 1}.png`)
      );
    },
  });

  global.TINIKO_CONFIG = TINIKO_CONFIG;
})(typeof window !== "undefined" ? window : globalThis);
