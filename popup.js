const DEFAULT_CHARACTER_ID = "tiniko";

const DEFAULT_CHARACTER_PROFILES = Object.freeze({
  liliana: Object.freeze({
    id: "liliana",
    name: "Liliana",
    subtitle: "Your little fox companion ♡",
    supportsHello: true,
    supportsTailBrush: true,
    labels: Object.freeze({
      toggle: "Ẩn / Hiện Liliana",
      summon: "Gọi Liliana",
      sit: "Đứng / Ngồi",
      hello: "Chào Liliana",
      sleep: "Ngủ một chút",
      brushTail: "Chải chuốt đuôi",
    }),
    actions: Object.freeze([
      Object.freeze({
        label: "Khen nhan sắc",
        msg: Object.freeze({
          type: "PET_POPUP_ACTION",
          actionKey: "complimentBeauty",
          option: "complimentBeauty",
        }),
      }),
      Object.freeze({
        label: "Khen đuôi",
        msg: Object.freeze({
          type: "PET_POPUP_ACTION",
          actionKey: "complimentTail",
          option: "complimentTail",
        }),
      }),
    ]),
    minigame: Object.freeze({
      label: "✨ Chơi game hứng sao",
      msg: Object.freeze({ type: "PET_OPEN_STAR_GAME" }),
    }),
  }),
  tiniko: Object.freeze({
    id: "tiniko",
    name: "Tiniko",
    subtitle: "Teniiko Anime Companion ♡",
    supportsHello: false,
    supportsTailBrush: false,
    labels: Object.freeze({
      toggle: "Ẩn / Hiện Tiniko",
      summon: "Gọi Tiniko",
      sit: "Đứng / Ngồi",
      sleep: "Ngủ một chút",
    }),
    actions: Object.freeze([
      Object.freeze({
        label: "Khen trang phục",
        msg: Object.freeze({
          type: "PET_POPUP_ACTION",
          actionKey: "complimentKimono",
          option: "complimentKimono",
        }),
      }),
      Object.freeze({
        label: "Dỗ ngọt",
        msg: Object.freeze({
          type: "PET_POPUP_ACTION",
          actionKey: "soothe",
          option: "soothe",
        }),
      }),
      Object.freeze({
        label: "Trêu chọc",
        msg: Object.freeze({
          type: "PET_POPUP_ACTION",
          actionKey: "tease",
          option: "tease",
        }),
      }),
    ]),
    minigame: Object.freeze({
      label: "Trò chơi cân bằng năng lượng",
      msg: Object.freeze({ type: "PET_OPEN_MINIGAME" }),
    }),
  }),
});

const CHARACTER_PROFILES =
  typeof window !== "undefined" &&
  window.PET_CHARACTER_PROFILES &&
  Object.keys(window.PET_CHARACTER_PROFILES).length > 0
    ? window.PET_CHARACTER_PROFILES
    : DEFAULT_CHARACTER_PROFILES;

const CHARACTER_IDS = Object.keys(CHARACTER_PROFILES);
let activeCharacter = CHARACTER_PROFILES[DEFAULT_CHARACTER_ID]
  ? DEFAULT_CHARACTER_ID
  : CHARACTER_IDS[0] || "tiniko";

const els = {
  subtitle: document.getElementById("companion-subtitle"),
  switcher: document.getElementById("char-switcher"),
  footer: document.getElementById("footer-label"),
  togglePet: document.getElementById("toggle-pet"),
  summonPet: document.getElementById("summon-pet"),
  toggleSit: document.getElementById("toggle-sit"),
  hello: document.getElementById("hello"),
  sleep: document.getElementById("sleep"),
  brushTail: document.getElementById("brush-tail"),
  dynamicActions: document.getElementById("dynamic-actions"),
  minigame: document.getElementById("minigame-btn"),
};

/**
 * @param {object} payload
 */
async function sendToActiveTab(payload) {
  if (!chrome?.tabs?.query) return;

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;

  try {
    await chrome.tabs.sendMessage(tab.id, {
      ...payload,
      character: activeCharacter,
    });
  } catch {
    // Bỏ qua trang nội bộ trình duyệt không chạy content script
  }
}

function renderSwitcher() {
  if (!els.switcher) return;
  els.switcher.innerHTML = "";

  CHARACTER_IDS.forEach((id) => {
    const profile = CHARACTER_PROFILES[id];
    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.char = id;
    btn.className = `char-btn${id === activeCharacter ? " is-active" : ""}`;
    btn.textContent = profile.name || id;
    btn.addEventListener("click", () => {
      void setActiveCharacter(id, true);
    });
    els.switcher.appendChild(btn);
  });
}

