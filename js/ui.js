import { BUTTON_DEFS } from "./config.js";
import { EvolutionEngine } from "./engine.js";

/**
 * UIManager — Rendering, Animations & Visual Feedback
 *
 * Handles: DOM rendering, rAF-throttled proximity illumination,
 * radial fitness indicators (SVG), DNA panel with lineage sparkline,
 * particle system, and all micro-interactions.
 */
export class UIManager {
  constructor() {
    this.elements = {
      displayResult: document.getElementById("displayResult"),
      displayExpression: document.getElementById("displayExpression"),
      buttonContainer: document.getElementById("buttonContainer"),
      progressFill: document.getElementById("progressFill"),
      progressCount: document.getElementById("progressCount"),
      statGeneration: document.getElementById("statGeneration"),
      statClicks: document.getElementById("statClicks"),
      statMaxFitness: document.getElementById("statMaxFitness"),
      evoNotification: document.getElementById("evoNotification"),
      evoNotificationText: document.getElementById("evoNotificationText"),
      dnaPanel: document.getElementById("dnaPanel"),
      dnaPanelHeader: document.getElementById("dnaPanelHeader"),
      dnaPanelBody: document.getElementById("dnaPanelBody"),
    };

    this.particles = [];
    this.particleCtx = null;

    // ── Device capability detection ──
    this._isTouchDevice = window.matchMedia("(hover: none)").matches;
    this._prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    // Proximity illumination state (rAF-throttled, desktop only)
    this._proximityRAF = null;
    this._lastPointerEvent = null;

    this._setupParticleSystem();
    this._setupDNAHelix();
    this._setupDNAPanelToggle();

    // Skip proximity illumination on touch devices (no hover cursor)
    if (!this._isTouchDevice) {
      this._setupProximityIllumination();
    }
  }

  // ────────────────────────────────────────────────────────────
  // CALCULATOR DISPLAY
  // ────────────────────────────────────────────────────────────

  renderCalculatorDisplay(calcState) {
    this.elements.displayResult.textContent = calcState.currentInput || "0";
    this.elements.displayExpression.textContent =
      calcState.expression || "\u00A0";

    if (calcState.expression.includes("Mutación fallida")) {
      this.elements.displayResult.classList.add("error");
    } else {
      this.elements.displayResult.classList.remove("error");
    }
  }

  renderStats(generation, totalInteractions, maxFitness) {
    this.elements.statGeneration.textContent = generation;
    this.elements.statClicks.textContent = totalInteractions;
    this.elements.statMaxFitness.textContent = maxFitness.toFixed(2);
  }

  renderProgress(progress, max) {
    const pct = (progress / max) * 100;
    this.elements.progressFill.style.width = `${pct}%`;
    this.elements.progressCount.textContent = `${progress}/${max}`;
  }

  showNotification(text) {
    this.elements.evoNotificationText.textContent = text;
    this.elements.evoNotification.classList.add("visible");
    setTimeout(
      () => this.elements.evoNotification.classList.remove("visible"),
      3500,
    );
  }

  // ────────────────────────────────────────────────────────────
  // BUTTON RENDERING — With Radial Fitness Indicators
  // ────────────────────────────────────────────────────────────

