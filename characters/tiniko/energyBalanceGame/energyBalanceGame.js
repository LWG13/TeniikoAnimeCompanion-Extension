(function attachCreateEnergyBalanceGame(global) {
  "use strict";

  const SPIRIT_STYLE_ID = "tiniko-energy-spirit-style";
  const SPIRIT_CSS = `
    .eb-spirit-layer {
      position: fixed;
      inset: 0;
      overflow: hidden;
      pointer-events: none;
      z-index: 2147483644;
    }
    .eb-spirit {
      position: absolute;
      bottom: -52px;
      width: 44px;
      height: 44px;
      object-fit: contain;
      animation: ebSpiritRise 1.6s ease-out forwards;
      will-change: transform, opacity;
      filter: drop-shadow(0 0 8px rgba(192, 132, 252, 0.65));
    }
    @keyframes ebSpiritRise {
      0% {
        opacity: 0;
        transform: translate3d(0, 0, 0) scale(var(--s, 0.8));
      }
      18% {
        opacity: 0.95;
      }
      100% {
        opacity: 0;
        transform: translate3d(var(--dx, 0px), -78vh, 0) scale(calc(var(--s, 0.8) * 1.15));
      }
    }
  `;

  const GAME_SHADOW_CSS = `
    .eb-wrap {
      position: relative;
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding: 14px;
      border-radius: 14px;
      background:
        radial-gradient(circle at 20% 15%, rgba(168, 85, 247, 0.22), transparent 55%),
        radial-gradient(circle at 85% 85%, rgba(253, 230, 138, 0.12), transparent 50%),
        rgba(24, 18, 48, 0.9);
      border: 1px solid rgba(196, 181, 253, 0.28);
      color: #f5f3ff;
      user-select: none;
      touch-action: none;
    }
    .eb-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .eb-title {
      margin: 0;
      font-size: 15px;
      font-weight: 700;
      color: #f5f3ff;
    }
    .eb-close {
      width: 30px;
      height: 30px;
      border-radius: 8px;
      border: 1px solid rgba(255, 255, 255, 0.18);
      background: rgba(255, 255, 255, 0.08);
      color: #fff;
      font-size: 18px;
      line-height: 1;
      cursor: pointer;
    }
    .eb-body {
      position: relative;
      display: grid;
      grid-template-columns: 104px 1fr;
      gap: 18px;
      align-items: center;
    }
    .eb-track {
      position: relative;
      width: 72px;
      height: 300px;
      margin: 0 auto;
      border-radius: 999px;
      background: linear-gradient(180deg, rgba(15, 23, 42, 0.85), rgba(49, 25, 89, 0.75));
      border: 1.5px solid rgba(216, 180, 254, 0.42);
      box-shadow: inset 0 0 18px rgba(0, 0, 0, 0.45);
    }
    .eb-target {
      position: absolute;
      left: 3px;
      right: 3px;
      min-height: 18px;
      border-radius: 12px;
      background: rgba(167, 139, 250, 0.28);
      border: 1px solid rgba(233, 213, 255, 0.92);
      box-shadow: 0 0 16px rgba(192, 132, 252, 0.45);
    }
    .eb-target.is-locked {
      background: rgba(110, 231, 183, 0.24);
      border-color: rgba(167, 243, 208, 0.95);
      box-shadow: 0 0 18px rgba(52, 211, 153, 0.5);
    }
    .eb-marker {
      position: absolute;
      left: 50%;
      width: 58px;
      height: 58px;
      object-fit: contain;
      transform: translate(-50%, 50%) rotate(var(--tilt, 0deg));
      pointer-events: none;
      will-change: bottom, transform;
      filter: drop-shadow(0 6px 12px rgba(9, 7, 20, 0.65));
    }
    .eb-side {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .eb-hud {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      font-size: 13px;
      font-weight: 700;
    }
    .eb-target-badge {
      padding: 6px 10px;
      border-radius: 10px;
      background: rgba(167, 139, 250, 0.16);
      border: 1px solid rgba(216, 180, 254, 0.35);
      font-size: 13px;
      font-weight: 700;
      color: #f3e8ff;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .eb-target-badge.is-locked {
      background: rgba(16, 185, 129, 0.18);
      border-color: rgba(110, 231, 183, 0.7);
      color: #d1fae5;
    }
    .eb-time-label {
      color: #fde68a;
    }
    .eb-bar {
      height: 12px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.12);
      overflow: hidden;
    }
    .eb-bar-fill {
      height: 100%;
      width: 0%;
      background: linear-gradient(90deg, #7c3aed, #34d399);
      transition: width 80ms linear;
    }
    .eb-status {
      min-height: 36px;
      padding: 8px 10px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.06);
      font-size: 13px;
      color: #ede9fe;
    }
    .eb-actions {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    .eb-btn {
      border: 1px solid rgba(255, 255, 255, 0.16);
      border-radius: 10px;
      padding: 10px 14px;
      font-size: 13px;
      font-weight: 700;
      color: #fff;
      cursor: pointer;
    }
    .eb-btn:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }
    .eb-hold {
      flex: 1 1 180px;
      background: linear-gradient(135deg, #7c3aed, #a855f7);
    }
    .eb-hold.is-holding {
      filter: brightness(1.15);
    }
    .eb-retry,
    .eb-exit {
      background: rgba(255, 255, 255, 0.12);
    }
    .eb-popup {
      position: absolute;
      inset: 0;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 14px;
      background: rgba(10, 8, 24, 0.82);
      border-radius: 12px;
      z-index: 5;
    }
    .eb-popup.is-open {
      display: flex;
    }
    .eb-popup-card {
      width: min(100%, 340px);
      padding: 16px;
      border-radius: 12px;
      background: rgba(28, 20, 56, 0.98);
      border: 1px solid rgba(216, 180, 254, 0.45);
      text-align: center;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .eb-popup-title {
      margin: 0;
      font-size: 16px;
    }
    .eb-popup-desc {
      margin: 0;
      font-size: 13px;
      line-height: 1.45;
      color: #e9d5ff;
    }
    .eb-popup-actions {
      display: flex;
      gap: 8px;
      justify-content: center;
    }
    @media (max-width: 480px) {
      .eb-body {
        grid-template-columns: 82px 1fr;
        gap: 12px;
      }
      .eb-track {
        width: 58px;
        height: 250px;
      }
      .eb-marker {
        width: 48px;
        height: 48px;
      }
    }
  `;

  function randInt(min, max) {
    return Math.floor(min + Math.random() * (max - min + 1));
  }

  function rollTargetRange(minSpan = 8, maxSpan = 26) {
    const span = randInt(minSpan, maxSpan);
    const min = randInt(0, 100 - span);
    const max = min + span;
    return { min, max };
  }

  function ensureSpiritStyle() {
    const head = document.head || document.documentElement;
    if (!head || document.getElementById(SPIRIT_STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = SPIRIT_STYLE_ID;
    style.textContent = SPIRIT_CSS;
    head.appendChild(style);
  }

  function createEnergyBalanceGame(opts = {}) {
    const root = opts.root;
    if (!root) throw new Error("createEnergyBalanceGame cần một phần tử root.");

    const assetsBase = opts.assetsBase || "./assets/";
    const controllerKey = opts.controllerKey || "TINIKO_ENERGY_GAME_CONTROLLER";
    const onClose = opts.onClose;

    const tuning = Object.assign(
      {
        minDurationMs: 25000,
        maxDurationMs: 40000,
        minTargetSpan: 8,
        maxTargetSpan: 26,
        holdProgressPerSec: 12,
        requireFullHold: false,
        tapBoost: 14,
        holdAccel: 145,
        gravity: 78,
        maxUpVel: 72,
        maxDownVel: 58,
        damping: 0.92,
        spiritIntervalMs: 220,
        maxSpirits: 16,
      },
      opts.config?.minigame?.tuning || {}
    );

    const initialRange = rollTargetRange(tuning.minTargetSpan, tuning.maxTargetSpan);
    const initialDurationMs = randInt(tuning.minDurationMs, tuning.maxDurationMs);

    const state = {
      value: 50,
      vel: 0,
      targetMin: initialRange.min,
      targetMax: initialRange.max,
      holdProgress: 0,
      durationMs: initialDurationMs,
      timeLeftMs: initialDurationMs,
      lastZone: null,
      started: false,
      isHolding: false,
      finished: false,
      destroyed: false,
      gameModeStarted: false,
      activePointerId: null,
      rafId: 0,
      lastTime: 0,
      lastSpiritAt: 0,
      activeSpirits: new Set(),
    };

    root.innerHTML = `
      <style>${GAME_SHADOW_CSS}</style>
      <div class="eb-wrap">
        <div class="eb-header">
          <h3 class="eb-title">Cân Bằng Năng Lượng</h3>
          <button type="button" class="eb-close" data-role="close-btn" aria-label="Thoát game">×</button>
        </div>

        <div class="eb-body">
          <div class="eb-track">
            <div class="eb-target"></div>
            <img class="eb-marker" src="${assetsBase}tiniko.png" alt="Tiniko" draggable="false" />
          </div>
          <div class="eb-side">
            <div class="eb-target-badge" data-role="target-badge">
              <span>Mục tiêu: <strong data-role="target-range">${state.targetMin}–${state.targetMax}</strong></span>
              <span class="eb-time-label" data-role="time-label">${(state.timeLeftMs / 1000).toFixed(1)}s</span>
            </div>
            <div class="eb-hud">
              <span data-role="value-label">Mức: 50</span>
              <span data-role="hold-label">Ổn định: 0%</span>
            </div>
            <div class="eb-bar"><div class="eb-bar-fill"></div></div>
            <div class="eb-status">Bấm Bắt đầu để nhận khoảng mục tiêu &amp; thời gian (25–40s).</div>
            <div class="eb-actions">
              <button type="button" class="eb-btn eb-hold" disabled>Nạp Spirit (Click / Giữ)</button>
              <button type="button" class="eb-btn eb-retry">Ván mới</button>
              <button type="button" class="eb-btn eb-exit">Thoát</button>
            </div>
          </div>

          <div class="eb-popup is-open" data-role="popup">
            <div class="eb-popup-card">
              <h4 class="eb-popup-title" data-role="popup-title">Cân Bằng Năng Lượng</h4>
              <p class="eb-popup-desc" data-role="popup-desc">
                Mỗi ván có khoảng mục tiêu ngẫu nhiên (vd: 2–10, 57–89) và thời gian 25–40s.
                Hết giờ mà không nằm trong khoảng sẽ thua.
              </p>
              <div class="eb-popup-actions">
                <button type="button" class="eb-btn eb-hold" data-role="start-btn">Bắt đầu</button>
                <button type="button" class="eb-btn eb-exit" data-role="popup-exit">Đóng</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    const targetEl = root.querySelector(".eb-target");
    const markerEl = root.querySelector(".eb-marker");
    const targetBadge = root.querySelector('[data-role="target-badge"]');
    const targetRangeEl = root.querySelector('[data-role="target-range"]');
    const timeLabel = root.querySelector('[data-role="time-label"]');
    const valueLabel = root.querySelector('[data-role="value-label"]');
    const holdLabel = root.querySelector('[data-role="hold-label"]');
    const barFill = root.querySelector(".eb-bar-fill");
    const statusEl = root.querySelector(".eb-status");
    const holdBtn = root.querySelector(".eb-hold");
    const retryBtn = root.querySelector(".eb-retry");
    const exitBtn = root.querySelector(".eb-exit");
    const closeBtn = root.querySelector('[data-role="close-btn"]');

    const popupEl = root.querySelector('[data-role="popup"]');
    const popupTitleEl = root.querySelector('[data-role="popup-title"]');
    const popupDescEl = root.querySelector('[data-role="popup-desc"]');
    const startBtn = root.querySelector('[data-role="start-btn"]');
    const popupExitBtn = root.querySelector('[data-role="popup-exit"]');

    ensureSpiritStyle();
    const spiritLayer = document.createElement("div");
    spiritLayer.className = "eb-spirit-layer";
    (document.body || document.documentElement).appendChild(spiritLayer);

    function getController() {
      return (
        global[controllerKey] ||
        global.TINIKO_ENERGY_GAME_CONTROLLER ||
        global.tinikoEnergyController ||
        null
      );
    }

    function invokeFrameHook(primaryName, fallbackName, fallbackArg) {
      const ctrl = getController();
      if (!ctrl) return;
      if (typeof ctrl[primaryName] === "function") {
        ctrl[primaryName]();
        return;
      }
      if (fallbackName && typeof ctrl[fallbackName] === "function") {
        if (arguments.length >= 3) {
          ctrl[fallbackName](fallbackArg);
        } else {
          ctrl[fallbackName]();
        }
      }
    }

    function syncTargetVisual() {
      const span = Math.max(1, state.targetMax - state.targetMin);
      targetEl.style.bottom = `${state.targetMin}%`;
      targetEl.style.height = `${span}%`;
      targetRangeEl.textContent = `${state.targetMin}–${state.targetMax}`;
    }

    function syncHud(inZone = false) {
      const tilt = Math.max(-18, Math.min(18, state.vel * -0.25));
      markerEl.style.bottom = `${state.value}%`;
      markerEl.style.setProperty("--tilt", `${tilt.toFixed(1)}deg`);

      const pct = Math.round(state.holdProgress);
      valueLabel.textContent = `Mức: ${Math.round(state.value)}`;
      holdLabel.textContent = `Ổn định: ${pct}%`;
      barFill.style.width = `${pct}%`;
      timeLabel.textContent = `${(state.timeLeftMs / 1000).toFixed(1)}s`;

      targetEl.classList.toggle("is-locked", inZone);
      targetBadge.classList.toggle("is-locked", inZone);
    }

    function spawnSpirit(force = false) {
      if (state.destroyed || !state.started || state.finished) return;
      const now = performance.now();
      if (!force && now - state.lastSpiritAt < tuning.spiritIntervalMs) return;
      if (state.activeSpirits.size >= tuning.maxSpirits) return;

      state.lastSpiritAt = now;
      const el = document.createElement("img");
      el.src = `${assetsBase}spiritOrb.png`;
      el.alt = "";
      el.className = "eb-spirit";
      el.style.left = `${6 + Math.random() * 88}%`;
      el.style.setProperty("--dx", `${(Math.random() - 0.5) * 110}px`);
      el.style.setProperty("--s", `${0.65 + Math.random() * 0.55}`);

      const cleanup = () => {
        state.activeSpirits.delete(el);
        el.remove();
      };
      el.addEventListener("animationend", cleanup, { once: true });

      state.activeSpirits.add(el);
      spiritLayer.appendChild(el);
    }

    function stopHold() {
      state.isHolding = false;
      state.activePointerId = null;
      holdBtn?.classList.remove("is-holding");
    }

    function openPopup(title, desc, ctaLabel) {
      if (popupTitleEl) popupTitleEl.textContent = title;
      if (popupDescEl) popupDescEl.textContent = desc;
      if (startBtn) startBtn.textContent = ctaLabel;
      popupEl?.classList.add("is-open");
      if (holdBtn) holdBtn.disabled = true;
    }

    function closePopup() {
      popupEl?.classList.remove("is-open");
      if (holdBtn) holdBtn.disabled = false;
    }

    function onPressStart(e) {
      e?.stopPropagation();
      if (state.destroyed || !state.started || state.finished) return;
      if (typeof e?.pointerId === "number") {
        if (state.activePointerId !== null && state.activePointerId !== e.pointerId) return;
        state.activePointerId = e.pointerId;
        holdBtn?.setPointerCapture?.(e.pointerId);
      }

      const wasHolding = state.isHolding;
      state.isHolding = true;
      holdBtn?.classList.add("is-holding");

      if (!wasHolding) {
        state.vel = Math.min(tuning.maxUpVel, Math.max(state.vel, 0) + tuning.tapBoost);
        spawnSpirit(true);
      }
    }

    function onPressEnd(e) {
      if (
        typeof e?.pointerId === "number" &&
        state.activePointerId !== null &&
        state.activePointerId !== e.pointerId
      ) {
        return;
      }
      stopHold();
    }

    function classifyZone(v) {
      if (v > state.targetMax) return "overPart";
      if (v < state.targetMin) return "underPart";
      return "inPart";
    }

    function finishGame(won, reasonText) {
      if (state.finished) return;
      state.finished = true;
      state.started = false;
      state.lastZone = null;
      stopHold();
      cancelAnimationFrame(state.rafId);

      const rangeStr = `${state.targetMin}–${state.targetMax}`;
      if (won) {
        statusEl.textContent = `Hoàn tất! Đã giữ trong khoảng ${rangeStr}.`;
        invokeFrameHook("win", "gameWin");
        openPopup(
          "Cân bằng thành công!",
          reasonText || `Hết giờ và Tiniko vẫn nằm trong khoảng ${rangeStr}.`,
          "Chơi ván mới"
        );
      } else {
        statusEl.textContent = reasonText || `Hết giờ mà không ở trong khoảng ${rangeStr}!`;
        invokeFrameHook("loss", "gameLose");
        openPopup(
          "Thua rồi!",
          reasonText || `Hết giờ nhưng mức năng lượng không nằm trong khoảng ${rangeStr}.`,
          "Chơi ván mới"
        );
      }
    }

    function startOrRestartGame() {
      if (state.destroyed) return;
      stopHold();

      const nextRange = rollTargetRange(tuning.minTargetSpan, tuning.maxTargetSpan);
      const nextDurationMs = randInt(tuning.minDurationMs, tuning.maxDurationMs);

      state.targetMin = nextRange.min;
      state.targetMax = nextRange.max;
      state.durationMs = nextDurationMs;
      state.timeLeftMs = nextDurationMs;
      state.value = 50;
      state.vel = 0;
      state.holdProgress = 0;
      state.lastZone = null;
      state.started = true;
      state.finished = false;
      state.lastTime = 0;
      state.lastSpiritAt = 0;

      syncTargetVisual();
      statusEl.textContent = `Giữ trong khoảng ${state.targetMin}–${state.targetMax} đến khi hết ${(nextDurationMs / 1000).toFixed(0)}s!`;
      syncHud(false);
      closePopup();

      getController()?.gameStart?.();
      state.gameModeStarted = true;

      cancelAnimationFrame(state.rafId);
      state.rafId = requestAnimationFrame(tick);
    }

    function tick(now) {
      if (state.destroyed || !state.started || state.finished) return;
      if (!state.lastTime) state.lastTime = now;
      const dt = Math.min(0.05, (now - state.lastTime) / 1000);
      state.lastTime = now;

      state.timeLeftMs = Math.max(0, state.timeLeftMs - dt * 1000);
      if (state.isHolding) spawnSpirit(false);

      state.vel += state.isHolding ? tuning.holdAccel * dt : -tuning.gravity * dt;
      state.vel *= Math.pow(tuning.damping, dt * 60);
      state.vel = Math.max(-tuning.maxDownVel, Math.min(tuning.maxUpVel, state.vel));

      state.value += state.vel * dt;
      if (state.value <= 0) {
        state.value = 0;
        if (state.vel < 0) state.vel = 0;
      } else if (state.value >= 100) {
        state.value = 100;
        if (state.vel > 0) state.vel = 0;
      }

      const zone = classifyZone(state.value);
      const inZone = zone === "inPart";

      if (zone !== state.lastZone) {
        state.lastZone = zone;
        if (zone === "inPart") {
          invokeFrameHook("inPart", "zoneState", "inPart");
        } else if (zone === "overPart") {
          invokeFrameHook("overPart", "zoneState", "overPart");
        } else {
          invokeFrameHook("underPart", "zoneState", "underPart");
        }
      }

      if (inZone) {
        state.holdProgress = Math.min(100, state.holdProgress + tuning.holdProgressPerSec * dt);
        statusEl.textContent = `Đang trong khoảng ${state.targetMin}–${state.targetMax}!`;
      } else {
        statusEl.textContent =
          zone === "overPart"
            ? `Cao hơn ${state.targetMax} — thả tay để hạ!`
            : `Thấp hơn ${state.targetMin} — bấm/giữ để nâng!`;
      }

      syncHud(inZone);

      if (state.timeLeftMs <= 0) {
        const rangeStr = `${state.targetMin}–${state.targetMax}`;
        if (!inZone) {
          finishGame(false, `Hết giờ nhưng mức năng lượng không nằm trong khoảng ${rangeStr}.`);
          return;
        }
        if (tuning.requireFullHold && state.holdProgress < 100) {
          finishGame(false, `Hết giờ nhưng độ ổn định mới đạt ${Math.round(state.holdProgress)}%.`);
          return;
        }
        finishGame(true, `Đã giữ vững trong khoảng ${rangeStr} tới hết giờ!`);
      }

      state.rafId = requestAnimationFrame(tick);
    }

    function onKeyDown(e) {
      if (!state.started || state.finished) return;
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        onPressStart(e);
      }
    }

    function onKeyUp(e) {
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        onPressEnd(e);
      }
    }

    function handleExit() {
      destroy(true);
    }

    syncTargetVisual();
    syncHud(false);

    holdBtn?.addEventListener("pointerdown", onPressStart);
    holdBtn?.addEventListener("pointerup", onPressEnd);
    holdBtn?.addEventListener("pointercancel", onPressEnd);
    global.addEventListener("pointerup", onPressEnd);
    global.addEventListener("pointercancel", onPressEnd);
    global.addEventListener("blur", stopHold);
    global.addEventListener("keydown", onKeyDown);
    global.addEventListener("keyup", onKeyUp);

    startBtn?.addEventListener("click", startOrRestartGame);
    retryBtn?.addEventListener("click", startOrRestartGame);
    exitBtn?.addEventListener("click", handleExit);
    closeBtn?.addEventListener("click", handleExit);
    popupExitBtn?.addEventListener("click", handleExit);

    function destroy(notifyHost = false) {
      if (state.destroyed) return;
      state.destroyed = true;
      state.started = false;
      state.lastZone = null;
      stopHold();
      cancelAnimationFrame(state.rafId);

      holdBtn?.removeEventListener("pointerdown", onPressStart);
      holdBtn?.removeEventListener("pointerup", onPressEnd);
      holdBtn?.removeEventListener("pointercancel", onPressEnd);
      global.removeEventListener("pointerup", onPressEnd);
      global.removeEventListener("pointercancel", onPressEnd);
      global.removeEventListener("blur", stopHold);
      global.removeEventListener("keydown", onKeyDown);
      global.removeEventListener("keyup", onKeyUp);

      startBtn?.removeEventListener("click", startOrRestartGame);
      retryBtn?.removeEventListener("click", startOrRestartGame);
      exitBtn?.removeEventListener("click", handleExit);
      closeBtn?.removeEventListener("click", handleExit);
      popupExitBtn?.removeEventListener("click", handleExit);

      state.activeSpirits.forEach((el) => el.remove());
      state.activeSpirits.clear();
      spiritLayer.remove();

      const styleNode = document.getElementById(SPIRIT_STYLE_ID);
      if (styleNode && document.querySelectorAll(".eb-spirit-layer").length === 0) {
        styleNode.remove();
      }

      if (state.gameModeStarted) {
        getController()?.gameEnd?.();
        state.gameModeStarted = false;
      }
      if (notifyHost) {
        onClose?.();
      }
    }

    return {
      start: startOrRestartGame,
      destroy: () => destroy(false),
    };
  }

  global.createEnergyBalanceGame = createEnergyBalanceGame;
})(typeof window !== "undefined" ? window : globalThis);
