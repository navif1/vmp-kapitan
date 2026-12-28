// Hlavní logika aplikace VMP Kapitán: Kompletních 792 otázek SPS (M=407, S=170, C=215) + FSRS Křivka učení + Tvrdej Bob Engine + Checkboxy (Lehká / Obtížná / WTF)

const STORAGE_KEY = "vmp_kapitan_state_full_792";

const defaultState = {
  selectedCategories: ["M", "S", "C"],
  activeBrowserCategory: "ALL", // 'ALL' | 'M' | 'S' | 'C'
  activeBrowserTopic: "ALL",
  readerOnlyCorrect: true, // Ve čtecím režimu zobrazovat primárně otázku + správnou odpověď
  examDate: (() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().split("T")[0];
  })(),
  highlightTriggers: false,
  progress: {}, // { [qId]: { level, intervalDays, nextReview, attempts, correctCount, wrongCount, avgTimeMs, lastResult, impression: 'easy'|'hard'|'wtf'|null } }
  customTricks: [],
  customQuestions: []
};

let state = loadState();
let currentSession = {
  mode: "adaptive", // 'adaptive' | 'exam' | 'visual' | 'wtf_hard' | 'category' | 'topic'
  examCategory: "M",
  queue: [],
  index: 0,
  questionStartTime: 0,
  answered: false,
  examAnswers: {},
  examTimerInterval: null,
  examSecondsLeft: 0,
  customTitle: null
};

const questionTrickCache = new Map();

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(defaultState);
    const parsed = JSON.parse(raw);
    return { ...structuredClone(defaultState), ...parsed };
  } catch (e) {
    return structuredClone(defaultState);
  }
}

function isLocalDevServer() {
  return location.hostname === "localhost" || location.hostname === "127.0.0.1";
}

function saveState(forceCommit = false) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  syncProgressToGitHub(forceCommit);
}

