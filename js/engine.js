import { CONFIG, BUTTON_DEFS } from "./config.js";

/**
 * EvolutionEngine — The Genetic Algorithm Core
 *
 * Handles chromosome creation, fitness evaluation, mutation,
 * gravitational attraction, elastic grid constraints, and
 * collision resolution.
 */
export class EvolutionEngine {
  /** Create default chromosome data (Generation 0 layout) */
  static createDefaultChromosomes() {
    const chromo = {};
    const containerW = CONFIG.CONTAINER_INNER_WIDTH;
    const containerH = CONFIG.CONTAINER_INNER_HEIGHT;
    const cols = 4;
    const rows = 5;
    const gapX = 6;
    const gapY = 6;
    const cellW = (containerW - gapX * (cols - 1)) / cols;
    const cellH = (containerH - gapY * (rows - 1)) / rows;

    BUTTON_DEFS.forEach((def) => {
      const isWide = def.id === "btn-0";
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

  /**
   * Fitness Function:
   *   f = (clicks × 0.7) + (1 / avg_reaction_ms × 1000 × 0.3)
   */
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

  /** Get the highest fitness among all chromosomes */
  static getMaxFitness(chromosomes) {
    let max = 0;
    for (const id in chromosomes) {
      if (chromosomes[id].fitness > max) max = chromosomes[id].fitness;
    }
    return max;
  }

  /**
   * Core Evolution Cycle:
   * 1. Recalculate fitness
   * 2. Mutate visual genes (scale, font, padding)
   * 3. Apply gravitational attraction toward center
   * 4. Apply elastic spring force to maintain usable grid structure
   * 5. Resolve overlaps via iterative relaxation
   * 6. Clamp positions to container bounds
   */
  static applyEvolution(chromosomes) {
    // 1. Fitness recalculation
    for (const id in chromosomes) {
      chromosomes[id].fitness = this.calculateFitness(chromosomes[id]);
    }

    const maxFitness = this.getMaxFitness(chromosomes);
    const centerX = CONFIG.CONTAINER_INNER_WIDTH / 2;
    const centerY = CONFIG.CONTAINER_INNER_HEIGHT / 2;

    // 2–3. Mutate genes and apply gravity
    for (const id in chromosomes) {
      const c = chromosomes[id];
      const fitnessRatio = maxFitness > 0 ? c.fitness / maxFitness : 0;

      // Scale mutation (smooth interpolation)
      const targetScale =
        CONFIG.MIN_SCALE_FACTOR +
        (CONFIG.MAX_SCALE_FACTOR - CONFIG.MIN_SCALE_FACTOR) * fitnessRatio;
      c.scale += (targetScale - c.scale) * 0.4;

      // Font & padding mutation
      c.fontSize = 16 + fitnessRatio * 8;
      c.padding = 14 + fitnessRatio * 6;

      // Gravitational attraction to center
      const btnCenterX = c.posX + (c.width * c.scale) / 2;
      const btnCenterY = c.posY + (c.height * c.scale) / 2;
      const dx = centerX - btnCenterX;
      const dy = centerY - btnCenterY;

      const pullStrength = CONFIG.GRAVITY_STRENGTH * fitnessRatio;
      c.posX += dx * pullStrength;
      c.posY += dy * pullStrength;

      // Anti-gravity for low-fitness buttons
      if (fitnessRatio < 0.2) {
        const distance = Math.sqrt(dx * dx + dy * dy) || 1;
        if (distance < 200) {
          c.posX -= dx * 0.03;
          c.posY -= dy * 0.03;
        }
      }
    }

    // 4. Elastic spring force — keeps buttons near their default grid position
    //    Prevents chaotic layouts while allowing organic movement
    this._applyElasticGrid(chromosomes);

    // 5. Collision resolution
    this._resolveOverlaps(chromosomes);

    // 6. Boundary clamping
    this._clampPositions(chromosomes);

    return chromosomes;
  }

  /**
   * Elastic Grid Force Field:
   * Each button has a "home" position (default grid slot). A spring force
   * gently pulls it back when it strays too far, with the spring weakening
   * for high-fitness buttons (they're allowed to roam more freely).
   */
  static _applyElasticGrid(chromosomes) {
    const SPRING_STRENGTH = 0.12; // base spring constant
    const MAX_DRIFT = 120; // max pixels before strong pullback

    for (const id in chromosomes) {
      const c = chromosomes[id];
      const maxFitness = this.getMaxFitness(chromosomes);
      const fitnessRatio = maxFitness > 0 ? c.fitness / maxFitness : 0;

      // High fitness → weaker spring (more freedom to drift toward center)
      // Low fitness → stronger spring (stays near default position)
      const springK = SPRING_STRENGTH * (1 - fitnessRatio * 0.7);

      const driftX = c.defaultX - c.posX;
      const driftY = c.defaultY - c.posY;
      const driftDist = Math.sqrt(driftX * driftX + driftY * driftY);

      // Progressive pullback: gets stronger as drift exceeds MAX_DRIFT
      if (driftDist > 5) {
        const urgency = Math.min(driftDist / MAX_DRIFT, 1);
        const force = springK * urgency;
        c.posX += driftX * force;
        c.posY += driftY * force;
      }
    }
  }

  /**
   * Collision Resolution:
   * Iterative relaxation pushing overlapping buttons apart.
   * Uses minimum separation gaps to maintain visual clarity.
   */
  static _resolveOverlaps(chromosomes) {
    const ids = Object.keys(chromosomes);
    const iterations = 10;
    const GAP = 5; // minimum gap between buttons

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

          const minDx = (aw + bw) / 2 + GAP;
          const minDy = (ah + bh) / 2 + GAP;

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

  /** Clamp all positions within the container bounds */
  static _clampPositions(chromosomes) {
    const margin = 3;
    for (const id in chromosomes) {
      const c = chromosomes[id];
      const w = c.width * c.scale;
      const h = c.height * c.scale;

      c.posX = Math.max(
        margin,
        Math.min(CONFIG.CONTAINER_INNER_WIDTH - w - margin, c.posX),
      );
      c.posY = Math.max(
        margin,
        Math.min(CONFIG.CONTAINER_INNER_HEIGHT - h - margin, c.posY),
      );
    }
  }

  // ── Lineage History ─────────────────────────────────────────

  /**
   * Create a snapshot of the current evolutionary state.
   * Used to build the lineage history for visualization.
   *
   * @param {Object} chromosomes - Current chromosome map
   * @param {number} generation  - Current generation number
   * @returns {Object} Snapshot with top performers, avg/max fitness
   */
  static createHistorySnapshot(chromosomes, generation) {
    const entries = Object.values(chromosomes);
    const fitnesses = entries.map((c) => c.fitness);
    const maxFitness = Math.max(...fitnesses, 0);
    const avgFitness =
      fitnesses.length > 0
        ? fitnesses.reduce((a, b) => a + b, 0) / fitnesses.length
        : 0;

    // Top 5 performers
    const top5 = [...entries]
      .sort((a, b) => b.fitness - a.fitness)
      .slice(0, 5)
      .map((c) => ({
        id: c.id,
        label: c.label,
        fitness: parseFloat(c.fitness.toFixed(2)),
        clicks: c.clicks,
        scale: parseFloat(c.scale.toFixed(3)),
      }));

    return {
      generation,
      timestamp: Date.now(),
      maxFitness: parseFloat(maxFitness.toFixed(2)),
      avgFitness: parseFloat(avgFitness.toFixed(2)),
      top5,
    };
  }
}
