(function attachPetEngine(global) {
  "use strict";

  const FRAME_MS = {
    sitDown: 600,
    tailBrush: 600,
    sleep: 600,
  };

  const Z_GAME_BUBBLE = "2147483660";

  function assetUrlLocal(path) {
    if (
      typeof chrome !== "undefined" &&
      chrome.runtime &&
      typeof chrome.runtime.getURL === "function"
    ) {
      return chrome.runtime.getURL(path);
    }
    return path;
  }

  function normalizeCharacterConfig(rawConfig) {
    if (!rawConfig || typeof rawConfig !== "object") {
      throw new Error("PetEngine: Missing character config");
    }

    const images = rawConfig.images || null;
    const resolveLifecycle = (stage) => {
      if (typeof rawConfig.resolveLifecycleFrames === "function") {
        const frames = rawConfig.resolveLifecycleFrames(stage);
        if (Array.isArray(frames) && frames.length) return frames;
      }
      if (!images) return [];
      if (stage === "left") return images.walking?.left || [];
      if (stage === "right") return images.walking?.right || [];
      if (stage === "dragging") return images.interaction?.drag || [];
      if (stage === "falling") return images.interaction?.falling || [];
      return images[stage] || [];
    };

    const resolveHitbox = (zone) => {
      if (typeof rawConfig.resolveHitboxFrames === "function") {
        const frames = rawConfig.resolveHitboxFrames(zone);
        if (Array.isArray(frames) && frames.length) return frames;
      }
      return images?.interaction?.[zone] || images?.interaction?.body || [];
    };

    const resolvePopup = (actionKey, moodScore = 50, extra = {}) => {
      if (typeof rawConfig.resolvePopupFrames === "function") {
        const frames = rawConfig.resolvePopupFrames(actionKey, moodScore, extra);
        if (Array.isArray(frames) && frames.length) return frames;
      }
      return [];
    };

    const resolveGameEmotion = (emotionKey, fallback = []) => {
      if (typeof rawConfig.resolveGameEmotionFrames === "function") {
        const frames = rawConfig.resolveGameEmotionFrames(emotionKey, null);
        if (Array.isArray(frames) && frames.length) return frames;
      }
      const emotions = images?.gameEmotion;
      if (emotions && Array.isArray(emotions[emotionKey]) && emotions[emotionKey].length) {
        return emotions[emotionKey];
      }
      return fallback;
    };

    const gameEmotion = {
      win: resolveGameEmotion("win", []),
      loss: resolveGameEmotion("loss", []),
      catchStar: resolveGameEmotion("catchStar", []),
      missStar: resolveGameEmotion("missStar", []),
      inPart: resolveGameEmotion("inPart", []),
      overPart: resolveGameEmotion("overPart", []),
      underPart: resolveGameEmotion("underPart", []),
    };

    const petImages = {
      standing: resolveLifecycle("standing"),
      sitting: resolveLifecycle("sitting"),
      sittingFall: resolveLifecycle("sittingFall"),
      left: resolveLifecycle("left"),
      right: resolveLifecycle("right"),
      dragging: resolveLifecycle("dragging"),
      falling: resolveLifecycle("falling"),
      sitDown: images?.sitUpFallback || resolveLifecycle("sitDown"),
    };

    const supportsTailBrush =
      rawConfig.supportsTailBrush !== undefined
        ? Boolean(rawConfig.supportsTailBrush)
        : Boolean(images?.tailBrush?.length);

    const scales = Object.assign(
      {
        standing: 2.3,
        sitting: 1.65,
        sittingFall: 1.65,
        left: 2.3,
        right: 2.3,
        sleep: 1.65,
        interaction: 2.3,
        dragging: 2.3,
        falling: 2.3,
      },
      rawConfig.scales || {}
    );
    if (scales.sitDown === undefined) {
      scales.sitDown = rawConfig.scales?.sitting ?? scales.sitting;
    }

    return {
      id: rawConfig.id || "pet",
      name: rawConfig.name || "Pet",
      companionTitle: rawConfig.companionTitle || rawConfig.name || "Pet",
      stylePath: rawConfig.stylePath || "",
      domId: rawConfig.domId || rawConfig.id || "pet",
      storageKey: rawConfig.storageKey || `${rawConfig.id || "pet"}State`,
      pronouns: rawConfig.pronouns || { self: "tớ", target: "cậu" },
      supportsTailBrush,
      hasStarGame: Boolean(rawConfig.hasStarGame),
      starGame: rawConfig.starGame || null,
      minigame: rawConfig.minigame || null,
      moodMeta: rawConfig.mood || {
        defaultScore: 50,
        minScore: 0,
        maxScore: 100,
        deltas: {},
      },
      resolveMoodLevel:
        typeof rawConfig.resolveMoodLevel === "function"
          ? rawConfig.resolveMoodLevel
          : (score) => (score >= 65 ? "soft" : score >= 35 ? "neutral" : "pouting"),
      resolvePopupFrames: resolvePopup,
      resolveGameEmotionFrames: resolveGameEmotion,
      scales,
      petImages,
      sitDownFrames: resolveLifecycle("sitDown"),
      brushTailFrames: supportsTailBrush ? resolveLifecycle("tailBrush") : [],
      sittingFrames: petImages.sitting,
      wakingUpFrames: resolveLifecycle("waking"),
      sleepFrames: resolveLifecycle("sleep"),
      handWaveFrames: resolveLifecycle("handWave"),
      interactionImages: {
        head: resolveHitbox("head"),
        body: resolveHitbox("body"),
        tail: resolveHitbox("tail"),
        ear: resolveHitbox("ear"),
        drag: resolveLifecycle("dragging"),
        falling: resolveLifecycle("falling"),
      },
      gameEmotion,
      bucketStarEmotion: gameEmotion,
    };
  }

  function createPetEngine(rawConfig, options = {}) {
    const cfg = normalizeCharacterConfig(rawConfig);
    const dialogues = options.dialogues || {};
    const audioPack = options.sounds || {};
    const overrideLeft =
      typeof options.overrideLeft === "number" && Number.isFinite(options.overrideLeft)
        ? options.overrideLeft
        : null;

    const quotesByPart = dialogues.byPart || {};
    const quotesPoke = dialogues.poke || [
      "Bấm nhiều quá rồi đấy nhé!",
      "Đừng chọc nữa!",
    ];

    const bubbleSound = audioPack.bubbleSound;
    const complimentSound = audioPack.complimentSound;
    const hmphSound = audioPack.tease;
    const helloAudio = audioPack.helloSound;

    function ensurePetDOM() {
      let root = document.getElementById(cfg.domId);
      const fallbackSrc =
        cfg.petImages.standing[0] || cfg.petImages.sittingFall[0] || "";

      if (!root) {
        root = document.createElement("div");
        root.id = cfg.domId;
        root.className = "pet standing";
        root.innerHTML = `
          <div id="pet-speech-bubble" class="speech-bubble"></div>
          <div id="pet-visual">
            <img id="pet-image" src="${fallbackSrc}" alt="${cfg.name}" draggable="false">
            <div id="hitboxes">
              <div class="hitbox" id="head-area" data-action="head"></div>
              <div class="hitbox" id="ear-area" data-action="ear"></div>
              <div class="hitbox" id="body-area" data-action="body"></div>
              <div class="hitbox" id="tail-area" data-action="tail"></div>
            </div>
          </div>
        `;
        (document.body || document.documentElement).appendChild(root);
      }
      const imgPet = root.querySelector("#pet-image");
      if (imgPet && fallbackSrc) {
        imgPet.src = fallbackSrc;
        imgPet.alt = cfg.name;
      }

      root.style.opacity = "1";
      root.style.transition = "none";
      root.style.filter = "none";
      root.style.boxShadow = "none";

      const visualEl = root.querySelector("#pet-visual");
      if (visualEl) {
        visualEl.style.transformOrigin = "center bottom";
        visualEl.style.transition = "none";
        visualEl.style.filter = "none";
        visualEl.style.boxShadow = "none";
      }

      const imgEl = root.querySelector("#pet-image");
      if (imgEl) {
        imgEl.style.display = "block";
        imgEl.style.transformOrigin = "center bottom";
        imgEl.style.transition = "none";
        imgEl.style.filter = "none";
        imgEl.style.boxShadow = "none";
      }

      const bubbleEl = root.querySelector("#pet-speech-bubble");
      if (bubbleEl) {
        Object.assign(bubbleEl.style, {
          position: "fixed",
          top: "auto",
          bottom: "auto",
          left: "8px",
          transform: "none",
          marginBottom: "0",
          padding: "6px 11px",
          background: "rgba(255, 255, 255, 0.96)",
          color: "#222",
          fontSize: "12px",
          fontWeight: "600",
          lineHeight: "1.35",
          border: "1px solid lightblue",
          borderRadius: "10px",
          boxShadow: "0 4px 12px rgba(0, 0, 0, 0.18)",
          pointerEvents: "none",
          opacity: "0",
          width: "220px",
          transition: "opacity 0.25s ease",
          whiteSpace: "normal",
          overflowWrap: "break-word",
          textAlign: "center",
          maxWidth: "220px",
          zIndex: "2147483650",
        });
      }
      return root;
    }

    const petRoot = ensurePetDOM();
    const bubbleSpeech = petRoot.querySelector("#pet-speech-bubble");
    const petImage = petRoot.querySelector("#pet-image");
    const hitboxes = petRoot.querySelector("#hitboxes");
    const petVisual = petRoot.querySelector("#pet-visual");
    if (!petRoot || !petImage || !hitboxes || !petVisual) return null;

    function syncBubbleLayerForGame(inGame) {
      if (!bubbleSpeech) return;
      if (inGame) {
        if (bubbleSpeech.parentElement !== document.body) {
          (document.body || document.documentElement).appendChild(bubbleSpeech);
        }
        bubbleSpeech.style.position = "fixed";
        bubbleSpeech.style.zIndex = Z_GAME_BUBBLE;
      } else {
        if (bubbleSpeech.parentElement !== petRoot) {
          petRoot.insertBefore(bubbleSpeech, petVisual);
        }
        bubbleSpeech.style.zIndex = "2147483650";
      }
    }

    const petState = {
      pose: "standing",
      action: null,
      interaction: null,
      direction: "idle",
      isVisible: true,
      isDragging: false,
      isSleeping: false,
      isWakingUp: false,
      isBrushTail: false,
      moodScore: cfg.moodMeta.defaultScore ?? 50,
    };

    const cache = new Map();
    const pendingLoads = new Map();
    let corePreloaded = false;
    let gamePreloaded = false;

    function isReady(url) {
      return Boolean(url && cache.has(url));
    }

    function loadImage(url) {
      if (!url) return Promise.resolve(null);
      if (cache.has(url)) return Promise.resolve(cache.get(url));
      if (pendingLoads.has(url)) return pendingLoads.get(url);
      const p = new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          cache.set(url, img);
          pendingLoads.delete(url);
          resolve(img);
        };
        img.onerror = () => {
          pendingLoads.delete(url);
          resolve(null);
        };
        img.src = url;
      });
      pendingLoads.set(url, p);
      return p;
    }

    function preloadImages(urls) {
      const list = Array.isArray(urls) ? urls.flat(Infinity).filter(Boolean) : [];
      return Promise.all(list.map(loadImage));
    }

    function preloadCoreAssets() {
      if (corePreloaded || !petState.isVisible) return;
      corePreloaded = true;
      preloadImages([
        cfg.petImages.standing,
        cfg.petImages.sitting,
        cfg.petImages.left,
        cfg.petImages.right,
        cfg.petImages.dragging,
        cfg.petImages.falling,
        cfg.sittingFrames,
        cfg.sitDownFrames,
        cfg.handWaveFrames,
      ]);
    }

    function preloadGameAssets() {
      if (gamePreloaded) return;
      gamePreloaded = true;
      preloadImages([Object.values(cfg.gameEmotion || {})]);
    }

    function applyImageWhenReady(url, shouldApply = () => true) {
      if (!url) return;
      if (isReady(url)) {
        if (shouldApply() && petImage.src !== url) petImage.src = url;
        return;
      }
      loadImage(url).then((img) => {
        if (img && shouldApply() && petImage.src !== url) petImage.src = url;
      });
    }

    function transitionFrame({ targetUrl, shouldApply, retryCount = 0, maxRetries = 3, onProceed }) {
      if (!shouldApply()) return;
      if (!targetUrl || isReady(targetUrl)) {
        if (targetUrl && petImage.src !== targetUrl) petImage.src = targetUrl;
        onProceed?.(true, 0);
        return;
      }
      preloadImages([targetUrl]);
      if (retryCount < maxRetries) onProceed?.(false, retryCount + 1);
      else onProceed?.(true, 0);
    }

    function clearVisualEffects() {
      petRoot.style.transition = "none";
      petRoot.style.filter = "none";
      petRoot.style.boxShadow = "none";
      petVisual.style.transition = "none";
      petVisual.style.filter = "none";
      petVisual.style.boxShadow = "none";
      petVisual.style.transformOrigin = "center bottom";
      petImage.style.transition = "none";
      petImage.style.filter = "none";
      petImage.style.boxShadow = "none";
      petImage.style.transformOrigin = "center bottom";
    }

    function getInteractionScale() {
      if (typeof cfg.scales.interaction === "number" && cfg.scales.interaction > 0) {
        return cfg.scales.interaction;
      }
      return cfg.scales.standing ?? 2.3;
    }

    function getBottomAlignedTop(targetTop, groundOffset = 0) {
      const rect = petRoot.getBoundingClientRect();
      const h = rect.height || petRoot.offsetHeight || 100;
      const maxTop = Math.max(0, window.innerHeight - h + groundOffset);
      return Math.min(Math.max(0, targetTop), maxTop);
    }

    function snapToGround() {
      if (petState.isDragging || fallRaf !== null || isGameMode) return;
      petRoot.style.top = "auto";
      petRoot.style.bottom = "var(--tiniko-ground-offset, 0px)";
    }

    function applyScale(val) {
      clearVisualEffects();
      petVisual.style.transform = `scale(${val})`;
    }

    function getSitScale() {
      return cfg.scales.sitDown ?? cfg.scales.sitting ?? cfg.scales.sittingFall ?? 1.65;
    }

    function getMoodLevel() {
      return cfg.resolveMoodLevel(petState.moodScore);
    }

    function adjustMood(delta) {
      const min = cfg.moodMeta.minScore ?? 0;
      const max = cfg.moodMeta.maxScore ?? 100;
      petState.moodScore = Math.max(min, Math.min(max, petState.moodScore + Number(delta || 0)));
      return petState.moodScore;
    }

    function pickQuoteBucket(bucket) {
      if (!bucket) return [];
      if (Array.isArray(bucket)) return bucket;
      const level = getMoodLevel();
      return bucket[level] || bucket.neutral || bucket.soft || bucket.pouting || [];
    }

    let lastQuote = "";
    function pickRandom(list) {
      if (!Array.isArray(list) || !list.length) return "";
      if (list.length === 1) return (lastQuote = list[0]);
      const filtered = list.filter((q) => q !== lastQuote);
      const pool = filtered.length ? filtered : list;
      lastQuote = pool[Math.floor(Math.random() * pool.length)];
      return lastQuote;
    }

    let standingTimer = null;
    let standingSession = 0;
    let sittingTimer = null;
    let sitDownTimeout = null;
    let tailBrushTimeout = null;
    let tailBrushMaxTimeout = null;
    let sitUpTimeout = null;
    let popupTimeout = null;
    let interactionTimeout = null;
    let interactionFrameTimer = null;
    let fallRaf = null;
    let velocityY = 0;
    let sittingFallTimeout = null;
    let standAfterFallTimeout = null;
    let walkRaf = null;
    let walkDecisionTimeout = null;
    let waveTimer = null;
    let waveEndTimeout = null;
    let idleTimeout = null;
    let sleepFrameTimeout = null;
    let sleepMaxTimeout = null;
    let wakeTimeout = null;
    let wakeTransitionTimeout = null;
    let pendingAction = null;
    let pokeCount = 0;
    let pokeResetTimeout = null;
    let bubbleTimeout = null;
    let wasDragged = false;
    let dragResetTimeout = null;
    let isPointerDown = false;
    let startX = 0;
    let startY = 0;
    let offsetX = 0;
    let offsetY = 0;
    let isGameMode = false;
    let isGameFinished = false;
    let savedGameRect = null;
    let emotionTimer = null;
    let emotionTimeout = null;
    let isPlayingEmotion = false;

    let sleepSession = 0;
    let tailBrushSession = 0;
    let sequenceTimeout = null;
    let isDestroyed = false;

    function clearSequence() {
      clearTimeout(sequenceTimeout);
      sequenceTimeout = null;
    }

    function playFramesSequence(frames, { scale, frameMs = FRAME_MS.sitDown, isValid, onComplete }) {
      clearSequence();
      if (!Array.isArray(frames) || !frames.length) {
        onComplete?.();
        return;
      }
      preloadImages(frames);
      let idx = 0;
      let retry = 0;

      const step = () => {
        if (!isValid()) return;
        if (idx >= frames.length) {
          sequenceTimeout = null;
          onComplete?.();
          return;
        }
        applyScale(scale);
        transitionFrame({
          targetUrl: frames[idx],
          shouldApply: isValid,
          retryCount: retry,
          onProceed: (ok, nextRetry) => {
            if (ok) {
              idx += 1;
              retry = 0;
            } else {
              retry = nextRetry;
            }
            sequenceTimeout = setTimeout(step, frameMs);
          },
        });
      };

      step();
    }

    let bubbleAudioCtx = null;
    let bubbleGain = null;
    let currentAudio = null;
    const connectedAudio = new WeakSet();

    function ensureAudioGain(volume = 1.2) {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        if (!bubbleAudioCtx) {
          bubbleAudioCtx = new AudioCtx();
          bubbleGain = bubbleAudioCtx.createGain();
          bubbleGain.connect(bubbleAudioCtx.destination);
        }
        bubbleGain.gain.value = Math.max(0, volume);
        return bubbleAudioCtx;
      } catch (_) {
        bubbleAudioCtx = null;
        bubbleGain = null;
        return null;
      }
    }

    function playSoundList(list, volume = 1.2, { ignoreWave = false } = {}) {
      if (!ignoreWave && waveTimer !== null) return;
      if (!Array.isArray(list) || !list.length) return;

      const flat = list
        .flat(Infinity)
        .filter((item) => item && typeof item.play === "function");
      if (!flat.length) return;

      const audio = flat[Math.floor(Math.random() * flat.length)];

      if (currentAudio && currentAudio !== audio) {
        try {
          currentAudio.pause();
          currentAudio.currentTime = 0;
        } catch (_) {}
      }
      currentAudio = audio;

      const ctx = ensureAudioGain(volume);

      const startPlay = () => {
        try {
          audio.pause();
          audio.currentTime = 0;

          if (ctx && bubbleGain) {
            if (!connectedAudio.has(audio)) {
              const source = ctx.createMediaElementSource(audio);
              source.connect(bubbleGain);
              connectedAudio.add(audio);
            }
            audio.volume = 1;
          } else {
            audio.volume = Math.min(1, Math.max(0, volume));
          }

          const p = audio.play();
          if (p && typeof p.catch === "function") {
            p.catch((err) => {
              if (err && err.name !== "AbortError") {
                console.warn("[PetEngine] Audio play failed:", err);
              }
            });
          }
        } catch (err) {
          if (!connectedAudio.has(audio)) {
            audio.volume = Math.min(1, Math.max(0, volume));
            audio.play()?.catch(() => {});
          } else {
            console.warn("[PetEngine] Audio graph error:", err);
          }
        }
      };

      if (ctx && ctx.state === "suspended") {
        ctx.resume().then(startPlay).catch(startPlay);
      } else {
        startPlay();
      }
    }

    function updateBubblePos() {
      if (!bubbleSpeech) return;
      const rootRect = petRoot.getBoundingClientRect();
      const visualRect = petVisual.getBoundingClientRect();
      const topEdge = Math.min(rootRect.top, visualRect.top);

      const w = bubbleSpeech.offsetWidth || 220;
      const h = bubbleSpeech.offsetHeight || 44;
      const gap = 16;

      const centerX = (rootRect.left + rootRect.right) / 2;
      const left = Math.min(
        Math.max(8, centerX - w / 2),
        Math.max(8, window.innerWidth - w - 8)
      );

      let top = topEdge - h - gap;
      if (top < 8) {
        top = Math.min(
          window.innerHeight - h - 8,
          Math.max(rootRect.bottom, visualRect.bottom) + gap
        );
      }

      bubbleSpeech.style.position = "fixed";
      bubbleSpeech.style.bottom = "auto";
      bubbleSpeech.style.transform = "none";
      bubbleSpeech.style.left = `${Math.round(left)}px`;
      bubbleSpeech.style.top = `${Math.round(top)}px`;
    }

    function showBubble(text, gameQuote = false) {
      if (!bubbleSpeech || !text) return;
      if (
        gameQuote
          ? !isGameMode || !petState.isVisible
          : isGameMode || petState.isSleeping || petState.isDragging || !petState.isVisible
      ) {
        return;
      }
      if (gameQuote) {
        syncBubbleLayerForGame(true);
      }
      clearTimeout(bubbleTimeout);
      bubbleSpeech.textContent = text;
      updateBubblePos();
      bubbleSpeech.style.opacity = "1";
      requestAnimationFrame(updateBubblePos);
      bubbleTimeout = setTimeout(() => {
        bubbleSpeech.style.opacity = "0";
      }, 4500);
    }

    function resetBubble() {
      pokeCount = 0;
      clearTimeout(pokeResetTimeout);
      clearTimeout(bubbleTimeout);
      if (bubbleSpeech) bubbleSpeech.style.opacity = "0";
    }

    let lastHitboxSoundAt = 0;
    const HITBOX_SOUND_COOLDOWN_MS = 1400;

    function canPlayHitboxSound(now = Date.now()) {
      if (now - lastHitboxSoundAt < HITBOX_SOUND_COOLDOWN_MS) return false;
      lastHitboxSoundAt = now;
      return true;
    }

    function triggerDialogue(part, option = "default", force = false) {
      if (part === "gameEmotion") {
        if (!isGameMode) return;
        const gameQuotes = quotesByPart.gameEmotion || {};
        const gameBucket =
          (cfg.minigame?.id && gameQuotes[cfg.minigame.id]) ||
          gameQuotes.bucketStarGame ||
          gameQuotes;
        const list = pickQuoteBucket(gameBucket?.[option]);
        showBubble(pickRandom(list), true);
        return;
      }
      if (isGameMode) return;

      const isSpecial = force || part === "compliment" || part === "tease";
      if (!isSpecial && Math.random() >= 0.60) return;

      pokeCount += 1;
      clearTimeout(pokeResetTimeout);
      pokeResetTimeout = setTimeout(() => {
        pokeCount = 0;
      }, 8000);

      if (part === "compliment") {
        const list = pickQuoteBucket(quotesByPart.compliment?.[option]);
        showBubble(pickRandom(list));
        playSoundList(complimentSound);
        return;
      }
      if (part === "tease") {
        const list = pickQuoteBucket(quotesByPart.tease);
        showBubble(pickRandom(list));
        playSoundList(hmphSound);
        return;
      }

      if (pokeCount >= 4 && option !== "hello") {
        adjustMood(cfg.moodMeta.deltas?.pokeSpam ?? -4);
        showBubble(pickRandom(pickQuoteBucket(quotesPoke)));
        if (canPlayHitboxSound()) playSoundList(bubbleSound);
        return;
      }

      const bucket = quotesByPart[part] || quotesByPart.default;
      showBubble(pickRandom(pickQuoteBucket(bucket)));

      if (option !== "hello" && Math.random() < 0.7 && canPlayHitboxSound()) {
        playSoundList(bubbleSound);
      }
    }

    function setPose(pose) {
      const frames = cfg.petImages[pose];
      if (!frames) return;
      petState.pose = pose;
      applyScale(cfg.scales[pose] ?? 1);
      petRoot.className = `pet ${pose}`;
      petVisual.className = `pet ${pose}`;
      const first = Array.isArray(frames) ? frames[0] : frames;
      applyImageWhenReady(first, () => petState.pose === pose);
    }

    function stopStanding() {
      standingSession += 1;
      clearInterval(standingTimer);
      standingTimer = null;
    }

    function canStand() {
      return (
        !isGameMode &&
        petState.isVisible &&
        !petState.isDragging &&
        !petState.isSleeping &&
        !petState.isWakingUp &&
        !petState.isBrushTail &&
        petState.interaction === null &&
        petState.action === null &&
        petState.pose === "standing" &&
        petState.direction === "idle" &&
        fallRaf === null &&
        popupTimeout === null
      );
    }

    function startStanding() {
      stopStanding();
      if (!canStand()) return;
      const frames = cfg.petImages.standing;
      if (!frames?.length) return;
      preloadImages(frames);
      const session = standingSession;
      let idx = 0;
      applyScale(cfg.scales.standing);
      applyImageWhenReady(frames[0], () => session === standingSession && canStand());
      if (frames.length === 1) return;
      standingTimer = setInterval(() => {
        if (session !== standingSession || !canStand()) return stopStanding();
        idx = (idx + 1) % frames.length;
        applyImageWhenReady(frames[idx], () => session === standingSession && canStand());
      }, 1000);
    }

    function stopSitting() {
      clearInterval(sittingTimer);
      sittingTimer = null;
    }

    function startSitting() {
      stopSitting();
      stopStanding();
      const frames = cfg.sittingFrames;
      if (isGameMode || petState.pose !== "sitting" || !frames?.length) return;
      preloadImages(frames);
      let idx = 0;
      applyScale(cfg.scales.sitting ?? cfg.scales.standing);
      applyImageWhenReady(frames[0], () => !isGameMode && petState.pose === "sitting");
      if (frames.length === 1) return;
      sittingTimer = setInterval(() => {
        if (isGameMode || petState.pose !== "sitting" || petState.interaction !== null) {
          return stopSitting();
        }
        idx = (idx + 1) % frames.length;
        applyImageWhenReady(frames[idx], () => !isGameMode && petState.pose === "sitting");
      }, 1000);
    }

    function stopWalking() {
      if (walkRaf !== null) cancelAnimationFrame(walkRaf);
      walkRaf = null;
      clearTimeout(walkDecisionTimeout);
      walkDecisionTimeout = null;
      petState.direction = "idle";
    }

    function canWalk() {
      return (
        !isGameMode &&
        petState.isVisible &&
        !petState.isDragging &&
        !petState.isSleeping &&
        !petState.isWakingUp &&
        !petState.isBrushTail &&
        petState.interaction === null &&
        petState.action === null &&
        petState.pose !== "sitting" &&
        petState.pose !== "sittingFall" &&
        fallRaf === null
      );
    }

    function scheduleWalkStep() {
      clearTimeout(walkDecisionTimeout);
      walkDecisionTimeout = setTimeout(() => {
        if (!canWalk()) return;
        if (Math.random() < 0.5) {
          stopWalking();
          setPose("standing");
          startStanding();
          walkDecisionTimeout = setTimeout(() => canWalk() && startWalking(), 10000);
        } else {
          petState.direction = Math.random() < 0.5 ? "left" : "right";
          setPose(petState.direction);
          startWalking();
        }
      }, 8000);
    }

    function startWalking() {
      stopStanding();
      stopWalking();
      if (!canWalk()) return;
      if (petState.direction !== "left" && petState.direction !== "right") {
        petState.direction = Math.random() < 0.5 ? "left" : "right";
      }
      setPose(petState.direction);
      const rect = petRoot.getBoundingClientRect();
      petRoot.style.transform = "none";
      petRoot.style.top = "auto";
      petRoot.style.bottom = "var(--tiniko-ground-offset, 0px)";
      petRoot.style.left = `${rect.left}px`;
      scheduleWalkStep();

      const step = () => {
        if (!canWalk() || (petState.direction !== "left" && petState.direction !== "right")) {
          walkRaf = null;
          return;
        }
        const cur = petRoot.getBoundingClientRect();
        const maxLeft = Math.max(0, window.innerWidth - cur.width);
        let next = cur.left + (petState.direction === "right" ? 0.6 : -0.6);
        if (next <= 0) {
          next = 0;
          petState.direction = "right";
          setPose("right");
        } else if (next >= maxLeft) {
          next = maxLeft;
          petState.direction = "left";
          setPose("left");
        }
        petRoot.style.left = `${next}px`;
        walkRaf = requestAnimationFrame(step);
      };
      walkRaf = requestAnimationFrame(step);
    }

    function stopFalling() {
      if (fallRaf !== null) cancelAnimationFrame(fallRaf);
      fallRaf = null;
      velocityY = 0;
      hitboxes.style.pointerEvents = "auto";
    }

    function startSittingFall(onDone) {
      clearTimeout(sittingFallTimeout);
      clearTimeout(standAfterFallTimeout);
      setPose("sittingFall");
      snapToGround();
      sittingFallTimeout = setTimeout(() => {
        if (petState.isDragging || !petState.isVisible) return;
        setPose("standing");
        snapToGround();
        standAfterFallTimeout = setTimeout(() => {
          if (petState.isDragging || !petState.isVisible) return;
          onDone?.();
        }, 1000);
      }, 1500);
    }

    function startFalling() {
      if (isGameMode) return;
      cancelAllAnimations(false);
      setPose("falling");
      hitboxes.style.pointerEvents = "none";
      const step = () => {
        if (petState.isDragging || !petState.isVisible) {
          fallRaf = null;
          return;
        }
        const rect = petRoot.getBoundingClientRect();
        const maxTop = getBottomAlignedTop(window.innerHeight);
        velocityY += 0.35;
        const nextTop = Math.min(maxTop, rect.top + velocityY);
        petRoot.style.top = `${nextTop}px`;
        if (nextTop >= maxTop) {
          stopFalling();
          snapToGround();
          startSittingFall(() => {
            startWalking();
            resetIdle();
          });
          return;
        }
        fallRaf = requestAnimationFrame(step);
      };
      fallRaf = requestAnimationFrame(step);
    }

    function stopTailBrush() {
      tailBrushSession += 1;
      clearSequence();
      clearTimeout(tailBrushTimeout);
      clearTimeout(tailBrushMaxTimeout);
      clearTimeout(sitDownTimeout);
      clearTimeout(sitUpTimeout);
      petState.isBrushTail = false;
      if (
        petState.action === "tailBrush" ||
        petState.action === "sitDown" ||
        petState.action === "sitUp"
      ) {
        petState.action = null;
      }
    }

    function startTailBrush() {
      if (!cfg.supportsTailBrush || !cfg.brushTailFrames?.length || isGameMode) return;
      cancelAllAnimations(false);
      const session = ++tailBrushSession;

      petState.isBrushTail = true;
      petState.pose = "sittingFall";
      petRoot.className = "pet tailBrush";
      petVisual.className = "pet tailBrush";
      snapToGround();

      const beginBrush = () => {
        if (session !== tailBrushSession || !petState.isBrushTail || isGameMode) return;
        petState.action = "tailBrush";
        preloadImages(cfg.brushTailFrames);

        let idx = 0;
        let retry = 0;
        const tick = () => {
          if (session !== tailBrushSession || !petState.isBrushTail || isGameMode) return;
          const url = cfg.brushTailFrames[idx % cfg.brushTailFrames.length];
          applyScale(cfg.scales.sittingFall);
          transitionFrame({
            targetUrl: url,
            shouldApply: () => session === tailBrushSession && petState.isBrushTail && !isGameMode,
            retryCount: retry,
            onProceed: (ok, nextRetry) => {
              if (ok) {
                idx += 1;
                retry = 0;
              } else {
                retry = nextRetry;
              }
              tailBrushTimeout = setTimeout(tick, FRAME_MS.tailBrush);
            },
          });
        };
        tick();

        tailBrushMaxTimeout = setTimeout(() => {
          if (session !== tailBrushSession) return;
          stopTailBrush();
          setPose("standing");
          snapToGround();
          startWalking();
        }, 30000);
        saveState();
      };

      if (cfg.sitDownFrames?.length) {
        petState.action = "sitDown";
        playFramesSequence(cfg.sitDownFrames, {
          scale: getSitScale(),
          frameMs: FRAME_MS.sitDown,
          isValid: () => session === tailBrushSession && petState.isBrushTail && !isGameMode,
          onComplete: beginBrush,
        });
      } else {
        beginBrush();
      }
    }

    function playPopup(actionKey, option) {
      const frames = cfg.resolvePopupFrames(actionKey, petState.moodScore, { option });
      if (!frames?.length || isGameMode) return;
      cancelAllAnimations(false);
      petState.action = "happy";
      petState.direction = "idle";
      setPose("standing");
      preloadImages(frames);

      if (
        actionKey === "complimentTail" ||
        actionKey === "complimentBeauty" ||
        actionKey === "complimentKimono" ||
        actionKey === "soothe"
      ) {
        triggerDialogue("compliment", option || actionKey, true);
      } else if (actionKey === "tease") {
        triggerDialogue("tease", option || actionKey, true);
      }

      let idx = 0;
      let retry = 0;
      const step = () => {
        if (petState.action !== "happy" || isGameMode) return;
        if (idx >= frames.length) {
          petState.action = null;
          setPose("standing");
          startWalking();
          return;
        }
        const delay = idx === frames.length - 1 ? 3000 : 400;
        transitionFrame({
          targetUrl: frames[idx],
          shouldApply: () => petState.action === "happy" && !isGameMode,
          retryCount: retry,
          onProceed: (ok, nextRetry) => {
            popupTimeout = setTimeout(() => {
              if (ok) {
                idx += 1;
                retry = 0;
              } else {
                retry = nextRetry;
              }
              step();
            }, delay);
          },
        });
      };
      step();
    }

    function interact(zone) {
      const frames = cfg.interactionImages[zone];
      if (!frames?.length || isGameMode) return;
      cancelAllAnimations(false);
      petState.action = "interaction";
      petState.interaction = zone;
      petState.direction = "idle";
      petState.pose = "standing";
      preloadImages(frames);
      petRoot.className = "pet standing interacting";
      petVisual.className = "pet standing interacting";
      applyScale(getInteractionScale());

      let idx = 0;
      let retry = 0;
      applyImageWhenReady(frames[0], () => petState.interaction === zone);

      if (frames.length > 1) {
        interactionFrameTimer = setInterval(() => {
          const next = idx + 1;
          if (next >= frames.length) {
            clearInterval(interactionFrameTimer);
            interactionFrameTimer = null;
            return;
          }
          transitionFrame({
            targetUrl: frames[next],
            shouldApply: () => petState.interaction === zone,
            retryCount: retry,
            maxRetries: 2,
            onProceed: (ok, nextRetry) => {
              if (ok) {
                idx = next;
                retry = 0;
              } else {
                retry = nextRetry;
              }
            },
          });
        }, 300);
      }

      interactionTimeout = setTimeout(() => {
        clearInterval(interactionFrameTimer);
        interactionFrameTimer = null;
        petState.interaction = null;
        petState.action = null;
        petRoot.classList.remove("interacting");
        petVisual.classList.remove("interacting");
        setPose("standing");
        startWalking();
        resetIdle();
      }, 4000);
    }

    function startWave() {
      const frames = cfg.handWaveFrames;
      if (!frames?.length || isGameMode) return;
      cancelAllAnimations(false);
      petState.action = "hello";
      petState.direction = "idle";
      setPose("standing");
      preloadImages(frames);
      playSoundList([helloAudio], 1.2, { ignoreWave: true });
      let idx = 0;
      applyImageWhenReady(frames[0], () => petState.action === "hello");
      waveTimer = setInterval(() => {
        idx = (idx + 1) % frames.length;
        applyImageWhenReady(frames[idx], () => petState.action === "hello");
      }, 600);
      waveEndTimeout = setTimeout(() => {
        clearInterval(waveTimer);
        waveTimer = null;
        petState.action = null;
        setPose("standing");
        startWalking();
      }, 4500);
    }

    function startSleeping() {
      if (isGameMode || petState.isSleeping || !petState.isVisible) return;
      cancelAllAnimations(false);
      const session = ++sleepSession;
      const sitFrames = cfg.sitDownFrames;
      const sleepFrames = cfg.sleepFrames;

      const beginSleep = () => {
        if (session !== sleepSession || isGameMode || !petState.isVisible) return;
        petState.isSleeping = true;
        petState.action = "sleeping";
        petState.pose = "sleeping";
        petRoot.className = "pet sleeping";
        petVisual.className = "pet sleeping";
        snapToGround();

        preloadImages(sleepFrames);
        let idx = 0;
        let retry = 0;

        const step = () => {
          if (session !== sleepSession || !petState.isSleeping || !sleepFrames?.length) return;
          applyScale(cfg.scales.sleep);
          transitionFrame({
            targetUrl: sleepFrames[Math.min(idx, sleepFrames.length - 1)],
            shouldApply: () => session === sleepSession && petState.isSleeping,
            retryCount: retry,
            onProceed: (ok, nextRetry) => {
              if (!ok) {
                retry = nextRetry;
                sleepFrameTimeout = setTimeout(step, FRAME_MS.sleep);
                return;
              }
              retry = 0;
              if (idx < sleepFrames.length - 1) {
                idx += 1;
                sleepFrameTimeout = setTimeout(step, FRAME_MS.sleep);
              }
            },
          });
        };

        step();
        sleepMaxTimeout = setTimeout(() => {
          if (session === sleepSession) wakeFromSleep();
        }, 190000);
        saveState();
      };

      if (petState.pose !== "sitting" && sitFrames?.length) {
        petState.action = "sitDown";
        petRoot.className = "pet sitDown";
        petVisual.className = "pet sitDown";
        snapToGround();
        playFramesSequence(sitFrames, {
          scale: getSitScale(),
          frameMs: FRAME_MS.sitDown,
          isValid: () => session === sleepSession && !isGameMode && petState.isVisible,
          onComplete: beginSleep,
        });
      } else {
        beginSleep();
      }
    }

    function wakeFromSleep(onDone) {
      if (!petState.isSleeping || petState.isWakingUp) {
        onDone?.();
        return;
      }
      sleepSession += 1;
      clearSequence();
      clearTimeout(sleepFrameTimeout);
      clearTimeout(sleepMaxTimeout);
      petState.isSleeping = false;
      petState.isWakingUp = true;
      petState.action = "wakingUp";
      petRoot.className = "pet wakingUp";
      petVisual.className = "pet wakingUp";
      const frames = cfg.wakingUpFrames || [];
      let idx = 0;
      const step = () => {
        if (!frames.length || idx >= frames.length) {
          wakeTransitionTimeout = setTimeout(() => {
            petState.isWakingUp = false;
            petState.action = null;
            setPose("standing");
            const nextFn = pendingAction;
            pendingAction = null;
            if (typeof nextFn === "function") nextFn();
            else if (typeof onDone === "function") onDone();
            else {
              startWalking();
              resetIdle();
            }
          }, 700);
          return;
        }
        applyScale(cfg.scales.sleep);
        applyImageWhenReady(frames[idx], () => petState.isWakingUp);
        idx += 1;
        wakeTimeout = setTimeout(step, 200);
      };
      step();
    }

    function resetIdle() {
      clearTimeout(idleTimeout);
      if (isGameMode || petState.isSleeping || petState.isDragging || !petState.isVisible) return;
      idleTimeout = setTimeout(() => {
        if (cfg.supportsTailBrush && Math.random() >= 0.5) startTailBrush();
        else startSleeping();
      }, 3 * 60 * 1000);
    }

    function cancelAllAnimations(clearBubble = true) {
      if (clearBubble) resetBubble();
      sleepSession += 1;
      tailBrushSession += 1;
      clearSequence();
      clearTimeout(idleTimeout);
      stopStanding();
      stopSitting();
      stopWalking();
      stopFalling();
      clearTimeout(sittingFallTimeout);
      clearTimeout(standAfterFallTimeout);
      clearTimeout(sitDownTimeout);
      stopTailBrush();
      clearTimeout(sleepFrameTimeout);
      clearTimeout(sleepMaxTimeout);
      clearTimeout(wakeTimeout);
      clearTimeout(wakeTransitionTimeout);
      clearTimeout(popupTimeout);
      clearTimeout(interactionTimeout);
      clearInterval(interactionFrameTimer);
      clearInterval(waveTimer);
      clearTimeout(waveEndTimeout);
      petState.action = null;
      petState.interaction = null;
      petState.direction = "idle";
      petRoot.classList.remove("interacting");
      petVisual.classList.remove("interacting");
      clearVisualEffects();
    }

    function executeAction(actionName, payload = {}) {
      if (isGameMode || petState.isDragging || !petState.isVisible) return;
      const run = () => {
        resetIdle();
        switch (actionName) {
          case "click":
            adjustMood(cfg.moodMeta.deltas?.hitbox ?? 1);
            triggerDialogue(payload.action, "click", false);
            interact(payload.action);
            saveState();
            break;
          case "toggleSit":
            cancelAllAnimations(false);
            if (petState.pose === "sitting") {
              setPose("standing");
              startStanding();
            } else {
              petState.pose = "sitting";
              startSitting();
            }
            resetIdle();
            saveState();
            break;
          case "hello":
            adjustMood(cfg.moodMeta.deltas?.hello ?? 2);
            triggerDialogue("default", "hello", true);
            startWave();
            resetIdle();
            saveState();
            break;
          case "popupAction": {
            const key = payload.actionKey || payload.option;
            adjustMood(cfg.moodMeta.deltas?.[key] ?? 5);
            playPopup(key, payload.option || key);
            resetIdle();
            saveState();
            break;
          }
        }
      };

      if (petState.isWakingUp) {
        pendingAction = run;
        return;
      }
      if (petState.isSleeping) {
        pendingAction = run;
        wakeFromSleep();
        return;
      }
      if (petState.isBrushTail) {
        pendingAction = run;
        stopTailBrush();
      }
      run();
    }

    function stopEmotion() {
      clearInterval(emotionTimer);
      clearTimeout(emotionTimer);
      clearTimeout(emotionTimeout);
      emotionTimer = null;
      emotionTimeout = null;
      isPlayingEmotion = false;
    }

    function hasGameModeSupport() {
      return Boolean(cfg.hasStarGame || cfg.minigame?.id);
    }

    function enterGameMode() {
      if (!hasGameModeSupport() || isGameMode || !petState.isVisible) return;
      preloadGameAssets();
      const rect = petRoot.getBoundingClientRect();
      savedGameRect = {
        left: rect.left,
        top: rect.top,
        wasSitting: petState.pose === "sitting",
      };
      isGameMode = true;
      isGameFinished = false;
      cancelAllAnimations(true);
      setPose("standing");
      Object.assign(petRoot.style, {
        position: "fixed",
        left: "75%",
        right: "auto",
        top: "auto",
        bottom: "1px",
        width: "80px",
        height: "80px",
        margin: "0",
        transform: "translateX(-50%)",
      });
      syncBubbleLayerForGame(true);
      hitboxes.style.pointerEvents = "none";
    }

    function exitGameMode() {
      if (!isGameMode) return;
      stopEmotion();
      resetBubble();
      syncBubbleLayerForGame(false);
      isGameMode = false;
      isGameFinished = false;
      if (savedGameRect) {
        Object.assign(petRoot.style, {
          transform: "none",
          bottom: "auto",
          left: `${savedGameRect.left}px`,
          top: `${savedGameRect.top}px`,
          width: "100px",
          height: "100px",
        });
      }
      hitboxes.style.pointerEvents = "auto";
      setPose("standing");
      if (savedGameRect?.wasSitting) {
        petState.pose = "sitting";
        startSitting();
      } else {
        startStanding();
      }
      savedGameRect = null;
      resetIdle();
    }

    const LOOP_EMOTION_KEYS = new Set(["win"]);
    const PING_PONG_4S_KEYS = new Set(["catchStar", "missStar"]);
    const ONCE_TWO_FRAME_KEYS = new Set([
      "underPart",
      "inPart",
      "overPart",
    ]);
    const ZONE_EMOTION_KEYS = new Set(["underPart", "inPart", "overPart"]);

    const gameControllerKey =
      cfg.minigame?.controllerKey || cfg.starGame?.controllerKey;
    const canRunGameController = Boolean(cfg.hasStarGame || cfg.minigame?.id);

    let lastZoneEmotionAt = 0;
    const ZONE_EMOTION_COOLDOWN_MS = 1600;

    function playGameEmotion(emotionKey, durationMs = 2400, type = "zone", onStart) {
      if (!canRunGameController || !isGameMode) return;

      const rawFrames = cfg.gameEmotion?.[emotionKey];
      if (!Array.isArray(rawFrames) || !rawFrames.length) return;

      const isLoop = LOOP_EMOTION_KEYS.has(emotionKey) || type === "win";
      const isPingPong4s = PING_PONG_4S_KEYS.has(emotionKey);
      const isLoss = emotionKey === "loss" || type === "loss";
      const isTwoStepStop = ONCE_TWO_FRAME_KEYS.has(emotionKey);

      const frames =
        isTwoStepStop || isPingPong4s ? rawFrames.slice(0, 2) : rawFrames;

      if (isPlayingEmotion && !isLoop && !isLoss && type === "zone") return;

      stopEmotion();
      isPlayingEmotion = true;
      preloadImages(frames);
      applyImageWhenReady(frames[0], () => isGameMode);
      onStart?.();

      if (isLoss) return;

      if (isLoop) {
        if (frames.length <= 1) return;
        const intervalMs = 380;
        let idx = 0;
        emotionTimer = setInterval(() => {
          if (!isGameMode) return;
          idx = (idx + 1) % frames.length;
          applyImageWhenReady(frames[idx], () => isGameMode);
        }, intervalMs);
        return;
      }

      if (isPingPong4s) {
        const totalMs = Math.max(1000, durationMs || 4000);
        const stepMs = emotionKey === "catchStar" ? 450 : 500;
        if (frames.length >= 2) {
          let idx = 0;
          emotionTimer = setInterval(() => {
            if (!isGameMode) return;
            idx = idx === 0 ? 1 : 0;
            applyImageWhenReady(frames[idx], () => isGameMode);
          }, stepMs);
        }
        emotionTimeout = setTimeout(() => {
          stopEmotion();
          if (isGameMode) setPose("standing");
        }, totalMs);
        return;
      }

      if (isTwoStepStop) {
        const stepMs = Math.max(220, Math.min(600, Math.round(durationMs / 2)));

        if (frames.length >= 2) {
          emotionTimeout = setTimeout(() => {
            if (!isGameMode) return;
            applyImageWhenReady(frames[1], () => isGameMode);
            emotionTimer = setTimeout(() => {
              stopEmotion();
              if (isGameMode) setPose("standing");
            }, stepMs);
          }, stepMs);
        } else {
          emotionTimeout = setTimeout(() => {
            stopEmotion();
            if (isGameMode) setPose("standing");
          }, durationMs);
        }
        return;
      }

      if (frames.length > 1 && durationMs > 0) {
        let idx = 0;
        emotionTimer = setInterval(() => {
          if (!isGameMode) return;
          idx = (idx + 1) % frames.length;
          applyImageWhenReady(frames[idx], () => isGameMode);
        }, 400);
        emotionTimeout = setTimeout(() => {
          stopEmotion();
          if (isGameMode) setPose("standing");
        }, durationMs);
      }
    }

    if (canRunGameController && gameControllerKey) {
      global[gameControllerKey] = {
        gameStart() {
          if (isGameMode) {
            isGameFinished = false;
            lastZoneEmotionAt = 0;
            stopEmotion();
            setPose("standing");
          } else {
            enterGameMode();
          }
        },
        catchStar() {
          if (!isGameMode || isGameFinished || isPlayingEmotion || Math.random() >= 0.65) {
            return;
          }
          adjustMood(cfg.moodMeta.deltas?.catchStar ?? 2);
          playGameEmotion("catchStar", 3500, "catchStar", () =>
            triggerDialogue("gameEmotion", "catchStar", true)
          );
        },
        missStar() {
          if (!isGameMode || isGameFinished || isPlayingEmotion || Math.random() >= 0.65) {
            return;
          }
          adjustMood(cfg.moodMeta.deltas?.missStar ?? -2);
          playGameEmotion("missStar", 3500, "missStar", () =>
            triggerDialogue("gameEmotion", "missStar", true)
          );
        },
        zoneState(zoneKey) {
          if (!isGameMode || isGameFinished) return;
          if (!ZONE_EMOTION_KEYS.has(zoneKey)) return;

          const now = Date.now();
          if (now - lastZoneEmotionAt < ZONE_EMOTION_COOLDOWN_MS) return;
          lastZoneEmotionAt = now;

          const delta = cfg.moodMeta.deltas?.[zoneKey];
          if (typeof delta === "number") adjustMood(delta);

          playGameEmotion(zoneKey, 1600, "zone", () =>
            triggerDialogue("gameEmotion", zoneKey, true)
          );
        },
        gameWin() {
          if (!isGameMode || isGameFinished) return;
          isGameFinished = true;
          adjustMood(cfg.moodMeta.deltas?.gameWin ?? 12);
          stopEmotion();
          playGameEmotion("win", 0, "win", () =>
            triggerDialogue("gameEmotion", "win", true)
          );
        },
        gameLose() {
          if (!isGameMode || isGameFinished) return;
          isGameFinished = true;
          adjustMood(cfg.moodMeta.deltas?.gameLose ?? -8);
          stopEmotion();
          playGameEmotion("loss", 0, "loss", () =>
            triggerDialogue("gameEmotion", "loss", true)
          );
        },
        gameEnd: exitGameMode,
      };
    }

    petVisual.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      if (isGameMode || !petState.isVisible || isPointerDown) return;
      const rect = petRoot.getBoundingClientRect();
      isPointerDown = true;
      startX = e.clientX;
      startY = e.clientY;
      offsetX = e.clientX - rect.left;
      offsetY = e.clientY - rect.top;
      e.preventDefault();
    });

    const onPointerMove = (e) => {
      if (isGameMode || !isPointerDown) return;
      if (!petState.isDragging && (Math.abs(e.clientX - startX) > 5 || Math.abs(e.clientY - startY) > 5)) {
        cancelAllAnimations(true);
        petState.isSleeping = false;
        petState.isWakingUp = false;
        petState.isDragging = true;
        wasDragged = true;
        setPose("dragging");
        const rect = petRoot.getBoundingClientRect();
        petRoot.style.transform = "none";
        petRoot.style.bottom = "auto";
        petRoot.style.left = `${rect.left}px`;
        petRoot.style.top = `${rect.top}px`;
      }
      if (!petState.isDragging) return;
      const rect = petRoot.getBoundingClientRect();
      const maxLeft = Math.max(0, window.innerWidth - rect.width);
      const maxTop = getBottomAlignedTop(window.innerHeight);
      petRoot.style.left = `${Math.min(Math.max(0, e.clientX - offsetX), maxLeft)}px`;
      petRoot.style.top = `${Math.min(Math.max(0, e.clientY - offsetY), maxTop)}px`;
    };

    const onPointerUp = () => {
      if (isGameMode || !isPointerDown) return;
      isPointerDown = false;
      if (petState.isDragging) {
        petState.isDragging = false;
        saveState();
        clearTimeout(dragResetTimeout);
        dragResetTimeout = setTimeout(() => {
          wasDragged = false;
        }, 300);
        setTimeout(() => petState.isVisible && startFalling(), 0);
      } else {
        resetIdle();
      }
    };

    global.addEventListener("pointermove", onPointerMove);
    global.addEventListener("pointerup", onPointerUp);
    global.addEventListener("pointercancel", onPointerUp);

    hitboxes.addEventListener(
      "click",
      (e) => {
        if (!isGameMode && (wasDragged || petState.isDragging)) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      },
      true
    );

    hitboxes.addEventListener("click", (e) => {
      if (isGameMode || petState.isDragging) return;
      const action = e.target.dataset.action;
      if (action) executeAction("click", { action });
    });

    function saveState() {
      if (isGameMode || isDestroyed || typeof chrome === "undefined" || !chrome.storage?.local) return;
      const rect = petRoot.getBoundingClientRect();
      chrome.storage.local.set({
        [cfg.storageKey]: {
          left: Math.round(rect.left),
          isSitting: petState.pose === "sitting",
          isVisible: Boolean(petState.isVisible),
          moodScore: petState.moodScore,
        },
      });
    }

    function applyLeftClamp(leftVal) {
      const rect = petRoot.getBoundingClientRect();
      const maxLeft = Math.max(0, window.innerWidth - (rect.width || 100));
      const clamped = Math.min(Math.max(0, leftVal), maxLeft);
      petRoot.style.right = "auto";
      petRoot.style.transform = "none";
      petRoot.style.left = `${clamped}px`;
      return clamped;
    }

    function applySavedState(onDone) {
      if (typeof chrome === "undefined" || !chrome.storage?.local) {
        if (isDestroyed) return;
        petState.isVisible = true;
        petRoot.style.display = "";
        petRoot.style.opacity = "1";
        if (overrideLeft !== null) {
          applyLeftClamp(overrideLeft);
        }
        preloadCoreAssets();
        setPose("standing");
        startStanding();
        snapToGround();
        requestAnimationFrame(snapToGround);
        onDone?.(false);
        return;
      }

      chrome.storage.local.get([cfg.storageKey], (res) => {
        if (isDestroyed) return;
        const saved = res?.[cfg.storageKey];

        if (!saved) {
          petState.isVisible = true;
          petRoot.style.display = "";
          petRoot.style.opacity = "1";
          if (overrideLeft !== null) {
            applyLeftClamp(overrideLeft);
            saveState();
          }
          preloadCoreAssets();
          setPose("standing");
          startStanding();
          snapToGround();
          requestAnimationFrame(snapToGround);
          onDone?.(false);
          return;
        }

        if (typeof saved.moodScore === "number") petState.moodScore = saved.moodScore;

        if (overrideLeft !== null) {
          applyLeftClamp(overrideLeft);
        } else if (typeof saved.left === "number") {
          applyLeftClamp(saved.left);
        }

        if (saved.isVisible === false) {
          petState.isVisible = false;
          petRoot.style.display = "none";
          petRoot.style.opacity = "0";
          cancelAllAnimations(true);
          onDone?.(true);
          return;
        }

        petRoot.style.display = "";
        petRoot.style.opacity = "1";
        petState.isVisible = true;
        preloadCoreAssets();

        if (saved.isSitting) {
          petState.pose = "sitting";
          startSitting();
        } else {
          setPose("standing");
          startStanding();
        }
        if (overrideLeft !== null) {
          saveState();
        }
        snapToGround();
        requestAnimationFrame(snapToGround);
        resetIdle();
        onDone?.(true);
      });
    }

    function handleMessage(msg) {
      if (!msg?.type || isGameMode) return;
      if (msg.character && msg.character !== cfg.id) return;

      const ensureVisible = () => {
        if (!petState.isVisible) {
          petState.isVisible = true;
          petRoot.style.display = "";
          petRoot.style.opacity = "1";
        }
        preloadCoreAssets();
      };

      switch (msg.type) {
        case "PET_TOGGLE_VISIBLE":
          petState.isVisible = petRoot.style.display === "none";
          if (!petState.isVisible) {
            petRoot.style.display = "none";
            petRoot.style.opacity = "0";
            cancelAllAnimations(true);
          } else {
            petRoot.style.display = "";
            petRoot.style.opacity = "1";
            preloadCoreAssets();
            setPose("standing");
            startStanding();
            snapToGround();
            resetIdle();
          }
          saveState();
          break;
        case "PET_SUMMON": {
          ensureVisible();
          cancelAllAnimations(true);
          const rect = petRoot.getBoundingClientRect();
          petRoot.style.transform = "none";
          petRoot.style.bottom = "auto";
          petRoot.style.left = `${Math.max(0, (window.innerWidth - rect.width) / 2)}px`;
          petRoot.style.top = `${Math.max(0, Math.min(80, window.innerHeight - rect.height))}px`;
          startFalling();
          saveState();
          break;
        }
        case "PET_TOGGLE_SIT":
          ensureVisible();
          executeAction("toggleSit");
          break;
        case "PET_SLEEP_NOW":
          ensureVisible();
          startSleeping();
          break;
        case "PET_BRUSH_TAIL":
          if (!cfg.supportsTailBrush) return;
          ensureVisible();
          startTailBrush();
          break;
        case "PET_HELLO":
          ensureVisible();
          executeAction("hello");
          break;
        case "PET_POPUP_ACTION":
          ensureVisible();
          executeAction("popupAction", {
            actionKey: msg.actionKey,
            option: msg.option || msg.actionKey,
          });
          break;
        case "PET_OPEN_STAR_GAME":
          if (!cfg.hasStarGame || cfg.minigame?.id !== "bucketStar") return;
          preloadGameAssets();
          global.PET_MINIGAME_HOST?.open(cfg, {
            assetUrlLocal,
            preloadImages,
            ensureVisible,
            adjustMood,
            showBubble,
          });
          break;
        case "PET_OPEN_MINIGAME":
          preloadGameAssets();
          global.PET_MINIGAME_HOST?.open(cfg, {
            assetUrlLocal,
            preloadImages,
            ensureVisible,
            adjustMood,
            showBubble,
          });
          break;
      }
    }

    if (typeof chrome !== "undefined" && chrome.runtime?.onMessage) {
      chrome.runtime.onMessage.addListener(handleMessage);
    }

    if (overrideLeft !== null) {
      applyLeftClamp(overrideLeft);
    }

    applySavedState((restored) => {
      if (!restored) resetIdle();
    });

    return {
      id: cfg.id,
      config: cfg,
      state: petState,
      executeAction,
      adjustMood,
      showBubble,
      replaceCharacter(nextRawConfig, nextOptions = {}) {
        const prevRect = petRoot.getBoundingClientRect();
        const prevDomId = petRoot.id;
        const nextDomId = nextRawConfig?.domId || nextRawConfig?.id || cfg.domId;
        const sameDom = Boolean(nextDomId && prevDomId === nextDomId);
        const handoffLeft =
          prevRect && Number.isFinite(prevRect.left) ? prevRect.left : null;

        global.PET_MINIGAME_HOST?.close?.();
        this.destroy(!sameDom);

        const nextEngine = createPetEngine(nextRawConfig, {
          dialogues: nextOptions.dialogues ?? dialogues,
          sounds: nextOptions.sounds ?? audioPack,
          overrideLeft: handoffLeft,
        });

        const targetId = nextEngine?.config?.domId || nextDomId;
        const nextRoot = targetId ? document.getElementById(targetId) : null;
        if (nextRoot && handoffLeft !== null) {
          const maxLeft = Math.max(0, window.innerWidth - (nextRoot.offsetWidth || 100));
          nextRoot.style.right = "auto";
          nextRoot.style.transform = "none";
          nextRoot.style.left = `${Math.min(Math.max(0, handoffLeft), maxLeft)}px`;
        }

        return nextEngine;
      },
      destroy(removeDom = true) {
        isDestroyed = true;
        stopEmotion();
        isGameMode = false;
        isGameFinished = false;
        savedGameRect = null;
        isPointerDown = false;
        wasDragged = false;
        pendingAction = null;
        clearTimeout(dragResetTimeout);
        dragResetTimeout = null;
        cancelAllAnimations(true);
        syncBubbleLayerForGame(false);
        if (currentAudio) {
          try {
            currentAudio.pause();
            currentAudio.currentTime = 0;
          } catch (_) {}
          currentAudio = null;
        }
        if (bubbleAudioCtx && typeof bubbleAudioCtx.close === "function") {
          bubbleAudioCtx.close().catch(() => {});
          bubbleAudioCtx = null;
          bubbleGain = null;
        }
        global.removeEventListener("pointermove", onPointerMove);
        global.removeEventListener("pointerup", onPointerUp);
        global.removeEventListener("pointercancel", onPointerUp);
        if (typeof chrome !== "undefined" && chrome.runtime?.onMessage?.removeListener) {
          chrome.runtime.onMessage.removeListener(handleMessage);
        }
        if (canRunGameController && gameControllerKey && global[gameControllerKey]) {
          delete global[gameControllerKey];
        }
        if (removeDom) {
          if (bubbleSpeech?.isConnected) bubbleSpeech.remove();
          if (petRoot.isConnected) petRoot.remove();
        }
      },
    };
  }

  global.createPetEngine = createPetEngine;
})(typeof window !== "undefined" ? window : globalThis);
