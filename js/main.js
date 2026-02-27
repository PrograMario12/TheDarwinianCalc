import { CONFIG } from "./config.js";
import { StorageSettings } from "./storage.js";
import { EvolutionEngine } from "./engine.js";
import { Calculator } from "./calculator.js";
import { UIManager } from "./ui.js";

class App {
  constructor() {
    this.chromosomes = {};
    this.totalInteractions = 0;
    this.generation = 1;

    this.buttonHoverTimestamp = {};

    this.ui = new UIManager();
    this.calculator = new Calculator(() => this.handleMutationFailed());

    this.init();
    this.attachEventListeners();
  }

  init() {
    const saved = StorageSettings.load();
    if (saved) {
      this.chromosomes = saved.chromosomes;
      this.totalInteractions = saved.totalInteractions || 0;
      this.generation = saved.generation || 1;
    } else {
      this.chromosomes = EvolutionEngine.createDefaultChromosomes();
    }

    this.ui.createButtons(
      this.chromosomes,
      this.onHover.bind(this),
      this.onClick.bind(this),
    );
    this.updateScreen();
  }

  onHover(btnId) {
    this.buttonHoverTimestamp[btnId] = performance.now();
  }

  onClick(btnId) {
    const chromo = this.chromosomes[btnId];
    if (!chromo) return;

    // 1. Update Chromosome Genes
    chromo.clicks++;
    this.totalInteractions++;

    const hoverTime = this.buttonHoverTimestamp[btnId];
    if (hoverTime) {
      const reactionMs = performance.now() - hoverTime;
      chromo.totalReactionTime += reactionMs;
      chromo.reactionSamples++;
      delete this.buttonHoverTimestamp[btnId];
    }
    chromo.fitness = EvolutionEngine.calculateFitness(chromo);

    // 2. Perform math
    const calcState = this.calculator.handleInput(chromo.value);

    // 3. Trigger evolution if needed
    if (this.totalInteractions % CONFIG.EVOLUTION_INTERVAL === 0) {
      this.triggerEvolution();
    } else {
      this.saveState();
      this.updateScreen();
    }
  }

  triggerEvolution() {
    this.generation++;

    // Abstracted away in engine
    this.chromosomes = EvolutionEngine.applyEvolution(this.chromosomes);

    this.ui.updateButtonStyles(this.chromosomes);
    this.ui.triggerEvolutionAnimation();
    this.ui.emitEvolutionParticles();
    this.ui.showNotification(
      `🧬 Generación ${this.generation} — Mutación completada`,
    );

    this.saveState();
    this.updateScreen();
  }

  handleMutationFailed() {
    this.ui.renderCalculatorDisplay(this.calculator.state);
    this.ui.triggerMutationFailedAnimation();

    setTimeout(() => {
      this.calculator.clear();
      this.updateScreen();
    }, 1500);
  }

  saveState() {
    StorageSettings.save(
      this.chromosomes,
      this.totalInteractions,
      this.generation,
    );
  }

  updateScreen() {
    this.ui.renderCalculatorDisplay(this.calculator.state);

    const remaining = this.totalInteractions % CONFIG.EVOLUTION_INTERVAL;
    this.ui.renderProgress(remaining, CONFIG.EVOLUTION_INTERVAL);

    const maxFitness = EvolutionEngine.getMaxFitness(this.chromosomes);
    this.ui.renderStats(this.generation, this.totalInteractions, maxFitness);
  }

  resetDNA() {
    StorageSettings.clear();
    this.chromosomes = EvolutionEngine.createDefaultChromosomes();
    this.totalInteractions = 0;
    this.generation = 1;
    this.calculator.clear();

    this.ui.createButtons(
      this.chromosomes,
      this.onHover.bind(this),
      this.onClick.bind(this),
    );
    this.updateScreen();
    this.ui.showNotification("🔄 ADN reseteado — Generación 1");
  }

  attachEventListeners() {
    const resetBtn = document.getElementById("resetBtn");
    resetBtn.addEventListener("click", () => {
      if (
        confirm(
          "¿Resetear toda la evolución? Se perderán todas las generaciones.",
        )
      ) {
        this.resetDNA();
      }
    });

    // Keyboard support
    document.addEventListener("keydown", (e) => {
      const keyMap = {
        0: "btn-0",
        1: "btn-1",
        2: "btn-2",
        3: "btn-3",
        4: "btn-4",
        5: "btn-5",
        6: "btn-6",
        7: "btn-7",
        8: "btn-8",
        9: "btn-9",
        ".": "btn-dot",
        "+": "btn-add",
        "-": "btn-sub",
        "*": "btn-mul",
        "/": "btn-div",
        Enter: "btn-eq",
        "=": "btn-eq",
        Escape: "btn-c",
        Delete: "btn-c",
        Backspace: "btn-c",
        "%": "btn-pct",
      };

      const btnId = keyMap[e.key];
      if (btnId) {
        e.preventDefault();
        this.buttonHoverTimestamp[btnId] =
          performance.now() - (50 + Math.random() * 100);
        this.onClick(btnId);

        const btn = document.getElementById(btnId);
        if (btn) {
          btn.style.transform = "scale(0.92)";
          setTimeout(() => (btn.style.transform = ""), 150);
        }
      }
    });
  }
}

// Bootstrap application
window.addEventListener("DOMContentLoaded", () => {
  new App();
  console.log(
    "%c🧬 Calculadora Darwiniana iniciada (Modelo Refactorizado)",
    "color: #00e5ff; font-size: 14px; font-weight: bold;",
  );
});