async function syncProgressToGitHub(forceCommit = false) {
  if (!isLocalDevServer()) return;
  const badge = document.getElementById("github-sync-badge");
  try {
    if (badge && forceCommit) {
      badge.textContent = "⏳ GitHub: Ukládám commit...";
    }
    const res = await fetch(`/api/save-progress${forceCommit ? "?commit=1" : ""}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(state, null, 2)
    });
    if (res.ok) {
      const data = await res.json();
      if (badge) {
        badge.textContent = data.committed
          ? `☁️ GitHub Commit: ${data.timestamp}`
          : `☁️ GitHub Sync: ${data.timestamp}`;
      }
    }
  } catch (e) {
    // Při otevření napřímo přes file:// bez serveru zůstává uloženo v localStorage
  }
}

window.forceGitHubCommit = function() {
  saveState(true);
};

function getAllQuestions(ignoreFilter = false) {
  const all = [...window.VMP_QUESTIONS, ...(state.customQuestions || [])];
  if (ignoreFilter) return all;
  return all.filter(q => state.selectedCategories.includes(q.category));
}

function getAllTricks() {
  return [...window.VMP_TRICKS, ...(state.customTricks || [])];
}

// 100% deterministické přiřazení fíglu podle přesného ID otázky (questionIds) – žádné hádání z odvozených slov!
function findTrickForQuestion(question) {
  if (questionTrickCache.has(question.id)) {
    return questionTrickCache.get(question.id);
  }
  const tricks = getAllTricks();

  for (const trick of tricks) {
    if (trick.questionIds && trick.questionIds.includes(question.id)) {
      questionTrickCache.set(question.id, trick);
      return trick;
    }
  }

  questionTrickCache.set(question.id, null);
  return null;
}

// ================= ALGORITMUS INDIVIDUÁLNÍ KŘIVKY UČENÍ + CHECKBOXY (LEHKÁ / OBTÍŽNÁ / WTF) =================
function getQuestionStats(qId) {
  return state.progress[qId] || {
    level: 0,
    intervalDays: 0,
    nextReview: 0,
    attempts: 0,
    correctCount: 0,
    wrongCount: 0,
    avgTimeMs: 0,
    lastResult: null,
    impression: null // 'easy' | 'hard' | 'wtf' | null
  };
}

// Nastavení/přepnutí checkboxu dojmu z otázky (Lehká / Obtížná / WTF)
window.setQuestionImpression = function(qId, impressionType) {
  const s = getQuestionStats(qId);
  const now = Date.now();

  // Pokud klikne na již zaškrtnutý checkbox, odškrtne ho
  if (s.impression === impressionType) {
    s.impression = null;
  } else {
    s.impression = impressionType;
    if (impressionType === "easy") {
      // Lehká otázka -> zafixováno, dlouhý interval 14 dní
      s.level = 3;
      s.intervalDays = Math.max(14, s.intervalDays || 14);
      s.nextReview = now + s.intervalDays * 86400 * 1000;
      if (!s.lastResult) s.lastResult = "correct";
    } else if (impressionType === "hard") {
      // Obtížná otázka -> zkrátit interval na 1 den pro častější trénink
      s.level = 1;
      s.intervalDays = 1;
      s.nextReview = now;
    } else if (impressionType === "wtf") {
      // WTF otázka -> maximální priorita opakování
      s.level = -1;
      s.intervalDays = 0;
      s.nextReview = now;
    }
  }

  state.progress[qId] = s;
  saveState();

  // Aktualizace UI prvků dané otázky bez ztráty pozice na stránce
  const boxesContainer = document.getElementById(`imp-boxes-${qId}`);
  if (boxesContainer) {
    boxesContainer.outerHTML = renderImpressionCheckboxes(qId);
  }
  const trainerBoxes = document.getElementById(`trainer-imp-boxes-${qId}`);
  if (trainerBoxes) {
    trainerBoxes.outerHTML = renderImpressionCheckboxes(qId, true);
  }
  updateImpressionSummaryCounts();
};

// Vykreslení 3 checkboxů: Lehká | Obtížná | WTF
function renderImpressionCheckboxes(qId, isTrainer = false) {
  const s = getQuestionStats(qId);
  const imp = s.impression;
  const containerId = isTrainer ? `trainer-imp-boxes-${qId}` : `imp-boxes-${qId}`;

  const items = [
    {
      key: "easy",
      label: "Lehká",
      icon: "🟢",
      activeClass: "bg-emerald-500/25 border-emerald-400 text-emerald-200 font-bold shadow-sm",
      idleClass: "bg-slate-900/80 border-slate-700 text-slate-400 hover:border-emerald-500/50 hover:text-emerald-300"
    },
    {
      key: "hard",
      label: "Obtížná",
      icon: "🟠",
      activeClass: "bg-amber-500/25 border-amber-400 text-amber-200 font-bold shadow-sm",
      idleClass: "bg-slate-900/80 border-slate-700 text-slate-400 hover:border-amber-500/50 hover:text-amber-300"
    },
    {
      key: "wtf",
      label: "WTF",
      icon: "🤯",
      activeClass: "bg-rose-500/25 border-rose-400 text-rose-200 font-bold shadow-sm",
      idleClass: "bg-slate-900/80 border-slate-700 text-slate-400 hover:border-rose-500/50 hover:text-rose-300"
    }
  ];

  return `
    <div id="${containerId}" class="inline-flex items-center gap-1.5 flex-wrap">
      ${items.map(it => {
        const checked = imp === it.key;
        return `
          <button
            type="button"
            onclick="event.preventDefault(); event.stopPropagation(); setQuestionImpression('${qId}', '${it.key}')"
            class="cursor-pointer select-none px-2.5 py-1 rounded-lg border text-xs flex items-center gap-1.5 transition ${checked ? it.activeClass : it.idleClass}"
            title="Označit otázku jako: ${it.label}"
          >
            <input type="checkbox" ${checked ? "checked" : ""} tabindex="-1" class="pointer-events-none accent-sky-400 w-3.5 h-3.5 rounded" />
            <span>${it.icon} ${it.label}</span>
          </button>
        `;
      }).join("")}
    </div>
  `;
}

function updateImpressionSummaryCounts() {
  const all = getAllQuestions(true);
  let easyCount = 0;
  let hardCount = 0;
  let wtfCount = 0;

  all.forEach(q => {
    const imp = state.progress[q.id]?.impression;
    if (imp === "easy") easyCount++;
    else if (imp === "hard") hardCount++;
    else if (imp === "wtf") wtfCount++;
  });

  const dashSummary = document.getElementById("stat-impressions-summary");
  if (dashSummary) {
    dashSummary.innerHTML = `
      <span class="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/30" title="Lehká">🟢 ${easyCount}</span>
      <span class="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/30" title="Obtížná">🟠 ${hardCount}</span>
      <span class="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 border border-rose-500/30" title="WTF">🤯 ${wtfCount}</span>
    `;
  }

  const readerSummary = document.getElementById("reader-impression-counts");
  if (readerSummary) {
    readerSummary.innerHTML = `
      <span class="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">🟢 Lehká: ${easyCount}</span>
      <span class="px-2.5 py-1.5 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/30">🟠 Obtížná: ${hardCount}</span>
      <span class="px-2.5 py-1.5 rounded-lg bg-rose-500/15 text-rose-300 border border-rose-500/30">🤯 WTF: ${wtfCount}</span>
    `;
  }
}

function recordAnswer(qId, isCorrect, responseTimeMs, guessed = false) {
  const s = getQuestionStats(qId);
  const now = Date.now();
  s.attempts += 1;
  s.avgTimeMs = s.attempts === 1 ? responseTimeMs : Math.round((s.avgTimeMs * (s.attempts - 1) + responseTimeMs) / s.attempts);

  const isFast = responseTimeMs < 4500 && !guessed;

  if (isCorrect && !guessed) {
    s.correctCount += 1;
    s.lastResult = "correct";
    if (s.level <= 0) {
      s.level = 1;
      s.intervalDays = isFast ? 2 : 1;
    } else if (s.level === 1) {
      s.level = 2;
      s.intervalDays = isFast ? 5 : 3;
    } else {
      s.level = 3;
      s.intervalDays = Math.min(30, Math.round(s.intervalDays * (isFast ? 2.4 : 1.8)));
    }
    s.nextReview = now + s.intervalDays * 86400 * 1000;
  } else if (isCorrect && guessed) {
    s.correctCount += 1;
    s.lastResult = "guessed";
    s.level = 1;
    s.intervalDays = 0.2;
    s.nextReview = now + 3600 * 1000 * 4;
  } else {
    s.wrongCount += 1;
    s.lastResult = "wrong";
    s.level = -1;
    s.intervalDays = 0;
    s.nextReview = now;
  }

  state.progress[qId] = s;
  saveState();
}

function getRetentionProbability(qId) {
  const s = state.progress[qId];
  if (!s) return 0;
  if (s.impression === "wtf") return 15;
  if (s.impression === "easy" && s.lastResult !== "wrong") return 95;
  if (s.attempts === 0) {
    if (s.impression === "hard") return 30;
    return 0;
  }
  if (s.lastResult === "wrong") return 20;
  if (s.lastResult === "guessed") return 50;

  const stabilityDays = Math.max(0.5, s.intervalDays || 1);
  const elapsedDays = Math.max(0, (Date.now() - (s.nextReview - stabilityDays * 86400000)) / 86400000);
  const retention = Math.exp(-elapsedDays / (stabilityDays * 2.5));
  let pct = Math.round(Math.min(99, Math.max(25, retention * 100)));
  if (s.impression === "hard") pct = Math.min(60, pct);
  return pct;
}

function buildAdaptiveQueue(size = 20, pool = null) {
  const all = pool || getAllQuestions();
  const now = Date.now();

  const scored = all.map(q => {
    const s = state.progress[q.id];
    let priority = 50;
    if (s?.impression === "wtf") {
      priority = 135; // Nejvyšší priorita pro WTF otázky
    } else if (s?.impression === "hard") {
      priority = 115; // Vysoká priorita pro Obtížné otázky
    } else if (s?.impression === "easy" && s?.lastResult !== "wrong") {
      priority = 15; // Lehké otázky zdržují minimálně
    } else if (!s || s.attempts === 0) {
      priority = 75;
    } else if (s.level === -1 || s.lastResult === "wrong") {
      priority = 105 + s.wrongCount * 10;
    } else if (s.nextReview <= now) {
      priority = 90;
    } else {
      const ret = getRetentionProbability(q.id);
      priority = 100 - ret;
    }
    priority += Math.random() * 14;
    return { q, priority };
  });

  scored.sort((a, b) => b.priority - a.priority);
  return scored.slice(0, size).map(item => item.q);
}

// Oficiální generátor zkušebního testu podle kvót Státní plavební správy (SPS)
function buildOfficialExamQueue(catCode) {
  const all = getAllQuestions(true).filter(q => q.category === catCode);
  const pickRandom = (arr, n) => [...arr].sort(() => Math.random() - 0.5).slice(0, n);

  if (catCode === "M") {
    const g1 = pickRandom(all.filter(q => q.groupId === "plavebni-provoz"), 16);
    const g2 = pickRandom(all.filter(q => q.groupId === "nocni-denni-signalizace"), 7);
    const g3 = pickRandom(all.filter(q => ["signalizace-rizeni-plavby", "zvukove-signaly", "vytyceni-vodnich-cest"].includes(q.groupId)), 5);
    const g4 = pickRandom(all.filter(q => q.groupId === "zaklady-konstrukce-plavidel"), 3);
    const g5 = pickRandom(all.filter(q => q.groupId === "zaklady-prvni-pomoci"), 4);
    return [...g1, ...g2, ...g3, ...g4, ...g5];
  } else if (catCode === "S") {
    return pickRandom(all, 14);
  } else if (catCode === "C") {
    const c1 = pickRandom(all.filter(q => q.groupId === "mezinarodni-pravo"), 11);
    const c2 = pickRandom(all.filter(q => q.groupId === "navigace"), 7);
    const c3 = pickRandom(all.filter(q => q.groupId === "meteorologie"), 7);
    const c4 = pickRandom(all.filter(q => q.groupId === "bezpecnost"), 3);
    return [...c1, ...c2, ...c3, ...c4];
  }
  return pickRandom(all, 35);
}

function renderQuestionMedia(q, compact = false) {
  if (!q.imageUrl) return "";
  if (compact) {
    return `
      <div class="p-2 bg-white rounded-xl border border-slate-600 shrink-0 flex items-center justify-center shadow">
        <img src="${q.imageUrl}" alt="Znak SPS ${q.id}" loading="lazy" class="max-w-[130px] max-h-[110px] object-contain rounded" />
      </div>
    `;
  }
  return `
    <div class="my-4 p-4 bg-white rounded-xl border-2 border-slate-600 flex items-center justify-center shadow-inner">
      <img src="${q.imageUrl}" alt="Oficiální obrázek SPS ${q.id}" class="max-h-60 object-contain rounded" />
    </div>
  `;
}

function formatOptionWithTriggers(optionText, trick, forceHighlight = false) {
  if (currentSession.mode === "exam") {
    return optionText;
  }
  if (!forceHighlight && !state.highlightTriggers) {
    return optionText;
  }
  if (!trick || !trick.highlightWords) {
    return optionText;
  }
  let formatted = optionText;
  trick.highlightWords.forEach(word => {
    const regex = new RegExp(`(${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
    formatted = formatted.replace(
      regex,
      `<span class="px-1.5 py-0.5 rounded bg-amber-500/25 text-amber-300 font-semibold border border-amber-400/40 underline decoration-amber-400/60" title="Spouštěč fíglu: ${trick.title}">$1</span>`
    );
  });
  return formatted;
}

// ================= PŘEPÍNÁNÍ OBRAZOVEK A NAVIGACE =================
function switchTab(tabName) {
  document.querySelectorAll(".tab-view").forEach(el => el.classList.add("hidden"));
  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.classList.remove("bg-sky-500", "text-white", "shadow-lg", "shadow-sky-500/25");
    btn.classList.add("text-slate-300", "hover:bg-slate-800");
  });

  const targetViewId = tabName === "exam" ? "view-trainer" : `view-${tabName}`;
  const target = document.getElementById(targetViewId);
  if (target) target.classList.remove("hidden");

  const activeBtn = document.querySelector(`[data-tab="${tabName}"]`);
  if (activeBtn) {
    activeBtn.classList.remove("text-slate-300", "hover:bg-slate-800");
    activeBtn.classList.add("bg-sky-500", "text-white", "shadow-lg", "shadow-sky-500/25");
  }

  updateSettingsUI();
  updateImpressionSummaryCounts();

  if (tabName === "dashboard") renderDashboard();
  if (tabName === "categories") renderCategoriesBrowser();
  if (tabName === "tricks") renderTricksCatalog();
  if (tabName === "curve") renderLearningCurveView();
}

