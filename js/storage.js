import { CONFIG } from "./config.js";

/**
 * StorageSettings — Persistence layer for DNA & Lineage History
 *
 * Manages two localStorage entries:
 *   1. Chromosome DNA (current state)
 *   2. Mutation History (lineage snapshots)
 */
export class StorageSettings {
  // ── DNA State ───────────────────────────────────────────────

  static load() {
    try {
      const raw = localStorage.getItem(CONFIG.STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      console.warn("[Darwin] No se pudo cargar el ADN:", e);
      return null;
    }
  }

  static save(chromosomes, totalInteractions, generation) {
    try {
      const data = {
        chromosomes,
        totalInteractions,
        generation,
        timestamp: Date.now(),
      };
      localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.warn("[Darwin] No se pudo guardar el ADN:", e);
    }
  }

  static clear() {
    localStorage.removeItem(CONFIG.STORAGE_KEY);
  }

  // ── Lineage History ─────────────────────────────────────────

  /** Load mutation history array from localStorage */
  static loadHistory() {
    try {
      const raw = localStorage.getItem(CONFIG.STORAGE_KEY_HISTORY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.warn("[Darwin] No se pudo cargar el historial:", e);
      return [];
    }
  }

  /**
   * Append a snapshot to the history and persist it.
   * Trims to MAX_HISTORY_LENGTH from the front (oldest removed first).
   */
  static saveHistorySnapshot(snapshot) {
    try {
      const history = this.loadHistory();
      history.push(snapshot);

      // Trim to max length
      while (history.length > CONFIG.MAX_HISTORY_LENGTH) {
        history.shift();
      }

      localStorage.setItem(CONFIG.STORAGE_KEY_HISTORY, JSON.stringify(history));
    } catch (e) {
      console.warn("[Darwin] No se pudo guardar el historial:", e);
    }
  }

  static clearHistory() {
    localStorage.removeItem(CONFIG.STORAGE_KEY_HISTORY);
  }
}
