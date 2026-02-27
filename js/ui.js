import { BUTTON_DEFS } from "./config.js";
import { EvolutionEngine } from "./engine.js";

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
    };
    this.particles = [];
    this.particleCtx = null;
    this.setupParticleSystem();
    this.setupDNAHelix();
  }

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
      3000,
    );
  }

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

      btn.addEventListener("pointerenter", () => onHoverCb(def.id));
      btn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        onClickCb(def.id);
      });

      this.elements.buttonContainer.appendChild(btn);
    });

    this.updateButtonStyles(chromosomes);
  }

  updateButtonStyles(chromosomes) {
    const maxFitness = EvolutionEngine.getMaxFitness(chromosomes);

    BUTTON_DEFS.forEach((def) => {
      const btn = document.getElementById(def.id);
      const chromo = chromosomes[def.id];
      if (btn && chromo) {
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
      }
    });
  }

  triggerEvolutionAnimation() {
    document.querySelectorAll(".calc-btn").forEach((btn) => {
      btn.classList.add("evolving");
      setTimeout(() => btn.classList.remove("evolving"), 1000);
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

  setupParticleSystem() {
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
    const calcRect = document
      .querySelector(".calculator")
      .getBoundingClientRect();
    const cx = calcRect.left + calcRect.width / 2;
    const cy = calcRect.top + calcRect.height / 2;

    for (let i = 0; i < 30; i++) {
      const angle = (Math.PI * 2 * i) / 30 + Math.random() * 0.3;
      const speed = 1.5 + Math.random() * 3;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1.0,
        decay: 0.008 + Math.random() * 0.015,
        size: 2 + Math.random() * 3,
        hue: Math.random() > 0.5 ? 187 : 291,
      });
    }
  }

  _animateParticles() {
    if (!this.particleCtx) return;

    this.particleCtx.clearRect(
      0,
      0,
      this.particleCtx.canvas.width,
      this.particleCtx.canvas.height,
    );

    this.particles = this.particles.filter((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.02; // slight gravity
      p.life -= p.decay;

      if (p.life <= 0) return false;

      this.particleCtx.beginPath();
      this.particleCtx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      this.particleCtx.fillStyle = `hsla(${p.hue}, 100%, 65%, ${p.life * 0.6})`;
      this.particleCtx.fill();
      return true;
    });

    requestAnimationFrame(() => this._animateParticles());
  }

  setupDNAHelix() {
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
