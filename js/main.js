import { CONFIG } from "./config.js";
import { StorageSettings } from "./storage.js";
import { EvolutionEngine } from "./engine.js";
import { Calculator } from "./calculator.js";
import { UIManager } from "./ui.js";

/**
 * App — Main Orchestrator
 *
 * Coordinates: UI rendering, genetic engine, calculator logic,
 * persistence, and user input (pointer + keyboard).
 */
class App {
  constructor() {
    this.chromosomes = {};
    this.totalInteractions = 0;
    this.generation = 1;
    this.buttonHoverTimestamp = {};
    this.mutationHistory = [];

    this.ui = new UIManager();
    this.calculator = new Calculator(() => this._handleMutationFailed());

    this._init();
    this._attachEventListeners();
  }

  _init() {
    const saved = StorageSettings.load();
    if (saved) {
      this.chromosomes = saved.chromosomes;
      this.totalInteractions = saved.totalInteractions || 0;
      this.generation = saved.generation || 1;
    } else {
      this.chromosomes = EvolutionEngine.createDefaultChromosomes();
    }

    // Load lineage history
    this.mutationHistory = StorageSettings.loadHistory();

    this.ui.createButtons(
      this.chromosomes,
      this._onHover.bind(this),
      this._onClick.bind(this),
    );
    this._updateScreen();
    this.ui.renderDNAPanel(this.chromosomes, this.mutationHistory);
  }

  // ── Interaction Handlers ──────────────────────────────────

  _onHover(btnId) {
    this.buttonHoverTimestamp[btnId] = performance.now();
  }

  _onClick(btnId) {
    const chromo = this.chromosomes[btnId];
    if (!chromo) return;

    // Update chromosome genes
    chromo.clicks++;
    this.totalInteractions++;

    // Reaction time tracking
    const hoverTime = this.buttonHoverTimestamp[btnId];
    if (hoverTime) {
      chromo.totalReactionTime += performance.now() - hoverTime;
      chromo.reactionSamples++;
      delete this.buttonHoverTimestamp[btnId];
    }
    chromo.fitness = EvolutionEngine.calculateFitness(chromo);

    // Calculator math
    this.calculator.handleInput(chromo.value);

    // Evolution check
    if (this.totalInteractions % CONFIG.EVOLUTION_INTERVAL === 0) {
      this._triggerEvolution();
    } else {
      this._saveState();
      this._updateScreen();
    }
  }

  // ── Evolution ─────────────────────────────────────────────

  _triggerEvolution() {
    this.generation++;

    this.chromosomes = EvolutionEngine.applyEvolution(this.chromosomes);

    // Record lineage snapshot
    const snapshot = EvolutionEngine.createHistorySnapshot(
      this.chromosomes,
      this.generation,
    );
    this.mutationHistory.push(snapshot);
    StorageSettings.saveHistorySnapshot(snapshot);

    this.ui.updateButtonStyles(this.chromosomes);
    this.ui.triggerEvolutionAnimation();
    this.ui.emitEvolutionParticles();
    this.ui.renderDNAPanel(this.chromosomes, this.mutationHistory);
    this.ui.showNotification(
      `🧬 Generación ${this.generation} — Mutación completada`,
    );

    this._saveState();
    this._updateScreen();
  }

  _handleMutationFailed() {
    this.ui.renderCalculatorDisplay(this.calculator.state);
    this.ui.triggerMutationFailedAnimation();

    setTimeout(() => {
      this.calculator.clear();
      this._updateScreen();
    }, 1500);
  }

  // ── State Management ──────────────────────────────────────

  _saveState() {
    StorageSettings.save(
      this.chromosomes,
      this.totalInteractions,
      this.generation,
    );
  }

  _updateScreen() {
    this.ui.renderCalculatorDisplay(this.calculator.state);

    const remaining = this.totalInteractions % CONFIG.EVOLUTION_INTERVAL;
    this.ui.renderProgress(remaining, CONFIG.EVOLUTION_INTERVAL);

    const maxFitness = EvolutionEngine.getMaxFitness(this.chromosomes);
    this.ui.renderStats(this.generation, this.totalInteractions, maxFitness);
  }

  _resetDNA() {
    StorageSettings.clear();
    StorageSettings.clearHistory();
    this.chromosomes = EvolutionEngine.createDefaultChromosomes();
    this.totalInteractions = 0;
    this.generation = 1;
    this.mutationHistory = [];
    this.calculator.clear();

    this.ui.createButtons(
      this.chromosomes,
      this._onHover.bind(this),
      this._onClick.bind(this),
    );
    this._updateScreen();
    this.ui.renderDNAPanel(this.chromosomes, this.mutationHistory);
    this.ui.showNotification("🔄 ADN reseteado — Generación 1");
  }

  // ── Event Listeners ───────────────────────────────────────

  _attachEventListeners() {
    // Hidden reset button
    document.getElementById("resetBtn").addEventListener("click", () => {
      if (
        confirm(
          "¿Resetear toda la evolución? Se perderán todas las generaciones.",
        )
      ) {
        this._resetDNA();
      }
    });

    // Full keyboard support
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
        // Simulate hover for reaction time
        this.buttonHoverTimestamp[btnId] =
          performance.now() - (50 + Math.random() * 100);
        this._onClick(btnId);

        // Visual press feedback
        const btn = document.getElementById(btnId);
        if (btn) {
          btn.style.transform = "scale(0.92)";
          setTimeout(() => (btn.style.transform = ""), 150);
        }
      }
    });
  }
}

// ── Bootstrap ─────────────────────────────────────────────────
window.addEventListener("DOMContentLoaded", () => {
  new App();
  console.log(
    "%c🧬 Calculadora Darwiniana v3.0 — Advanced Glassmorphism",
    "color: #00e5ff; font-size: 14px; font-weight: bold;",
  );
});
