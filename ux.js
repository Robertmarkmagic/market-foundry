/**
 * Market Foundry — UX enhancement module
 * --------------------------------------
 * Progressive unlock helpers, numeric tone styling, chart accessibility,
 * and ambient-audio utilities. Loaded after game.js and called from it.
 *
 * Extension points:
 * - SCREEN_GATES: change when Market / Empire / Finance unlock
 * - formatToneValue(): reuse for any new KPI
 * - notifyFeatureUnlock(): toast when a milestone opens
 */
(function (global) {
  "use strict";

  /** @typedef {{day?:number,worth?:number,mission?:string,year?:number,companyCash?:number,feature?:string,cumulativeProfitM?:number}} ScreenGate */

  /** Progressive screen gates (Guided Mode). Expert Mode bypasses these. */
  const SCREEN_GATES = {
    market: { day: 8, worth: 108000, mission: "save-nova", year: 2, cumulativeProfitM: 1 },
    trading: { day: 8, worth: 108000, mission: "save-nova", year: 2, cumulativeProfitM: 1 },
    portfolio: { day: 8, worth: 108000, mission: "save-nova", year: 2, cumulativeProfitM: 1 },
    empire: { day: 25, worth: 120000, mission: "unlock-market", year: 2, cumulativeProfitM: 1 },
    finance: { day: 40, worth: 130000, mission: "supply-chain", year: 2, companyCash: 55, cumulativeProfitM: 1 },
    options: { feature: "options" },
    deals: { feature: "ma" }
  };

  const SCREEN_LABELS = {
    market: "Market",
    trading: "Trading",
    portfolio: "Portfolio",
    empire: "Empire",
    finance: "Finance",
    options: "Options Market",
    deals: "Deals"
  };

  const RAIL_MAP = [
    { href: "#dashboard", screen: null },
    { href: "#market", screen: "market" },
    { href: "#trading", screen: "trading" },
    { href: "#portfolio-section", screen: "portfolio" },
    { href: "#operations", screen: null },
    { href: "#empire", screen: "empire" },
    { href: "#finance", screen: "finance" },
    { href: "#deals", screen: "deals" }
  ];

  function campaignYear(day) {
    return Math.floor((day - 1) / 240) + 1;
  }

  function gateOpen(gate, ctx) {
    if (!gate) return true;
    if (gate.feature && ctx.featureUnlocked(gate.feature)) return true;
    if (gate.day != null && ctx.day >= gate.day) return true;
    if (gate.worth != null && ctx.worth >= gate.worth) return true;
    if (gate.year != null && ctx.year >= gate.year) return true;
    if (gate.companyCash != null && ctx.companyCash >= gate.companyCash) return true;
    if (gate.cumulativeProfitM != null && ctx.cumulativeProfitM >= gate.cumulativeProfitM) return true;
    if (gate.mission && ctx.completedMissions.includes(gate.mission)) return true;
    return false;
  }

  function unlockHint(gate, ctx) {
    if (!gate) return "Available";
    if (gate.feature) {
      const milestone = (ctx.milestones || []).find((item) => item.id === gate.feature);
      if (milestone) return `Unlock at ${ctx.money.format(milestone.worth)} or day ${milestone.day}`;
      return "Complete earlier milestones first";
    }
    const parts = [];
    if (gate.mission) parts.push(`finish “${gate.mission}”`);
    if (gate.day != null) parts.push(`day ${gate.day}`);
    if (gate.worth != null) parts.push(ctx.money.format(gate.worth));
    if (gate.year != null) parts.push(`year ${gate.year}`);
    if (gate.companyCash != null) parts.push(`$${gate.companyCash}m company cash`);
    if (gate.cumulativeProfitM != null) parts.push(`$${gate.cumulativeProfitM}m lifetime profit`);
    return `Unlocks when you ${parts.join(" or ")}`;
  }

  /**
   * @returns {boolean}
   */
  function isScreenUnlocked(screen, ctx) {
    if (ctx.expert) return true;
    const gate = SCREEN_GATES[screen];
    return gateOpen(gate, ctx);
  }

  /**
   * Tone class for signed numbers: up / down / warn / neutral.
   */
  function toneClass(value, { warnBelow, warnAbove, invert } = {}) {
    const n = Number(value);
    if (!Number.isFinite(n)) return "neutral";
    if (warnBelow != null && n < warnBelow) return "warn";
    if (warnAbove != null && n > warnAbove) return "warn";
    if (Math.abs(n) < 1e-9) return "neutral";
    const positive = invert ? n < 0 : n > 0;
    return positive ? "up" : "down";
  }

  function trendArrow(delta) {
    const n = Number(delta);
    if (!Number.isFinite(n) || Math.abs(n) < 1e-9) return `<span class="trend-arrow neutral" aria-hidden="true">→</span>`;
    if (n > 0) return `<span class="trend-arrow up" aria-hidden="true">▲</span>`;
    return `<span class="trend-arrow down" aria-hidden="true">▼</span>`;
  }

  function formatToneValue(label, display, numeric, options = {}) {
    const tone = toneClass(numeric, options);
    const arrow = options.showTrend === false ? "" : trendArrow(options.delta != null ? options.delta : numeric);
    const tip = options.tip ? ` data-tip="${escapeHtml(options.tip)}" title="${escapeHtml(options.tip)}"` : "";
    return `<div class="has-tip tone-metric ${tone}"${tip} tabindex="0"><span>${escapeHtml(label)}</span><strong class="${tone}">${arrow}${display}</strong></div>`;
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char])
    );
  }

  function ensureUnlockToastHost() {
    let host = document.querySelector("#unlock-toast-host");
    if (host) return host;
    host = document.createElement("div");
    host.id = "unlock-toast-host";
    host.className = "unlock-toast-host";
    host.setAttribute("aria-live", "polite");
    document.body.appendChild(host);
    return host;
  }

  function notifyFeatureUnlock(title, detail) {
    const host = ensureUnlockToastHost();
    const toast = document.createElement("div");
    toast.className = "unlock-toast";
    toast.innerHTML = `<strong>Unlocked: ${escapeHtml(title)}</strong><span>${escapeHtml(detail)}</span>`;
    host.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add("show"));
    setTimeout(() => {
      toast.classList.remove("show");
      setTimeout(() => toast.remove(), 350);
    }, 4200);
  }

  function renderCommandRailLocks(ctx) {
    RAIL_MAP.forEach(({ href, screen }) => {
      const link = document.querySelector(`.command-rail a[href="${href}"]`);
      if (!link) return;
      const open = !screen || isScreenUnlocked(screen, ctx);
      link.classList.toggle("rail-locked", !open);
      link.setAttribute("aria-disabled", open ? "false" : "true");
      const label = SCREEN_LABELS[screen] || link.querySelector("span")?.textContent || "Section";
      if (!open) {
        link.setAttribute("aria-label", `${label} locked. ${unlockHint(SCREEN_GATES[screen], ctx)}`);
        link.title = unlockHint(SCREEN_GATES[screen], ctx);
        if (!link.querySelector(".lock-badge")) {
          const badge = document.createElement("i");
          badge.className = "lock-badge";
          badge.setAttribute("aria-hidden", "true");
          badge.textContent = "🔒";
          link.appendChild(badge);
        }
      } else {
        link.setAttribute("aria-label", `Go to ${label}`);
        link.removeAttribute("title");
        link.querySelector(".lock-badge")?.remove();
      }
    });
  }

  function renderChartTable(company) {
    const table = document.querySelector("#chart-table");
    if (!table || !company?.history?.length) return;
    const data = company.history;
    const start = Math.max(0, data.length - 30);
    const slice = data.slice(start);
    const rows = slice
      .map((price, index) => {
        const dayIndex = start + index + 1;
        const prev = index > 0 ? slice[index - 1] : price;
        const change = price - prev;
        const tone = toneClass(change);
        return `<tr><th scope="row">Day ${dayIndex}</th><td class="${tone}">${price.toFixed(2)}</td><td class="${tone}">${change >= 0 ? "+" : ""}${change.toFixed(2)}</td></tr>`;
      })
      .join("");
    table.innerHTML = `<caption>Price history for ${escapeHtml(company.name)} (${escapeHtml(company.ticker)})</caption><thead><tr><th scope="col">Day</th><th scope="col">Price</th><th scope="col">Change</th></tr></thead><tbody>${rows}</tbody>`;
  }

  function setChartMode(tableMode) {
    const canvas = document.querySelector("#chart");
    const tableWrap = document.querySelector("#chart-table-wrap");
    const toggle = document.querySelector("#chart-mode-toggle");
    if (!canvas || !tableWrap || !toggle) return;
    canvas.classList.toggle("hidden", tableMode);
    tableWrap.classList.toggle("hidden", !tableMode);
    toggle.setAttribute("aria-pressed", tableMode ? "true" : "false");
    toggle.textContent = tableMode ? "Show chart" : "Show table";
  }

  function flashDecisionFeedback(element, text, good) {
    if (!element) return;
    element.textContent = text;
    element.classList.remove("flash-feedback", "up", "down", "warn");
    void element.offsetWidth;
    element.classList.add("flash-feedback", good ? "up" : "warn");
  }

  /** Richer ambient bed: soft pads + sparse tick pulses (Web Audio only). */
  function createAmbientBed(ctx) {
    const master = ctx.createGain();
    master.gain.value = 0.0001;
    master.connect(ctx.destination);

    const pad = ctx.createOscillator();
    const pad2 = ctx.createOscillator();
    const padGain = ctx.createGain();
    pad.type = "sine";
    pad2.type = "triangle";
    pad.frequency.value = 110;
    pad2.frequency.value = 164.5;
    padGain.gain.value = 0.35;
    pad.connect(padGain);
    pad2.connect(padGain);
    padGain.connect(master);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.07;
    lfoGain.gain.value = 0.004;
    lfo.connect(lfoGain);
    lfoGain.connect(master.gain);

    pad.start();
    pad2.start();
    lfo.start();
    master.gain.exponentialRampToValueAtTime(0.018, ctx.currentTime + 1.2);

    let tickTimer = null;
    const scheduleTick = () => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "square";
      osc.frequency.value = 880 + Math.random() * 220;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.008, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
      osc.connect(g).connect(master);
      osc.start(now);
      osc.stop(now + 0.06);
      tickTimer = setTimeout(scheduleTick, 1800 + Math.random() * 2200);
    };
    scheduleTick();

    return {
      stop() {
        clearTimeout(tickTimer);
        master.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.2);
        try {
          pad.stop(ctx.currentTime + 0.25);
          pad2.stop(ctx.currentTime + 0.25);
          lfo.stop(ctx.currentTime + 0.25);
        } catch (_) {
          /* already stopped */
        }
      }
    };
  }

  function playTone(ctx, { freq, length, type = "square", peak = 0.07, glide }) {
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (glide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, glide), now + length);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + length + 0.03);
  }

  /** Expanded cue map: kaching / click / error / day / unlock */
  function playEnhancedCue(ctx, type) {
    if (type === "kaching" || type === "buy" || type === "win") {
      playTone(ctx, { freq: 880, length: 0.07, peak: 0.06, glide: 1320 });
      setTimeout(() => playTone(ctx, { freq: 1320, length: 0.09, peak: 0.05, type: "triangle" }), 45);
      return;
    }
    if (type === "click") {
      playTone(ctx, { freq: 540, length: 0.03, peak: 0.035, type: "triangle" });
      return;
    }
    if (type === "error") {
      playTone(ctx, { freq: 180, length: 0.14, peak: 0.05, type: "sawtooth", glide: 90 });
      return;
    }
    if (type === "unlock") {
      playTone(ctx, { freq: 520, length: 0.08, peak: 0.05, glide: 780 });
      setTimeout(() => playTone(ctx, { freq: 780, length: 0.12, peak: 0.045, type: "triangle", glide: 1040 }), 70);
      return;
    }
    if (type === "day") {
      playTone(ctx, { freq: 420, length: 0.05, peak: 0.04, type: "sine" });
      return;
    }
    if (type === "sell" || type === "order") {
      playTone(ctx, { freq: type === "sell" ? 360 : 660, length: 0.07, peak: 0.05, glide: type === "sell" ? 240 : 820 });
      return;
    }
    playTone(ctx, { freq: 520, length: 0.035, peak: 0.04 });
  }

  global.MarketFoundryUX = {
    SCREEN_GATES,
    SCREEN_LABELS,
    campaignYear,
    isScreenUnlocked,
    unlockHint,
    toneClass,
    trendArrow,
    formatToneValue,
    notifyFeatureUnlock,
    renderCommandRailLocks,
    renderChartTable,
    setChartMode,
    flashDecisionFeedback,
    createAmbientBed,
    playEnhancedCue
  };
})(window);
