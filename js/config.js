export const CONFIG = {
  STORAGE_KEY: "darwinian_calc_dna_v2",
  EVOLUTION_INTERVAL: 5, // Mutations every N interactions
  FITNESS_WEIGHT_CLICKS: 0.7,
  FITNESS_WEIGHT_SPEED: 0.3,
  GRAVITY_STRENGTH: 0.15, // Convergence speed to center
  MAX_SCALE_FACTOR: 1.6,
  MIN_SCALE_FACTOR: 0.75,
  CONTAINER_INNER_WIDTH: 396, // Base width for layout calculation
  CONTAINER_INNER_HEIGHT: 508, // Base height for layout calculation

  // Lineage history
  MAX_HISTORY_LENGTH: 30, // Max evolution snapshots to keep
  STORAGE_KEY_HISTORY: "darwinian_calc_history_v1",
};

export const BUTTON_DEFS = [
  { id: "btn-c", label: "C", value: "C", type: "clear", col: 0, row: 0 },
  { id: "btn-sign", label: "±", value: "±", type: "function", col: 1, row: 0 },
  { id: "btn-pct", label: "%", value: "%", type: "function", col: 2, row: 0 },
  { id: "btn-div", label: "÷", value: "/", type: "operator", col: 3, row: 0 },

  { id: "btn-7", label: "7", value: "7", type: "number", col: 0, row: 1 },
  { id: "btn-8", label: "8", value: "8", type: "number", col: 1, row: 1 },
  { id: "btn-9", label: "9", value: "9", type: "number", col: 2, row: 1 },
  { id: "btn-mul", label: "×", value: "*", type: "operator", col: 3, row: 1 },

  { id: "btn-4", label: "4", value: "4", type: "number", col: 0, row: 2 },
  { id: "btn-5", label: "5", value: "5", type: "number", col: 1, row: 2 },
  { id: "btn-6", label: "6", value: "6", type: "number", col: 2, row: 2 },
  { id: "btn-sub", label: "−", value: "-", type: "operator", col: 3, row: 2 },

  { id: "btn-1", label: "1", value: "1", type: "number", col: 0, row: 3 },
  { id: "btn-2", label: "2", value: "2", type: "number", col: 1, row: 3 },
  { id: "btn-3", label: "3", value: "3", type: "number", col: 2, row: 3 },
  { id: "btn-add", label: "+", value: "+", type: "operator", col: 3, row: 3 },

  { id: "btn-0", label: "0", value: "0", type: "number", col: 0, row: 4 },
  { id: "btn-dot", label: ".", value: ".", type: "number", col: 2, row: 4 },
  { id: "btn-eq", label: "=", value: "=", type: "equals", col: 3, row: 4 },
];