// ================= SEKCE: ČTENÍ VŠECH 792 OTÁZEK PODLE KATEGORIÍ + CHECKBOXY =================
window.toggleReaderOnlyCorrect = function() {
  state.readerOnlyCorrect = !state.readerOnlyCorrect;
  saveState();
  renderCategoriesBrowser();
};

window.selectBrowserCategory = function(catCode) {
  state.activeBrowserCategory = catCode;
  state.activeBrowserTopic = "ALL";
  saveState();
  renderCategoriesBrowser();
};

window.selectBrowserTopic = function(topicName) {
  state.activeBrowserTopic = topicName;
  saveState();
  renderCategoriesBrowser();
};

window.renderCategoriesBrowser = function() {
  const allQuestions = getAllQuestions(true);
  const meta = window.VMP_CATEGORIES_META;
  const activeCat = state.activeBrowserCategory || "ALL";
  const activeTopic = state.activeBrowserTopic || "ALL";
  const searchVal = (document.getElementById("questions-search-input")?.value || "").toLowerCase().trim();
  const trickFilter = document.getElementById("questions-trick-filter")?.value || "ALL";
  const impFilter = document.getElementById("questions-impression-filter")?.value || "ALL";

  updateImpressionSummaryCounts();

  // Tlačítko přepínače "Jen správné odpovědi" vs "Všechny možnosti A/B/C"
  const onlyCorrectBtn = document.getElementById("btn-toggle-only-correct");
  if (onlyCorrectBtn) {
    onlyCorrectBtn.textContent = state.readerOnlyCorrect
      ? "📖 Režim čtení: Jen správné odpovědi"
      : "📋 Režim čtení: Všechny možnosti (A/B/C)";
    onlyCorrectBtn.className = state.readerOnlyCorrect
      ? "px-3.5 py-2 rounded-xl border border-emerald-500/50 bg-emerald-500/15 text-emerald-300 text-xs font-bold transition"
      : "px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-900 text-slate-300 text-xs font-bold transition";
  }

  const catCardsContainer = document.getElementById("category-selector-cards");
  const catOrder = ["M", "S", "C"];
  const totalWithTrick = allQuestions.filter(q => findTrickForQuestion(q)).length;

  const allCardHtml = `
    <div onclick="selectBrowserCategory('ALL')" class="cursor-pointer p-4 rounded-xl border transition flex flex-col justify-between ${activeCat === "ALL" ? "bg-sky-500/20 border-sky-400 shadow-lg shadow-sky-500/10" : "bg-slate-900/70 border-slate-700/80 hover:border-slate-500"}">
      <div>
        <div class="flex items-center justify-between mb-1">
          <span class="text-xs font-bold uppercase tracking-wider text-sky-400">Kompletní SPS</span>
          <span class="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-white font-bold">${allQuestions.length} otázek</span>
        </div>
        <div class="font-bold text-white text-sm">Všechny kategorie (M + S + C)</div>
        <p class="text-xs text-slate-400 mt-1">Všech 15 oficiálních zkušebních okruhů Státní plavební správy</p>
      </div>
      <div class="mt-3 pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
        <span class="text-amber-300">💡 ${totalWithTrick} s fíglem</span>
        <span class="text-sky-300 font-semibold">Zobrazit vše →</span>
      </div>
    </div>
  `;

  const catCardsHtml = catOrder.map(code => {
    const m = meta[code];
    const qs = allQuestions.filter(q => q.category === code);
    const withTrick = qs.filter(q => findTrickForQuestion(q)).length;
    const isSelected = activeCat === code;
    return `
      <div onclick="selectBrowserCategory('${code}')" class="cursor-pointer p-4 rounded-xl border transition flex flex-col justify-between ${isSelected ? "bg-sky-500/20 border-sky-400 shadow-lg shadow-sky-500/10" : "bg-slate-900/70 border-slate-700/80 hover:border-slate-500"}">
        <div>
          <div class="flex items-center justify-between gap-1 mb-1">
            <span class="text-xs font-bold text-sky-400">${m.shortName}</span>
            <span class="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-200 font-bold">Test: ${m.examQuestionsCount} ot.</span>
          </div>
          <p class="text-xs text-slate-300 line-clamp-2 leading-relaxed mt-1">${m.description}</p>
        </div>
        <div class="mt-3 pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
          <span class="text-amber-300">💡 ${withTrick} s fíglem</span>
          <button onclick="event.stopPropagation(); startCategorySession('${code}')" class="px-2.5 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold">
            ▶ Trénovat ${code}
          </button>
        </div>
      </div>
    `;
  }).join("");

  catCardsContainer.innerHTML = allCardHtml + catCardsHtml;

  const catFilteredForTopics = activeCat === "ALL" ? allQuestions : allQuestions.filter(q => q.category === activeCat);
  const topicCounts = {};
  catFilteredForTopics.forEach(q => {
    topicCounts[q.topic] = (topicCounts[q.topic] || 0) + 1;
  });

  const topicPillsEl = document.getElementById("topic-selector-pills");
  topicPillsEl.innerHTML = `
    <button onclick="selectBrowserTopic('ALL')" class="px-3 py-1 rounded-lg text-xs font-semibold transition ${activeTopic === "ALL" ? "bg-sky-500 text-slate-950 font-bold" : "bg-slate-900 text-slate-300 hover:bg-slate-700"}">
      Všechny okruhy (${catFilteredForTopics.length})
    </button>
    ${Object.entries(topicCounts).map(([tName, cnt]) => `
      <button onclick="selectBrowserTopic('${tName.replace(/'/g, "\\'")}')" class="px-3 py-1 rounded-lg text-xs font-semibold transition ${activeTopic === tName ? "bg-sky-500 text-slate-950 font-bold" : "bg-slate-900 text-slate-300 hover:bg-slate-700"}">
        ${tName} (${cnt})
      </button>
    `).join("")}
  `;

  const filteredQuestions = catFilteredForTopics.filter(q => {
    if (activeTopic !== "ALL" && q.topic !== activeTopic) return false;
    const trick = findTrickForQuestion(q);
    if (trickFilter === "WITH_TRICK" && !trick) return false;
    if (trickFilter === "WITH_IMAGE" && !q.imageUrl) return false;
    if (trickFilter === "NO_TRICK" && trick) return false;

    const imp = state.progress[q.id]?.impression || null;
    if (impFilter === "easy" && imp !== "easy") return false;
    if (impFilter === "hard" && imp !== "hard") return false;
    if (impFilter === "wtf" && imp !== "wtf") return false;
    if (impFilter === "wtf_or_hard" && imp !== "wtf" && imp !== "hard") return false;
    if (impFilter === "unmarked" && imp !== null) return false;

    if (searchVal) {
      const hay = `${q.id} ${q.zkratka || ""} ${q.topic} ${q.question} ${q.options.join(" ")} ${trick ? trick.title + " " + trick.rule : ""}`.toLowerCase();
      if (!hay.includes(searchVal)) return false;
    }
    return true;
  });

  const listContainer = document.getElementById("category-questions-list");
  const categoriesToShow = activeCat === "ALL" ? catOrder : [activeCat];

  let html = "";
  categoriesToShow.forEach(catCode => {
    const catQuestions = filteredQuestions.filter(q => q.category === catCode);
    if (catQuestions.length === 0) return;

    const catMeta = meta[catCode];
    const topicsMap = {};
    catQuestions.forEach(q => {
      if (!topicsMap[q.topic]) topicsMap[q.topic] = [];
      topicsMap[q.topic].push(q);
    });

    html += `
      <div class="bg-slate-900/60 border border-slate-700/90 rounded-2xl overflow-hidden shadow-xl">
        <div class="bg-gradient-to-r from-slate-800 via-slate-800/90 to-slate-900 p-5 border-b border-slate-700 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div class="flex items-center gap-2.5">
              <span class="px-3 py-1 rounded-lg bg-sky-500 text-slate-950 font-extrabold text-xs uppercase">${catMeta.shortName}</span>
              <h3 class="text-lg font-extrabold text-white">${catMeta.name}</h3>
            </div>
            <p class="text-xs text-slate-400 mt-1">${catMeta.description}</p>
          </div>
          <div class="flex items-center gap-2">
            <button onclick="startCategorySession('${catCode}')" class="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs shadow-lg shadow-sky-500/20 transition">
              🧠 Trénovat ${catCode} (${catQuestions.length} ot.)
            </button>
            <button onclick="startExamForCategory('${catCode}')" class="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 transition">
              ⏱️ Ostrá zkouška ${catCode} (${catMeta.examQuestionsCount} ot.)
            </button>
          </div>
        </div>

        <div class="p-5 space-y-6">
          ${Object.entries(topicsMap).map(([topicName, tQuestions], tIdx) => {
            const isExpanded = activeTopic !== "ALL" || searchVal !== "" || trickFilter !== "ALL" || impFilter !== "ALL" || tIdx === 0;
            const secId = `topic-sec-${catCode}-${tIdx}`;
            return `
              <div class="border border-slate-800 rounded-xl overflow-hidden bg-slate-900/40">
                <div onclick="toggleTopicSection('${secId}')" class="cursor-pointer p-4 bg-slate-800/60 hover:bg-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <h4 class="font-bold text-sky-300 text-sm flex items-center gap-2">
                    <span>📂 ${topicName}</span>
                    <span class="text-xs px-2.5 py-0.5 rounded-full bg-slate-900 text-white font-bold">${tQuestions.length} otázek</span>
                    <span class="text-xs text-amber-300">💡 ${tQuestions.filter(q => findTrickForQuestion(q)).length} s fíglem</span>
                  </h4>
                  <div class="flex items-center gap-2">
                    <button onclick="event.stopPropagation(); startTopicSession('${topicName.replace(/'/g, "\\'")}')" class="text-xs px-3 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-500/30 font-bold transition">
                      ▶ Trénovat tento okruh (${tQuestions.length})
                    </button>
                    <span class="text-xs text-slate-400 px-2">Rozbalit / Sbalit ▾</span>
                  </div>
                </div>

                <div id="${secId}" class="${isExpanded ? "" : "hidden"} p-4 space-y-3 border-t border-slate-800">
                  ${tQuestions.map(q => renderCatalogQuestionCard(q)).join("")}
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;
  });

  if (!html) {
    html = `
      <div class="p-8 text-center bg-slate-800/60 border border-slate-700 rounded-2xl text-slate-400">
        Žádné otázky neodpovídají zadanému filtru.
      </div>
    `;
  }

  listContainer.innerHTML = html;
};

