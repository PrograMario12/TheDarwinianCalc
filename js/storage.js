import { CONFIG } from "./config.js";

export class StorageSettings {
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
}