  createButtons(chromosomes, onHoverCb, onClickCb) {
    this.elements.buttonContainer.innerHTML = "";

    BUTTON_DEFS.forEach((def) => {
      const btn = document.createElement("button");

      btn.id = def.id;
      btn.className = "calc-btn";
      btn.dataset.type = def.type;
      btn.dataset.value = def.value;
      btn.textContent = def.label;
      btn.setAttribute("aria-label", `Botón ${def.label}`);

      // Radial fitness indicator SVG
      btn.appendChild(this._createFitnessRing(def.id));

      // Events
      btn.addEventListener("pointerenter", () => onHoverCb(def.id));
      btn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        onClickCb(def.id);
      });

      this.elements.buttonContainer.appendChild(btn);
    });

    this.updateButtonStyles(chromosomes);
  }

  /** Create an SVG ring that visualizes fitness as a circular progress. */
  _createFitnessRing(btnId) {
    const size = 18;
    const radius = 6;
    const circumference = 2 * Math.PI * radius;

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.classList.add("fitness-ring");
    svg.setAttribute("width", size);
    svg.setAttribute("height", size);
    svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
    svg.id = `ring-${btnId}`;

    const bgCircle = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "circle",
    );
    bgCircle.classList.add("fitness-ring-bg");
    bgCircle.setAttribute("cx", size / 2);
    bgCircle.setAttribute("cy", size / 2);
    bgCircle.setAttribute("r", radius);

    const fillCircle = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "circle",
    );
    fillCircle.classList.add("fitness-ring-fill");
    fillCircle.setAttribute("cx", size / 2);
    fillCircle.setAttribute("cy", size / 2);
    fillCircle.setAttribute("r", radius);
    fillCircle.setAttribute("stroke-dasharray", circumference);
    fillCircle.setAttribute("stroke-dashoffset", circumference);
    fillCircle.id = `ring-fill-${btnId}`;

    svg.appendChild(bgCircle);
    svg.appendChild(fillCircle);
    return svg;
  }

  /** Update all button positions/sizes and their fitness ring indicators. */
  updateButtonStyles(chromosomes) {
    const maxFitness = EvolutionEngine.getMaxFitness(chromosomes);

    BUTTON_DEFS.forEach((def) => {
      const btn = document.getElementById(def.id);
      const chromo = chromosomes[def.id];
      if (!btn || !chromo) return;

      btn.style.left = `${chromo.posX}px`;
      btn.style.top = `${chromo.posY}px`;
      btn.style.width = `${chromo.width * chromo.scale}px`;
      btn.style.height = `${chromo.height * chromo.scale}px`;
      btn.style.fontSize = `${chromo.fontSize}px`;
      btn.style.padding = `${chromo.padding}px`;

      if (maxFitness > 0 && chromo.fitness >= maxFitness * 0.7) {
        btn.classList.add("high-fitness");
      } else {
        btn.classList.remove("high-fitness");
      }

      this._updateFitnessRing(def.id, chromo.fitness, maxFitness);
    });
  }

  _updateFitnessRing(btnId, fitness, maxFitness) {
    const fillCircle = document.getElementById(`ring-fill-${btnId}`);
    const ring = document.getElementById(`ring-${btnId}`);
    if (!ring || !fillCircle) return;

    const ratio = maxFitness > 0 ? fitness / maxFitness : 0;
    const circumference = 2 * Math.PI * 6;
    fillCircle.setAttribute("stroke-dashoffset", circumference * (1 - ratio));

    ring.classList.toggle("visible", fitness > 0);
  }

  // ────────────────────────────────────────────────────────────
  // ANIMATIONS
  // ────────────────────────────────────────────────────────────

  triggerEvolutionAnimation() {
    document.querySelectorAll(".calc-btn").forEach((btn) => {
      btn.classList.add("evolving");
      setTimeout(() => btn.classList.remove("evolving"), 1200);
    });
  }

  triggerMutationFailedAnimation() {
    document
      .querySelectorAll(
        '.calc-btn[data-type="operator"], .calc-btn[data-value="/"]',
      )
      .forEach((btn) => {
        btn.classList.add("mutation-failed");
        setTimeout(() => btn.classList.remove("mutation-failed"), 800);
      });
    this.showNotification("⚠️ Mutación fallida — División por cero");
  }

  // ────────────────────────────────────────────────────────────
  // PROXIMITY ILLUMINATION  — rAF-throttled
  // ────────────────────────────────────────────────────────────

  /**
   * Tracks pointer position over the button container.
   * Uses requestAnimationFrame to throttle DOM reads/writes,
   * preventing main-thread saturation when the engine is also
   * computing fitness and collision resolution.
   */
  _setupProximityIllumination() {
    const container = this.elements.buttonContainer;
    if (!container) return;

    // Cache button list (refreshed on createButtons via innerHTML)
    let cachedButtons = null;

    container.addEventListener("pointermove", (e) => {
      // Store the latest event; only the most recent frame matters
      this._lastPointerEvent = e;

      // Schedule a rAF update if one isn't already pending
      if (!this._proximityRAF) {
        this._proximityRAF = requestAnimationFrame(() => {
          this._applyProximityGlow(container, cachedButtons);
          this._proximityRAF = null;
        });
      }
    });

    container.addEventListener("pointerleave", () => {
      // Cancel any pending frame
      if (this._proximityRAF) {
        cancelAnimationFrame(this._proximityRAF);
        this._proximityRAF = null;
      }
      this._lastPointerEvent = null;

      // Reset all glow
      if (!cachedButtons)
        cachedButtons = container.querySelectorAll(".calc-btn");
      cachedButtons.forEach((btn) => {
        btn.style.setProperty("--proximity-glow", "0");
      });
    });

    // Observe container mutations to refresh button cache
    const observer = new MutationObserver(() => {
      cachedButtons = null;
    });
    observer.observe(container, { childList: true });
  }

  /**
   * Runs inside a rAF callback — reads pointer position once,
   * then batch-writes CSS custom properties to each button.
   */
  _applyProximityGlow(container, cachedButtons) {
    const e = this._lastPointerEvent;
    if (!e) return;

    if (!cachedButtons) cachedButtons = container.querySelectorAll(".calc-btn");

    const rect = container.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    const maxRange = 180;

    cachedButtons.forEach((btn) => {
      const btnRect = btn.getBoundingClientRect();
      const btnCX = btnRect.left + btnRect.width / 2 - rect.left;
      const btnCY = btnRect.top + btnRect.height / 2 - rect.top;

      const dx = mouseX - btnCX;
      const dy = mouseY - btnCY;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const glow = Math.max(0, 1 - distance / maxRange);

      const localX = e.clientX - btnRect.left;
      const localY = e.clientY - btnRect.top;

      btn.style.setProperty("--mouse-x", `${localX}px`);
      btn.style.setProperty("--mouse-y", `${localY}px`);
      btn.style.setProperty("--proximity-glow", glow.toFixed(3));
    });
  }

  // ────────────────────────────────────────────────────────────
  // DNA PANEL — Chromosome Cards + Lineage Sparkline
  // ────────────────────────────────────────────────────────────

  _setupDNAPanelToggle() {
    const header = this.elements.dnaPanelHeader;
    const panel = this.elements.dnaPanel;
    if (!header || !panel) return;

    header.addEventListener("click", () => {
      panel.classList.toggle("collapsed");
    });
  }

  /**
   * Render the DNA panel with:
   *   1. A lineage sparkline chart (Canvas) showing fitness over generations
   *   2. Chromosome cards sorted by fitness
   */
  renderDNAPanel(chromosomes, mutationHistory = []) {
    const body = this.elements.dnaPanelBody;
    if (!body) return;

    const maxFitness = EvolutionEngine.getMaxFitness(chromosomes);

    // Build HTML
    let html = "";

    // ── Lineage Sparkline Section ──
    if (mutationHistory.length > 1) {
      html += `
        <div class="lineage-section">
          <div class="lineage-header">
            <span class="lineage-title">📈 Linaje Evolutivo</span>
            <span class="lineage-gens">${mutationHistory.length} generaciones</span>
          </div>
          <canvas id="lineageSparkline" class="lineage-canvas" width="172" height="60"></canvas>
          <div class="lineage-legend">
            <span class="lineage-legend-item">
              <span class="lineage-dot lineage-dot-max"></span> Max
            </span>
            <span class="lineage-legend-item">
              <span class="lineage-dot lineage-dot-avg"></span> Promedio
            </span>
          </div>
        </div>
      `;
    }

    // ── Top Performer Banner ──
    if (mutationHistory.length > 0) {
      const latest = mutationHistory[mutationHistory.length - 1];
      const champion = latest.top5[0];
      if (champion) {
        html += `
          <div class="lineage-champion">
            <span class="lineage-champion-icon">👑</span>
            <div class="lineage-champion-info">
              <span class="lineage-champion-label">${champion.label}</span>
              <span class="lineage-champion-desc">Campeón · ${champion.clicks} clicks</span>
            </div>
            <span class="lineage-champion-fitness">${champion.fitness}</span>
          </div>
        `;
      }
    }

    // ── Recent Mutations Log ──
    if (mutationHistory.length > 1) {
      const recentMutations = mutationHistory.slice(-5).reverse();
      html += `<div class="lineage-log-title">🧬 Mutaciones recientes</div>`;
      recentMutations.forEach((snap) => {
        const time = new Date(snap.timestamp);
        const timeStr = time.toLocaleTimeString("es-MX", {
          hour: "2-digit",
          minute: "2-digit",
        });
        const topLabel = snap.top5[0]?.label || "—";
        html += `
          <div class="lineage-log-entry">
            <span class="lineage-log-gen">G${snap.generation}</span>
            <span class="lineage-log-detail">👑 ${topLabel} · ⌀ ${snap.avgFitness}</span>
            <span class="lineage-log-time">${timeStr}</span>
          </div>
        `;
      });
    }

    // ── Separator ──
    html += '<div class="dna-separator"></div>';

    // ── Chromosome Cards ──
    const sorted = Object.values(chromosomes).sort(
      (a, b) => b.fitness - a.fitness,
    );
    sorted.forEach((c) => {
      const fitnessPct = maxFitness > 0 ? (c.fitness / maxFitness) * 100 : 0;
      const avgReaction =
        c.reactionSamples > 0
          ? Math.round(c.totalReactionTime / c.reactionSamples)
          : "—";

      html += `
        <div class="dna-chromo-card" data-chromo-id="${c.id}">
          <div class="dna-chromo-header">
            <span class="dna-chromo-label">${c.label}</span>
            <span class="dna-chromo-fitness">${c.fitness.toFixed(1)}</span>
          </div>
          <div class="dna-chromo-bar">
            <div class="dna-chromo-bar-fill" style="width: ${fitnessPct}%"></div>
          </div>
          <div class="dna-chromo-genes">
            <span class="dna-gene-tag">🖱 <span>${c.clicks}</span></span>
            <span class="dna-gene-tag">⚡ <span>${avgReaction}ms</span></span>
            <span class="dna-gene-tag">⬡ <span>${c.scale.toFixed(2)}x</span></span>
          </div>
        </div>
      `;
    });

    body.innerHTML = html;

    // Draw sparkline after DOM update
    if (mutationHistory.length > 1) {
      requestAnimationFrame(() => this._drawLineageSparkline(mutationHistory));
    }
  }

  /**
   * Draw a mini sparkline chart on Canvas showing:
   *   - Max fitness per generation (cyan line)
   *   - Average fitness per generation (magenta line, dashed)
   *   - Filled area under max line
   */
  _drawLineageSparkline(history) {
    const canvas = document.getElementById("lineageSparkline");
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    const pad = { top: 4, right: 4, bottom: 4, left: 4 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    ctx.clearRect(0, 0, W, H);

    const maxVals = history.map((h) => h.maxFitness);
    const avgVals = history.map((h) => h.avgFitness);
    const globalMax = Math.max(...maxVals, 1);
    const n = history.length;

    // Helper: data index → canvas coordinates
    const toX = (i) => pad.left + (i / Math.max(n - 1, 1)) * plotW;
    const toY = (v) => pad.top + plotH - (v / globalMax) * plotH;

    // ── Filled area under max fitness ──
    ctx.beginPath();
    ctx.moveTo(toX(0), H);
    maxVals.forEach((v, i) => ctx.lineTo(toX(i), toY(v)));
    ctx.lineTo(toX(n - 1), H);
    ctx.closePath();
    const gradient = ctx.createLinearGradient(0, 0, 0, H);
    gradient.addColorStop(0, "rgba(0, 229, 255, 0.15)");
    gradient.addColorStop(1, "rgba(0, 229, 255, 0.01)");
    ctx.fillStyle = gradient;
    ctx.fill();

    // ── Average fitness line (dashed, magenta) ──
    ctx.beginPath();
    ctx.setLineDash([3, 3]);
    avgVals.forEach((v, i) => {
      if (i === 0) ctx.moveTo(toX(i), toY(v));
      else ctx.lineTo(toX(i), toY(v));
    });
    ctx.strokeStyle = "rgba(224, 64, 251, 0.5)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.setLineDash([]);

    // ── Max fitness line (solid, cyan) ──
    ctx.beginPath();
    maxVals.forEach((v, i) => {
      if (i === 0) ctx.moveTo(toX(i), toY(v));
      else ctx.lineTo(toX(i), toY(v));
    });
    ctx.strokeStyle = "#00e5ff";
    ctx.lineWidth = 1.5;
    ctx.lineJoin = "round";
    ctx.stroke();

    // ── Dot on latest generation ──
    const lastX = toX(n - 1);
    const lastY = toY(maxVals[n - 1]);
    ctx.beginPath();
    ctx.arc(lastX, lastY, 3, 0, Math.PI * 2);
    ctx.fillStyle = "#00e5ff";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(lastX, lastY, 5, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(0, 229, 255, 0.3)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // ────────────────────────────────────────────────────────────
  // PARTICLE SYSTEM
  // ────────────────────────────────────────────────────────────

  _setupParticleSystem() {
    const canvas = document.getElementById("particleCanvas");
    if (!canvas) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    this.particleCtx = canvas.getContext("2d");

    window.addEventListener("resize", () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    });

    this._animateParticles();
  }

  emitEvolutionParticles() {
    // Skip particles entirely if user prefers reduced motion
    if (this._prefersReducedMotion) return;

    const calcEl = document.querySelector(".calculator");
    if (!calcEl) return;

    const calcRect = calcEl.getBoundingClientRect();
    const cx = calcRect.left + calcRect.width / 2;
    const cy = calcRect.top + calcRect.height / 2;

    // Reduce particle count on touch devices (GPU budget)
    const count = this._isTouchDevice ? 12 : 35;

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const speed = 1.5 + Math.random() * 3;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1.0,
        decay: 0.006 + Math.random() * 0.012,
        size: 2 + Math.random() * 3,
        hue: Math.random() > 0.5 ? 187 : 291,
      });
    }
  }

  _animateParticles() {
    if (!this.particleCtx) return;
    const ctx = this.particleCtx;
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    this.particles = this.particles.filter((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.015;
      p.life -= p.decay;
      if (p.life <= 0) return false;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${p.hue}, 100%, 65%, ${p.life * 0.5})`;
      ctx.fill();
      return true;
    });

    requestAnimationFrame(() => this._animateParticles());
  }

  // ────────────────────────────────────────────────────────────
  // DNA HELIX BACKGROUND
  // ────────────────────────────────────────────────────────────

  _setupDNAHelix() {
    const container = document.getElementById("dnaHelix");
    if (!container) return;

    for (let i = 0; i < 40; i++) {
      const strand = document.createElement("div");
      strand.className = "dna-strand";
      strand.style.top = `${i * 2.5}%`;
      strand.style.animationDelay = `${i * 0.2}s`;
      strand.style.background =
        i % 2 === 0 ? "var(--accent-cyan)" : "var(--accent-magenta)";
      container.appendChild(strand);
    }
  }
}