window.toggleTopicSection = function(secId) {
  const el = document.getElementById(secId);
  if (el) el.classList.toggle("hidden");
};

function renderCatalogQuestionCard(q) {
  const trick = findTrickForQuestion(q);
  const correctOpt = q.options[q.correct];
  // Deterministické promíchání pozice A/B/C podle ID otázky pro přehled všech možností
  const seed = q.id.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % 3;
  const order = [0, 1, 2].map(i => (i + seed) % 3);
  const displayedCorrectIdx = order.indexOf(q.correct);
  const correctLetter = ["A", "B", "C"][displayedCorrectIdx];

  return `
    <div class="p-4 rounded-xl bg-slate-800/75 border border-slate-700/80 hover:border-slate-600 transition">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2.5 border-b border-slate-700/60">
        <div class="flex items-center gap-2 flex-wrap">
          <span class="px-2 py-0.5 rounded bg-slate-900 text-sky-400 font-mono text-xs font-bold border border-slate-700">SPS #${q.id} (${q.zkratka || q.category})</span>
          ${trick ? `<span class="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs font-semibold">💡 Fígl: ${trick.title}</span>` : ""}
          ${q.imageUrl ? `<span class="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-xs">🖼️ S obrázkem</span>` : ""}
        </div>

        <!-- 3 Checkboxy pro označení dojmu z otázky: Lehká | Obtížná | WTF -->
        ${renderImpressionCheckboxes(q.id, false)}
      </div>

      <div class="flex flex-col md:flex-row gap-4 items-start">
        <div class="flex-1 space-y-2.5 w-full">
          <h5 class="font-bold text-white text-base leading-snug">${q.question}</h5>

          ${state.readerOnlyCorrect ? `
            <!-- Čistý čtecí režim: zobrazuje přímo správnou odpověď -->
            <div class="px-3.5 py-2.5 rounded-xl text-sm flex items-start gap-2.5 bg-emerald-500/15 border border-emerald-500/40 text-emerald-100 font-medium">
              <span class="font-bold text-emerald-400 shrink-0">✓ Správná odpověď:</span>
              <span class="flex-1">${formatOptionWithTriggers(correctOpt, trick, true)}</span>
            </div>
          ` : `
            <!-- Režim všech možností A/B/C (promíchané pořadí) -->
            <div class="space-y-1.5">
              ${order.map((origIdx, dispIdx) => {
                const opt = q.options[origIdx];
                const isCorrect = origIdx === q.correct;
                const letter = ["A", "B", "C"][dispIdx];
                return `
                  <div class="px-3 py-2 rounded-lg text-sm flex items-start gap-2.5 ${isCorrect ? "bg-emerald-500/15 border border-emerald-500/40 text-emerald-100 font-medium" : "bg-slate-900/50 text-slate-400 border border-slate-800"}">
                    <span class="font-bold ${isCorrect ? "text-emerald-400" : "text-slate-500"}">${letter})</span>
                    <span class="flex-1">${isCorrect ? formatOptionWithTriggers(opt, trick, true) : opt}</span>
                    ${isCorrect ? `<span class="text-xs font-bold text-emerald-400 shrink-0">✓ Správně</span>` : ""}
                  </div>
                `;
              }).join("")}
            </div>
          `}

          ${trick ? `
            <div class="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
              <strong>⚡ Fígl Tvrdýho Boba (${trick.title}):</strong> ${trick.rule}
            </div>
          ` : ""}
        </div>

        ${renderQuestionMedia(q, true)}
      </div>
    </div>
  `;
}

