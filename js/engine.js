import { CONFIG, BUTTON_DEFS } from "./config.js";

export class EvolutionEngine {
  /** Create chromosome structure (Generation 0) */
  static createDefaultChromosomes() {
    const chromo = {};
    const padding = 12;
    const containerW = CONFIG.CONTAINER_INNER_WIDTH;
    const containerH = CONFIG.CONTAINER_INNER_HEIGHT;
    const cols = 4;
    const rows = 5;
    const gapX = 6;
    const gapY = 6;
    const cellW = (containerW - gapX * (cols - 1)) / cols;
    const cellH = (containerH - gapY * (rows - 1)) / rows;

    BUTTON_DEFS.forEach((def) => {
      const isWide = def.id === "btn-0"; // 0 spans 2 columns
      const w = isWide ? cellW * 2 + gapX : cellW;
      const h = cellH;
      const x = def.col * (cellW + gapX);
      const y = def.row * (cellH + gapY);

      chromo[def.id] = {
        id: def.id,
        label: def.label,
        value: def.value,
        type: def.type,
        clicks: 0,
        totalReactionTime: 0,
        reactionSamples: 0,
        fitness: 0,
        scale: 1.0,
        posX: x,
        posY: y,
        defaultX: x,
        defaultY: y,
        width: w,
        height: h,
        defaultWidth: w,
        defaultHeight: h,
        fontSize: 16,
        padding: 14,
      };
    });
    return chromo;
  }

  /** Calculate fitness based on defined formulas */
  static calculateFitness(chromo) {
    const clickScore = chromo.clicks * CONFIG.FITNESS_WEIGHT_CLICKS;

    let speedScore = 0;
    if (chromo.reactionSamples > 0) {
      const avgReaction = chromo.totalReactionTime / chromo.reactionSamples;
      speedScore =
        avgReaction > 0
          ? (1 / avgReaction) * 1000 * CONFIG.FITNESS_WEIGHT_SPEED
          : 0;
    }

    return clickScore + speedScore;
  }

  static getMaxFitness(chromosomes) {
    let max = 0;
    for (const id in chromosomes) {
      if (chromosomes[id].fitness > max) max = chromosomes[id].fitness;
    }
    return max;
  }

  /** The core genetic algorithm cycle */
  static applyEvolution(chromosomes) {
    // 1. Recalculate fitness
    for (const id in chromosomes) {
      chromosomes[id].fitness = this.calculateFitness(chromosomes[id]);
    }

    const maxFitness = this.getMaxFitness(chromosomes);

    // Abstract container center calculations
    const centerX = CONFIG.CONTAINER_INNER_WIDTH / 2;
    const centerY = CONFIG.CONTAINER_INNER_HEIGHT / 2;

    // 2. Mutate visuals & gravitational pull
    for (const id in chromosomes) {
      const c = chromosomes[id];
      const fitnessRatio = maxFitness > 0 ? c.fitness / maxFitness : 0;

      // Scale mutation
      const targetScale =
        CONFIG.MIN_SCALE_FACTOR +
        (CONFIG.MAX_SCALE_FACTOR - CONFIG.MIN_SCALE_FACTOR) * fitnessRatio;
      c.scale = c.scale + (targetScale - c.scale) * 0.4;

      // Font & Padding
      c.fontSize = 16 + fitnessRatio * 8;
      c.padding = 14 + fitnessRatio * 6;

      // Gravitational pull toward center
      const dx = centerX - (c.posX + (c.width * c.scale) / 2);
      const dy = centerY - (c.posY + (c.height * c.scale) / 2);
      const distance = Math.sqrt(dx * dx + dy * dy) || 1;

      const pullStrength = CONFIG.GRAVITY_STRENGTH * fitnessRatio;
      c.posX += dx * pullStrength;
      c.posY += dy * pullStrength;

      // Outward push for unpopular ones
      if (fitnessRatio < 0.2 && distance < 200) {
        c.posX -= dx * 0.03;
        c.posY -= dy * 0.03;
      }
    }

    this._resolveOverlaps(chromosomes);
    this._clampPositions(chromosomes);

    return chromosomes;
  }

  static _resolveOverlaps(chromosomes) {
    const ids = Object.keys(chromosomes);
    const iterations = 8;

    for (let iter = 0; iter < iterations; iter++) {
      for (let i = 0; i < ids.length; i++) {
        for (let j = i + 1; j < ids.length; j++) {
          const a = chromosomes[ids[i]];
          const b = chromosomes[ids[j]];

          const aw = a.width * a.scale;
          const ah = a.height * a.scale;
          const bw = b.width * b.scale;
          const bh = b.height * b.scale;

          const acx = a.posX + aw / 2;
          const acy = a.posY + ah / 2;
          const bcx = b.posX + bw / 2;
          const bcy = b.posY + bh / 2;

          const minDx = (aw + bw) / 2 + 4; // 4px gap
          const minDy = (ah + bh) / 2 + 4;

          const dx = bcx - acx;
          const dy = bcy - acy;

          const overlapX = minDx - Math.abs(dx);
          const overlapY = minDy - Math.abs(dy);

          if (overlapX > 0 && overlapY > 0) {
            if (overlapX < overlapY) {
              const push = (overlapX / 2) * Math.sign(dx || 1);
              a.posX -= push;
              b.posX += push;
            } else {
              const push = (overlapY / 2) * Math.sign(dy || 1);
              a.posY -= push;
              b.posY += push;
            }
          }
        }
      }
    }
  }

  static _clampPositions(chromosomes) {
    for (const id in chromosomes) {
      const c = chromosomes[id];
      const w = c.width * c.scale;
      const h = c.height * c.scale;

      c.posX = Math.max(
        2,
        Math.min(CONFIG.CONTAINER_INNER_WIDTH - w - 2, c.posX),
      );
      c.posY = Math.max(
        2,
        Math.min(CONFIG.CONTAINER_INNER_HEIGHT - h - 2, c.posY),
      );
    }
  }
}
