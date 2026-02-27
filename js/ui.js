import { BUTTON_DEFS } from "./config.js";
import { EvolutionEngine } from "./engine.js";

/**
 * UIManager — Rendering, Animations & Visual Feedback
 *
 * Handles: DOM rendering, proximity illumination, radial fitness
 * indicators (SVG rings), DNA panel visualization, particle system,
 * and all micro-interactions.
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

    this._setupParticleSystem();
    this._setupDNAHelix();
    this._setupDNAPanelToggle();
    this._setupProximityIllumination();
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
      const chromo = chromosomes[def.id];
      const btn = document.createElement("button");

      btn.id = def.id;
      btn.className = "calc-btn";
      btn.dataset.type = def.type;
      btn.dataset.value = def.value;
      btn.textContent = def.label;
      btn.setAttribute("aria-label", `Botón ${def.label}`);

      // Radial fitness indicator SVG
      const ring = this._createFitnessRing(def.id);
      btn.appendChild(ring);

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

  /**
   * Create an SVG ring that visualizes a button's fitness ratio
   * as a circular progress indicator.
   */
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

    // Background circle
    const bgCircle = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "circle",
    );
    bgCircle.classList.add("fitness-ring-bg");
    bgCircle.setAttribute("cx", size / 2);
    bgCircle.setAttribute("cy", size / 2);
    bgCircle.setAttribute("r", radius);

    // Progress circle
    const fillCircle = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "circle",
    );
    fillCircle.classList.add("fitness-ring-fill");
    fillCircle.setAttribute("cx", size / 2);
    fillCircle.setAttribute("cy", size / 2);
    fillCircle.setAttribute("r", radius);
    fillCircle.setAttribute("stroke-dasharray", circumference);
    fillCircle.setAttribute("stroke-dashoffset", circumference); // starts empty
    fillCircle.id = `ring-fill-${btnId}`;

    svg.appendChild(bgCircle);
    svg.appendChild(fillCircle);
    return svg;
  }

  /**
   * Update all button positions/sizes and their fitness ring indicators.
   */
  updateButtonStyles(chromosomes) {
    const maxFitness = EvolutionEngine.getMaxFitness(chromosomes);

    BUTTON_DEFS.forEach((def) => {
      const btn = document.getElementById(def.id);
      const chromo = chromosomes[def.id];
      if (!btn || !chromo) return;

      // Position & size genes
      btn.style.left = `${chromo.posX}px`;
      btn.style.top = `${chromo.posY}px`;
      btn.style.width = `${chromo.width * chromo.scale}px`;
      btn.style.height = `${chromo.height * chromo.scale}px`;
      btn.style.fontSize = `${chromo.fontSize}px`;
      btn.style.padding = `${chromo.padding}px`;

      // High fitness glow ring
      if (maxFitness > 0 && chromo.fitness >= maxFitness * 0.7) {
        btn.classList.add("high-fitness");
      } else {
        btn.classList.remove("high-fitness");
      }

      // Update radial fitness indicator
      this._updateFitnessRing(def.id, chromo.fitness, maxFitness);
    });
  }

  /**
   * Update the SVG radial fitness ring for a specific button.
   */
  _updateFitnessRing(btnId, fitness, maxFitness) {
    const ring = document.getElementById(`ring-${btnId}`);
    const fillCircle = document.getElementById(`ring-fill-${btnId}`);
    if (!ring || !fillCircle) return;

    const ratio = maxFitness > 0 ? fitness / maxFitness : 0;
    const circumference = 2 * Math.PI * 6; // radius = 6
    const offset = circumference * (1 - ratio);

    fillCircle.setAttribute("stroke-dashoffset", offset);

    // Only show ring if button has some fitness
    if (fitness > 0) {
      ring.classList.add("visible");
    } else {
      ring.classList.remove("visible");
    }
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
    const opBtns = document.querySelectorAll(
      '.calc-btn[data-type="operator"], .calc-btn[data-value="/"]',
    );
    opBtns.forEach((btn) => {
      btn.classList.add("mutation-failed");
      setTimeout(() => btn.classList.remove("mutation-failed"), 800);
    });
    this.showNotification("⚠️ Mutación fallida — División por cero");
  }

  // ────────────────────────────────────────────────────────────
  // PROXIMITY ILLUMINATION
  // ────────────────────────────────────────────────────────────

  /**
   * Tracks mouse position over the button container and sets
   * CSS custom properties on nearby buttons to create a
   * "living light" effect — buttons near the cursor glow subtly.
   */
  _setupProximityIllumination() {
    const container = this.elements.buttonContainer;
    if (!container) return;

    container.addEventListener("pointermove", (e) => {
      const rect = container.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const buttons = container.querySelectorAll(".calc-btn");
      buttons.forEach((btn) => {
        const btnRect = btn.getBoundingClientRect();
        const btnCenterX = btnRect.left + btnRect.width / 2 - rect.left;
        const btnCenterY = btnRect.top + btnRect.height / 2 - rect.top;

        const dx = mouseX - btnCenterX;
        const dy = mouseY - btnCenterY;
        const distance = Math.sqrt(dx * dx + dy * dy);

        // Proximity range: 0–180px
        const maxRange = 180;
        const glow = Math.max(0, 1 - distance / maxRange);

        // Set CSS custom properties for this button
        const localX = e.clientX - btnRect.left;
        const localY = e.clientY - btnRect.top;

        btn.style.setProperty("--mouse-x", `${localX}px`);
        btn.style.setProperty("--mouse-y", `${localY}px`);
        btn.style.setProperty("--proximity-glow", glow.toFixed(3));
      });
    });

    container.addEventListener("pointerleave", () => {
      const buttons = container.querySelectorAll(".calc-btn");
      buttons.forEach((btn) => {
        btn.style.setProperty("--proximity-glow", "0");
      });
    });
  }

  // ────────────────────────────────────────────────────────────
  // DNA PANEL — Live Chromosome Visualization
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
   * Render the full DNA panel with a card for each chromosome
   * showing its label, fitness bar, and gene tags.
   */
  renderDNAPanel(chromosomes) {
    const body = this.elements.dnaPanelBody;
    if (!body) return;

    const maxFitness = EvolutionEngine.getMaxFitness(chromosomes);

    // Sort by fitness descending
    const sorted = Object.values(chromosomes).sort(
      (a, b) => b.fitness - a.fitness,
    );

    body.innerHTML = sorted
      .map((c) => {
        const fitnessPct = maxFitness > 0 ? (c.fitness / maxFitness) * 100 : 0;
        const avgReaction =
          c.reactionSamples > 0
            ? Math.round(c.totalReactionTime / c.reactionSamples)
            : "—";

        return `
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
      })
      .join("");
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
    const calcEl = document.querySelector(".calculator");
    if (!calcEl) return;

    const calcRect = calcEl.getBoundingClientRect();
    const cx = calcRect.left + calcRect.width / 2;
    const cy = calcRect.top + calcRect.height / 2;

    for (let i = 0; i < 35; i++) {
      const angle = (Math.PI * 2 * i) / 35 + Math.random() * 0.3;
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
      p.vy += 0.015; // subtle gravity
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