// ================= DASHBOARD & ANALYTIKA PŘIPRAVENOSTI =================
function renderDashboard() {
  const all = getAllQuestions();
  let mastered = 0;
  let learning = 0;
  let critical = 0;
  let unseen = 0;
  let totalRetention = 0;

  all.forEach(q => {
    const s = state.progress[q.id];
    const ret = getRetentionProbability(q.id);
    totalRetention += ret;

    if (s?.impression === "wtf" || s?.level === -1 || s?.lastResult === "wrong") {
      critical++;
    } else if (s?.impression === "easy" || (s && s.level >= 2)) {
      mastered++;
    } else if (s?.impression === "hard" || (s && s.attempts > 0)) {
      learning++;
    } else {
      unseen++;
    }
  });

  const readinessIndex = all.length > 0
    ? Math.round((totalRetention / (all.length * 100)) * 100)
    : 0;

  document.getElementById("stat-readiness").textContent = `${readinessIndex} %`;
  document.getElementById("stat-readiness-bar").style.width = `${readinessIndex}%`;
  document.getElementById("stat-mastered").textContent = `${mastered} / ${all.length}`;
  document.getElementById("stat-learning").textContent = learning;
  document.getElementById("stat-critical").textContent = critical;

  updateImpressionSummaryCounts();

  const topicsMap = {};
  all.forEach(q => {
    if (!topicsMap[q.topic]) topicsMap[q.topic] = { total: 0, score: 0, withTrick: 0, cat: q.category };
    topicsMap[q.topic].total++;
    if (findTrickForQuestion(q)) topicsMap[q.topic].withTrick++;
    topicsMap[q.topic].score += getRetentionProbability(q.id);
  });

  const topicsContainer = document.getElementById("topics-breakdown");
  topicsContainer.innerHTML = Object.entries(topicsMap).map(([topic, data]) => {
    const pct = Math.round(data.score / data.total);
    const barColor = pct >= 80 ? "bg-emerald-500" : pct >= 45 ? "bg-amber-500" : "bg-sky-500";
    return `
      <div onclick="startTopicSession('${topic.replace(/'/g, "\\'")}')" class="cursor-pointer p-3.5 bg-slate-800/70 border border-slate-700/70 hover:border-sky-400/60 rounded-xl transition">
        <div class="flex justify-between items-center text-sm mb-1.5 gap-2">
          <span class="font-medium text-slate-200 truncate">${topic} <span class="text-xs text-slate-400">(${data.total} ot.)</span></span>
          <div class="flex items-center gap-2 shrink-0">
            <span class="text-xs px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">💡 ${data.withTrick} s fíglem</span>
            <span class="font-bold text-white">${pct} %</span>
          </div>
        </div>
        <div class="w-full h-2 bg-slate-900 rounded-full overflow-hidden">
          <div class="${barColor} h-full transition-all duration-500" style="width: ${pct}%"></div>
        </div>
      </div>
    `;
  }).join("");
}

// ================= SPUŠTĚNÍ TRÉNINKU A SIMULÁTORU ZKOUŠKY =================
window.startCategorySession = function(catCode) {
  if (currentSession.examTimerInterval) clearInterval(currentSession.examTimerInterval);
  const all = getAllQuestions(true).filter(q => q.category === catCode);
  const meta = window.VMP_CATEGORIES_META[catCode];
  currentSession.mode = "category";
  currentSession.customTitle = `🎯 Trénink kategorie: ${meta ? meta.name : catCode}`;
  currentSession.queue = buildAdaptiveQueue(25, all);
  currentSession.index = 0;
  currentSession.answered = false;
  currentSession.examAnswers = {};
  switchTab("trainer");
  renderCurrentQuestion();
};

window.startTopicSession = function(topicName) {
  if (currentSession.examTimerInterval) clearInterval(currentSession.examTimerInterval);
  const all = getAllQuestions(true).filter(q => q.topic === topicName);
  currentSession.mode = "topic";
  currentSession.customTitle = `📂 Trénink okruhu: ${topicName} (${all.length} otázek)`;
  currentSession.queue = buildAdaptiveQueue(all.length, all);
  currentSession.index = 0;
  currentSession.answered = false;
  currentSession.examAnswers = {};
  switchTab("trainer");
  renderCurrentQuestion();
};

window.startExamForCategory = function(catCode) {
  if (currentSession.examTimerInterval) clearInterval(currentSession.examTimerInterval);
  currentSession.mode = "exam";
  currentSession.examCategory = catCode;
  currentSession.customTitle = null;
  currentSession.index = 0;
  currentSession.answered = false;
  currentSession.examAnswers = {};

  const meta = window.VMP_CATEGORIES_META[catCode];
  currentSession.queue = buildOfficialExamQueue(catCode);
  currentSession.examSecondsLeft = (meta?.durationMin || 30) * 60;

  ["M", "S", "C"].forEach(c => {
    const b = document.getElementById(`exam-cat-btn-${c}`);
    if (b) {
      b.className = c === catCode
        ? "px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-500 text-slate-950 shadow"
        : "px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 text-slate-300 hover:bg-slate-700";
    }
  });

  switchTab("exam");
  startExamTimer();
  renderCurrentQuestion();
};

function startSession(mode) {
  if (currentSession.examTimerInterval) clearInterval(currentSession.examTimerInterval);

  if (mode === "exam") {
    startExamForCategory(currentSession.examCategory || "M");
    return;
  }

  currentSession.mode = mode;
  currentSession.customTitle = null;
  currentSession.index = 0;
  currentSession.answered = false;
  currentSession.examAnswers = {};

  const all = getAllQuestions(true);

  if (mode === "adaptive") {
    currentSession.queue = buildAdaptiveQueue(20, getAllQuestions());
  } else if (mode === "visual") {
    const withImg = getAllQuestions().filter(q => q.imageUrl);
    currentSession.queue = buildAdaptiveQueue(25, withImg);
  } else if (mode === "wtf_hard" || mode === "mistakes") {
    const special = all.filter(q => {
      const s = state.progress[q.id];
      return s && (s.impression === "wtf" || s.impression === "hard" || s.level === -1 || s.wrongCount > 0);
    });
    currentSession.customTitle = special.length > 0
      ? `🤯 Dril: Тvoje Obtížné, WTF a chybové otázky (${special.length})`
      : `🧠 Chytrý trénink (zatím nemáš žádné otázky označené jako Obtížná / WTF)`;
    currentSession.queue = special.length > 0 ? buildAdaptiveQueue(special.length, special) : buildAdaptiveQueue(15, getAllQuestions());
  }

  switchTab("trainer");
  renderCurrentQuestion();
}

function startExamTimer() {
  const timerEl = document.getElementById("exam-timer-badge");
  timerEl.classList.remove("hidden");
  updateExamTimerDisplay();
  currentSession.examTimerInterval = setInterval(() => {
    currentSession.examSecondsLeft--;
    updateExamTimerDisplay();
    if (currentSession.examSecondsLeft <= 0) {
      clearInterval(currentSession.examTimerInterval);
      finishSession();
    }
  }, 1000);
}

function updateExamTimerDisplay() {
  const m = String(Math.floor(currentSession.examSecondsLeft / 60)).padStart(2, "0");
  const s = String(currentSession.examSecondsLeft % 60).padStart(2, "0");
  document.getElementById("exam-timer-text").textContent = `${m}:${s}`;
}