function renderActions(actions = []) {
  if (!els.dynamicActions) return;
  els.dynamicActions.innerHTML = "";

  actions.forEach((item, index) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = item.label;
    if (actions.length % 2 === 1 && index === actions.length - 1) {
      btn.classList.add("span-2");
    }
    btn.addEventListener("click", () => {
      if (item.msg) void sendToActiveTab(item.msg);
    });
    els.dynamicActions.appendChild(btn);
  });
}

function renderUI() {
  const profile =
    CHARACTER_PROFILES[activeCharacter] || CHARACTER_PROFILES[DEFAULT_CHARACTER_ID];
  if (!profile) return;

  const labels = profile.labels || {};
  renderSwitcher();

  if (els.subtitle) els.subtitle.textContent = profile.subtitle || "Companion ♡";
  if (els.footer) els.footer.textContent = profile.name || activeCharacter;

  if (els.togglePet) els.togglePet.textContent = labels.toggle || "Ẩn / Hiện";
  if (els.summonPet) els.summonPet.textContent = labels.summon || "Triệu hồi";
  if (els.toggleSit) els.toggleSit.textContent = labels.sit || "Đứng / Ngồi";

  const hasHello =
    profile.supportsHello !== undefined
      ? Boolean(profile.supportsHello)
      : Boolean(labels.hello);
  if (els.hello) {
    els.hello.textContent = labels.hello || "Chào";
    els.hello.hidden = !hasHello;
    els.hello.classList.toggle("hidden", !hasHello);
  }

  if (els.sleep) els.sleep.textContent = labels.sleep || "Ngủ một chút";

  const hasTailBrush = Boolean(profile.supportsTailBrush);
  if (els.brushTail) {
    els.brushTail.textContent = labels.brushTail || "Chải chuốt đuôi";
    els.brushTail.hidden = !hasTailBrush;
    els.brushTail.classList.toggle("hidden", !hasTailBrush);
  }

  renderActions(profile.actions || []);

  if (els.minigame) {
    if (profile.minigame?.msg) {
      els.minigame.textContent = profile.minigame.label || "Mở minigame";
      els.minigame.hidden = false;
      els.minigame.classList.remove("hidden");
    } else {
      els.minigame.hidden = true;
      els.minigame.classList.add("hidden");
    }
  }
}

async function setActiveCharacter(charId, reloadTab = false) {
  if (!CHARACTER_PROFILES[charId]) return;

  activeCharacter = charId;
  renderUI();

  if (chrome?.storage?.local) {
    await chrome.storage.local.set({ activeCharacter });
  }

  if (!reloadTab || !chrome?.tabs?.query) return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id) {
    try {
      await chrome.tabs.reload(tab.id);
    } catch {
      // Bỏ qua nếu tab không reload được
    }
  }
}

els.togglePet?.addEventListener("click", () => {
  void sendToActiveTab({ type: "PET_TOGGLE_VISIBLE" });
});

els.summonPet?.addEventListener("click", () => {
  void sendToActiveTab({ type: "PET_SUMMON" });
});

els.toggleSit?.addEventListener("click", () => {
  void sendToActiveTab({ type: "PET_TOGGLE_SIT" });
});

els.hello?.addEventListener("click", () => {
  void sendToActiveTab({ type: "PET_HELLO" });
});

els.sleep?.addEventListener("click", () => {
  void sendToActiveTab({ type: "PET_SLEEP_NOW" });
});

els.brushTail?.addEventListener("click", () => {
  void sendToActiveTab({ type: "PET_BRUSH_TAIL" });
});

els.minigame?.addEventListener("click", () => {
  const profile = CHARACTER_PROFILES[activeCharacter];
  if (profile?.minigame?.msg) void sendToActiveTab(profile.minigame.msg);
});

if (chrome?.storage?.local) {
  chrome.storage.local.get(["activeCharacter"], (res) => {
    const saved = res?.activeCharacter;
    if (saved && CHARACTER_PROFILES[saved]) {
      activeCharacter = saved;
    } else {
      activeCharacter = DEFAULT_CHARACTER_ID;
      chrome.storage.local.set({ activeCharacter }, () => {
        void chrome.runtime?.lastError;
      });
    }
    renderUI();
  });
} else {
  renderUI();
}