function renderCurrentQuestion() {
  const q = currentSession.queue[currentSession.index];
  if (!q) {
    finishSession();
    return;
  }

  currentSession.answered = false;
  currentSession.questionStartTime = Date.now();

  // Náhodné promíchání možností A, B, C (Fisher-Yates shuffle) při každém zobrazení otázky v tréninku i u zkoušky!
  const order = [0, 1, 2];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  currentSession.currentOptionOrder = order;
  currentSession.currentDisplayedCorrectIdx = order.indexOf(q.correct);

  const isExam = currentSession.mode === "exam";
  const trick = isExam ? null : findTrickForQuestion(q);
  const examMeta = window.VMP_CATEGORIES_META[currentSession.examCategory || "M"];

  const examSelectorEl = document.getElementById("exam-type-selector");
  if (examSelectorEl) {
    examSelectorEl.classList.toggle("hidden", !isExam);
  }

  const modeNames = {
    adaptive: "🧠 Chytrý adaptivní trénink (ze 792 otázek SPS)",
    exam: `⚓ Ostrá zkouška SPS – Kategorie ${currentSession.examCategory} (${examMeta.examQuestionsCount} otázek, max. ${examMeta.maxErrors} chyb, BEZ NÁPOVĚD)`,
    visual: "🚩 Vizuální dril: Oficiální obrázkové otázky SPS (237)",
    wtf_hard: "🤯 Dril: Obtížné + WTF + Chybové otázky"
  };
  document.getElementById("trainer-mode-title").textContent = currentSession.customTitle || modeNames[currentSession.mode] || "Trénink";
  document.getElementById("trainer-progress-text").textContent = `Otázka ${currentSession.index + 1} z ${currentSession.queue.length}`;
  document.getElementById("trainer-progress-bar").style.width = `${((currentSession.index + 1) / currentSession.queue.length) * 100}%`;

  if (!isExam) {
    document.getElementById("exam-timer-badge").classList.add("hidden");
  }

  const container = document.getElementById("question-card-container");

  container.innerHTML = `
    <div class="bg-slate-800/90 border border-slate-700 rounded-2xl p-6 shadow-xl">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-700/80">
        <div class="flex items-center gap-2">
          <span class="px-2.5 py-1 rounded-lg bg-slate-900 text-sky-400 font-mono text-xs font-bold border border-slate-700">SPS #${q.id} (${q.zkratka || q.category})</span>
          <span class="text-xs text-slate-400">${q.topic}</span>
        </div>
        <div class="flex items-center gap-2 flex-wrap">
          ${trick && !isExam ? `<button onclick="togglePreTrickHint()" class="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30 transition">💡 Nápověda fíglu</button>` : ""}
          ${isExam
            ? `<span class="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-900 text-slate-400 border border-slate-700">🔒 Bez fíglů a nápověd</span>`
            : renderImpressionCheckboxes(q.id, true)}
        </div>
      </div>

      <h3 class="text-lg md:text-xl font-bold text-white leading-snug mb-4">${q.question}</h3>

      ${renderQuestionMedia(q, false)}

      ${trick && !isExam ? `
        <div id="pre-trick-box" class="hidden mb-4 p-4 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-100">
          <div class="flex items-center gap-2 font-bold text-amber-300 text-sm mb-1">
            <span>💡 Kapitánský fígl (${trick.title}):</span>
          </div>
          <p class="text-sm">${trick.rule}</p>
        </div>
      ` : ""}

      <div class="space-y-3 mt-4" id="options-list">
        ${order.map((origIdx, dispIdx) => {
          const opt = q.options[origIdx];
          const letter = ["A", "B", "C"][dispIdx];
          const displayOpt = isExam ? opt : formatOptionWithTriggers(opt, trick, false);
          return `
            <button
              onclick="selectAnswer(${dispIdx})"
              id="opt-btn-${dispIdx}"
              class="w-full text-left p-4 rounded-xl border border-slate-600/80 bg-slate-900/60 hover:bg-slate-700/70 hover:border-sky-400 transition flex items-start gap-3.5 group"
            >
              <span id="opt-badge-${dispIdx}" class="w-8 h-8 rounded-lg bg-slate-800 border border-slate-600 flex items-center justify-center font-bold text-slate-200 group-hover:border-sky-400 group-hover:text-sky-300 shrink-0">${letter}</span>
              <span id="opt-text-${dispIdx}" class="text-slate-100 text-base pt-0.5 leading-relaxed">${displayOpt}</span>
            </button>
          `;
        }).join("")}
      </div>

      <div id="feedback-box" class="hidden mt-6 pt-5 border-t border-slate-700 space-y-4"></div>
    </div>
  `;
}

window.togglePreTrickHint = function() {
  const el = document.getElementById("pre-trick-box");
  if (el) el.classList.toggle("hidden");
};

window.selectAnswer = function(selectedDisplayIndex, guessed = false) {
  if (currentSession.answered) return;
  currentSession.answered = true;

  const q = currentSession.queue[currentSession.index];
  const responseTimeMs = Date.now() - currentSession.questionStartTime;
  const order = currentSession.currentOptionOrder || [0, 1, 2];
  const correctDisplayIndex = typeof currentSession.currentDisplayedCorrectIdx === "number"
    ? currentSession.currentDisplayedCorrectIdx
    : order.indexOf(q.correct);

  const isCorrect = selectedDisplayIndex === correctDisplayIndex;
  const selectedOrigIndex = order[selectedDisplayIndex];
  const isExam = currentSession.mode === "exam";
  const trick = isExam ? null : findTrickForQuestion(q);

  if (!currentSession.examAnswers) currentSession.examAnswers = {};
  currentSession.examAnswers[q.id] = { selectedIndex: selectedOrigIndex, isCorrect, guessed: false, responseTimeMs };

  recordAnswer(q.id, isCorrect, responseTimeMs, guessed);

  order.forEach((origIdx, dispIdx) => {
    const opt = q.options[origIdx];
    const btn = document.getElementById(`opt-btn-${dispIdx}`);
    const badge = document.getElementById(`opt-badge-${dispIdx}`);
    const textEl = document.getElementById(`opt-text-${dispIdx}`);
    btn.disabled = true;

    if (dispIdx === correctDisplayIndex) {
      btn.className = "w-full text-left p-4 rounded-xl border-2 border-emerald-500 bg-emerald-500/15 flex items-start gap-3.5";
      badge.className = "w-8 h-8 rounded-lg bg-emerald-500 text-slate-950 flex items-center justify-center font-bold shrink-0";
      badge.textContent = "✓";
      if (!isExam && trick && textEl) {
        textEl.innerHTML = formatOptionWithTriggers(opt, trick, true);
      }
    } else if (dispIdx === selectedDisplayIndex && !isCorrect) {
      btn.className = "w-full text-left p-4 rounded-xl border-2 border-rose-500 bg-rose-500/15 flex items-start gap-3.5";
      badge.className = "w-8 h-8 rounded-lg bg-rose-500 text-white flex items-center justify-center font-bold shrink-0";
      badge.textContent = "✕";
    } else {
      btn.className = "w-full text-left p-4 rounded-xl border border-slate-800 bg-slate-900/30 opacity-50 flex items-start gap-3.5";
    }
  });

  const updatedStats = getQuestionStats(q.id);
  const sec = (responseTimeMs / 1000).toFixed(1);
  const feedbackBox = document.getElementById("feedback-box");
  feedbackBox.classList.remove("hidden");

  feedbackBox.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl ${isCorrect ? "bg-emerald-500/15 border border-emerald-500/40" : "bg-rose-500/15 border border-rose-500/40"}">
      <div class="flex items-center gap-2.5">
        <span class="text-xl">${isCorrect ? "✅" : "❌"}</span>
        <div>
          <div class="font-bold ${isCorrect ? "text-emerald-300" : "text-rose-300"}">
            ${isCorrect ? `Správně (${sec} s)` : "Chybná odpověď"}
          </div>
          <div class="text-xs text-slate-300">
            ${isExam
              ? `Zaznamenáno do výsledku zkoušky SPS.`
              : isCorrect
                ? `Křivka učení: Další opakování za <strong>${updatedStats.intervalDays} dní</strong>`
                : `Křivka učení: Interval resetován na <strong>dnes</strong>`}
          </div>
        </div>
      </div>

      ${isCorrect && !isExam ? `
        <button onclick="markAsGuessed('${q.id}')" id="btn-guessed" class="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 transition">
          🎲 Jen jsem tipoval (zopakovat dřív)
        </button>
      ` : ""}
    </div>

    ${trick && !isExam ? `
      <div class="p-4 rounded-xl bg-gradient-to-r from-amber-500/20 to-orange-500/10 border border-amber-400/50">
        <div class="flex items-center justify-between mb-1">
          <span class="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
            ⚡ Fígl Tvrdýho Boba: ${trick.title}
          </span>
          <span class="text-xs px-2 py-0.5 rounded bg-amber-500/20 text-amber-200">${trick.badge}</span>
        </div>
        <p class="text-amber-100 text-sm font-medium leading-relaxed">${trick.rule}</p>
      </div>
    ` : ""}

    <div class="flex justify-end pt-2">
      <button onclick="nextQuestion()" class="px-6 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold shadow-lg shadow-sky-500/25 transition flex items-center gap-2">
        <span>${currentSession.index + 1 < currentSession.queue.length ? "Další otázka" : "Dokončit a vyhodnotit"}</span>
        <span>→</span>
      </button>
    </div>
  `;
};

window.markAsGuessed = function(qId) {
  recordAnswer(qId, true, 9000, true);
  if (currentSession.examAnswers && currentSession.examAnswers[qId]) {
    currentSession.examAnswers[qId].guessed = true;
  }
  const btn = document.getElementById("btn-guessed");
  if (btn) {
    btn.textContent = "✓ Uloženo jako tipování (zopakujeme brzy)";
    btn.disabled = true;
  }
};

window.nextQuestion = function() {
  currentSession.index++;
  if (currentSession.index >= currentSession.queue.length) {
    finishSession();
  } else {
    renderCurrentQuestion();
  }
};

function finishSession() {
  if (currentSession.examTimerInterval) clearInterval(currentSession.examTimerInterval);
  saveState(true);

  const isExam = currentSession.mode === "exam";
  const total = currentSession.queue.length;
  let correct = 0;
  const wrongQuestions = [];
  const guessedQuestions = [];

  currentSession.queue.forEach(q => {
    const ans = currentSession.examAnswers ? currentSession.examAnswers[q.id] : null;
    if (ans) {
      if (ans.isCorrect) {
        correct++;
        if (ans.guessed) {
          guessedQuestions.push({ q, ans });
        }
      } else {
        wrongQuestions.push({ q, ans });
      }
    } else {
      const s = state.progress[q.id];
      if (s && (s.lastResult === "correct" || s.lastResult === "guessed")) {
        correct++;
        if (s.lastResult === "guessed") guessedQuestions.push({ q, ans: null });
      } else {
        wrongQuestions.push({ q, ans: null });
      }
    }
  });

  const examMeta = window.VMP_CATEGORIES_META[currentSession.examCategory || "M"];
  const maxErrors = isExam ? (examMeta?.maxErrors ?? 5) : Math.max(1, Math.floor(total * 0.14));
  const errors = wrongQuestions.length;
  const passed = errors <= maxErrors;

  const container = document.getElementById("question-card-container");
  container.innerHTML = `
    <div class="bg-slate-800/90 border border-slate-700 rounded-2xl p-8 text-center shadow-xl space-y-6">
      <div>
        <div class="text-5xl mb-3">${passed ? "🏆" : "⚓"}</div>
        <h3 class="text-2xl font-bold text-white mb-2">
          ${isExam
            ? (passed ? `PROSPĚL U ZKOUŠKY SPS (Kat. ${currentSession.examCategory})!` : `NEPROSPĚL U ZKOUŠKY SPS (Kat. ${currentSession.examCategory})`)
            : "Tréninkový blok dokončen!"}
        </h3>
        <p class="text-slate-300">
          Skóre: <strong class="text-white">${correct} z ${total}</strong> správně
          (${errors} skutečných chyb${guessedQuestions.length > 0 ? `, z toho ${guessedQuestions.length}× správně s tipováním` : ""})
        </p>
      </div>

      ${wrongQuestions.length > 0 ? `
        <div class="text-left border-t border-slate-700 pt-5 space-y-3">
          <h4 class="font-bold text-rose-300 text-sm">❌ Skutečné chyby v tomto testu (${wrongQuestions.length}):</h4>
          ${wrongQuestions.map(({ q, ans }) => {
            const tr = findTrickForQuestion(q);
            const userOpt = ans && typeof ans.selectedIndex === "number" ? q.options[ans.selectedIndex] : null;
            return `
              <div class="p-3.5 rounded-xl bg-slate-900/90 border border-rose-500/30 text-xs space-y-1.5">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <span class="font-bold text-white">${q.id}: ${q.question}</span>
                  ${renderImpressionCheckboxes(q.id, false)}
                </div>
                ${userOpt ? `<div class="text-rose-400">✕ Tvoje odpověď: <span>${userOpt}</span></div>` : ""}
                <div class="text-emerald-300">✓ Správná odpověď: <strong>${q.options[q.correct]}</strong></div>
                ${tr ? `<div class="text-amber-300">💡 Fígl Tvrdýho Boba (${tr.title}): ${tr.rule}</div>` : ""}
              </div>
            `;
          }).join("")}
        </div>
      ` : `
        <div class="p-4 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-semibold text-sm">
          🎉 V tomto bloku jsi neudělal ani jednu chybu!
        </div>
      `}

      ${guessedQuestions.length > 0 ? `
        <div class="text-left border-t border-slate-700 pt-5 space-y-3">
          <h4 class="font-bold text-amber-300 text-sm">🎲 Správně zodpovězené, ale označené jako tipování (${guessedQuestions.length} – započteno jako správně, zopakujeme dřív):</h4>
          ${guessedQuestions.map(({ q }) => {
            const tr = findTrickForQuestion(q);
            return `
              <div class="p-3.5 rounded-xl bg-slate-900/90 border border-amber-500/30 text-xs space-y-1.5">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <span class="font-bold text-white">${q.id}: ${q.question}</span>
                  ${renderImpressionCheckboxes(q.id, false)}
                </div>
                <div class="text-emerald-300">✓ Tvoje správná odpověď: <strong>${q.options[q.correct]}</strong></div>
                ${tr ? `<div class="text-amber-300">💡 Fígl Tvrdýho Boba (${tr.title}): ${tr.rule}</div>` : ""}
              </div>
            `;
          }).join("")}
        </div>
      ` : ""}

      <div class="flex flex-wrap justify-center gap-3 pt-2">
        ${isExam ? `
          <button onclick="startExamForCategory('${currentSession.examCategory}')" class="px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition">
            🔄 Nová ostrá zkouška (${currentSession.examCategory})
          </button>
        ` : `
          <button onclick="startSession('adaptive')" class="px-5 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold transition">
            🔄 Další adaptivní blok
          </button>
        `}
        <button onclick="switchTab('categories')" class="px-5 py-3 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-semibold transition">
          📖 Zpět na čtení všech 792 otázek
        </button>
      </div>
    </div>
  `;
}

// ================= KATALOG FÍGLŮ =================
function renderTricksCatalog(filterText = "", categoryFilter = "ALL") {
  const tricks = getAllTricks();
  const categories = ["ALL", ...new Set(tricks.map(t => t.category))];

  const catContainer = document.getElementById("tricks-category-pills");
  catContainer.innerHTML = categories.map(cat => `
    <button
      onclick="filterTricksByCategory('${cat}')"
      class="px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${categoryFilter === cat ? "bg-amber-500 text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}"
    >
      ${cat === "ALL" ? `Všechny fígle (${tricks.length})` : cat}
    </button>
  `).join("");

  const filtered = tricks.filter(t => {
    const kws = [...(t.highlightWords || []), ...(t.questionIds || []), ...(t.keywords || [])];
    const matchCat = categoryFilter === "ALL" || t.category === categoryFilter;
    const matchText = !filterText ||
      t.title.toLowerCase().includes(filterText.toLowerCase()) ||
      t.rule.toLowerCase().includes(filterText.toLowerCase()) ||
      kws.some(k => k.toLowerCase().includes(filterText.toLowerCase()));
    return matchCat && matchText;
  });

  const grid = document.getElementById("tricks-grid");
  grid.innerHTML = filtered.map(t => {
    const qIds = t.questionIds || [];
    return `
    <div class="p-5 bg-slate-800/80 border border-slate-700/80 hover:border-amber-400/50 rounded-2xl flex flex-col justify-between transition">
      <div>
        <div class="flex items-center justify-between gap-2 mb-2">
          <span class="text-xs font-semibold text-sky-400">${t.category}</span>
          <span class="text-xs px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">${t.badge || "Fígl"}</span>
        </div>
        <h4 class="text-base font-bold text-white mb-2">💡 ${t.title}</h4>
        <p class="text-sm text-slate-200 leading-relaxed mb-4">${t.rule}</p>
      </div>
      <div class="pt-3 border-t border-slate-700/70 flex flex-wrap gap-1.5">
        ${qIds.map(id => `<span class="text-xs px-2 py-0.5 rounded bg-slate-900 text-sky-400 font-mono">SPS #${id}</span>`).join("")}
      </div>
    </div>
  `}).join("");
}

let activeTrickCat = "ALL";
window.filterTricksByCategory = function(cat) {
  activeTrickCat = cat;
  const searchVal = document.getElementById("trick-search-input")?.value || "";
  renderTricksCatalog(searchVal, activeTrickCat);
};

window.onTrickSearch = function(val) {
  renderTricksCatalog(val, activeTrickCat);
};

// ================= DETAIL KŘIVKY UČENÍ =================
function renderLearningCurveView() {
  const all = getAllQuestions(true);
  const tbody = document.getElementById("curve-questions-tbody");

  tbody.innerHTML = all.map(q => {
    const s = getQuestionStats(q.id);
    const ret = getRetentionProbability(q.id);

    const statusBadge = s.attempts === 0 && !s.impression
      ? `<span class="px-2 py-0.5 rounded bg-slate-700 text-slate-300 text-xs">Nová</span>`
      : s.level === -1 || s.impression === "wtf"
        ? `<span class="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs">Kritická / WTF</span>`
        : s.level >= 2 || s.impression === "easy"
          ? `<span class="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs">Zafixovaná (${s.intervalDays}d)</span>`
          : `<span class="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs">Učím se (${s.intervalDays}d)</span>`;

    return `
      <tr class="border-b border-slate-800 hover:bg-slate-800/50 text-sm">
        <td class="py-2.5 px-3 font-mono text-xs text-sky-400">${q.id}</td>
        <td class="py-2.5 px-3 text-xs text-slate-400">${q.topic}</td>
        <td class="py-2.5 px-3 text-slate-200 max-w-md truncate" title="${q.question}">${q.question}</td>
        <td class="py-2.5 px-3">${renderImpressionCheckboxes(q.id, false)}</td>
        <td class="py-2.5 px-3">${statusBadge}</td>
        <td class="py-2.5 px-3 font-bold text-white">${ret} %</td>
        <td class="py-2.5 px-3 text-xs text-slate-400">${s.attempts > 0 ? `${(s.avgTimeMs / 1000).toFixed(1)} s` : "–"}</td>
      </tr>
    `;
  }).join("");
}

// ================= NASTAVENÍ =================
window.toggleCategoryFilter = function(cat) {
  if (state.selectedCategories.includes(cat)) {
    if (state.selectedCategories.length > 1) {
      state.selectedCategories = state.selectedCategories.filter(c => c !== cat);
    }
  } else {
    state.selectedCategories.push(cat);
  }
  saveState();
  updateSettingsUI();
  renderDashboard();
};

window.toggleTriggerHighlight = function() {
  if (currentSession.mode === "exam") return;
  state.highlightTriggers = !state.highlightTriggers;
  saveState();
  updateSettingsUI();
  if (!document.getElementById("view-trainer").classList.contains("hidden")) {
    renderCurrentQuestion();
  }
};

window.addNewCustomTrick = function(e) {
  e.preventDefault();
  const title = document.getElementById("new-trick-title").value.trim();
  const category = document.getElementById("new-trick-category").value;
  const rule = document.getElementById("new-trick-rule").value.trim();
  const keywordsRaw = document.getElementById("new-trick-keywords").value.trim();

  if (!title || !rule) return;

  const items = keywordsRaw ? keywordsRaw.split(",").map(s => s.trim()).filter(Boolean) : [];
  state.customTricks.push({
    id: "custom-" + Date.now(),
    category,
    title,
    rule,
    questionIds: items,
    highlightWords: items,
    badge: "Vlastní fígl"
  });
  questionTrickCache.clear();
  saveState();
  e.target.reset();
  renderTricksCatalog();
};

window.resetAllProgress = function() {
  if (confirm("Opravdu chceš vynulovat celou křivku učení a začít od nuly?")) {
    state.progress = {};
    saveState();
    renderDashboard();
  }
};

window.exportProgressJSON = function() {
  const payload = {
    app: "vmp-kapitan",
    version: 1,
    exportedAt: new Date().toISOString(),
    storageKey: STORAGE_KEY,
    state
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const now = new Date();
  const pad = n => String(n).padStart(2, "0");
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}`;
  const a = document.createElement("a");
  a.href = url;
  a.download = `vmp-kapitan-postup-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

window.triggerImportProgressJSON = function() {
  const input = document.getElementById("import-progress-file");
  if (!input) return;
  input.value = "";
  input.click();
};

window.importProgressJSON = function(event) {
  const file = event && event.target && event.target.files ? event.target.files[0] : null;
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || ""));
      const incoming = parsed && typeof parsed === "object" && parsed.state && typeof parsed.state === "object"
        ? parsed.state
        : parsed;

      if (!incoming || typeof incoming !== "object" || !incoming.progress || typeof incoming.progress !== "object") {
        alert("Soubor neobsahuje platnou zálohu postupu VMP Kapitán.");
        return;
      }

      const entries = Object.values(incoming.progress);
      const taggedCount = entries.filter(p => p && p.impression).length;
      const attemptedCount = entries.filter(p => p && p.attempts > 0).length;

      const ok = confirm(
        `Nahrát zálohu ze souboru "${file.name}"?\n\n` +
        `• Záznamů v křivce učení: ${entries.length} (procvičených: ${attemptedCount})\n` +
        `• Oštítkovaných otázek (Lehká / Obtížná / WTF): ${taggedCount}\n\n` +
        `Pozor: tímto se přepíše aktuální postup v tomto prohlížeči.`
      );
      if (!ok) return;

      state = { ...structuredClone(defaultState), ...incoming };
      questionTrickCache.clear();
      saveState();
      updateSettingsUI();
      updateImpressionSummaryCounts();
      renderDashboard();
      if (typeof renderCategoriesCatalog === "function") renderCategoriesCatalog();
      if (typeof renderCurveView === "function") renderCurveView();
      if (typeof renderTricksCatalog === "function") renderTricksCatalog();

      alert(`Postup úspěšně nahrán! (Oštítkovaných otázek: ${taggedCount}, procvičených: ${attemptedCount})`);
    } catch (err) {
      alert("Nepodařilo se načíst JSON soubor: " + (err && err.message ? err.message : "neplatný formát"));
    }
  };
  reader.readAsText(file, "utf-8");
};

function updateSettingsUI() {
  ["M", "S", "C"].forEach(cat => {
    const btn = document.getElementById(`cat-btn-${cat}`);
    if (!btn) return;
    const active = state.selectedCategories.includes(cat);
    const counts = { M: 407, S: 170, C: 215 };
    btn.textContent = `Kat. ${cat} (${counts[cat]})`;
    btn.className = active
      ? "px-3 py-1.5 rounded-lg text-xs font-bold bg-sky-500 text-slate-950 shadow"
      : "px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 text-slate-400 border border-slate-700";
  });

  const hlBtn = document.getElementById("btn-toggle-highlight");
  if (hlBtn) {
    if (currentSession.mode === "exam") {
      hlBtn.textContent = "🔒 Zkouška: Nápovědy VYP";
      hlBtn.className = "px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-slate-500 border border-slate-800 cursor-not-allowed";
    } else {
      hlBtn.textContent = state.highlightTriggers ? "⚡ Nápověda spouštěčů: ZAP" : "⚡ Nápověda spouštěčů: VYP";
      hlBtn.className = state.highlightTriggers
        ? "px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/40"
        : "px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-slate-400 border border-slate-700";
    }
  }
  const syncBadge = document.getElementById("github-sync-badge");
  if (syncBadge && !isLocalDevServer()) {
    syncBadge.classList.add("hidden");
  }
}

window.addEventListener("DOMContentLoaded", () => {
  updateSettingsUI();
  updateImpressionSummaryCounts();
  renderDashboard();
});
