import { BLOCK_TYPES } from "../data/fbs-catalog.js";
import { BLOCK_WIDTH } from "../data/standards.js";
import { buildLayoutSolution } from "./calculator.js";

export function getRowCombinations(minSpan, maxSpan, gap) {
      const results = [];
      const maxBlocks = 8;

      function backtrack(startIdx, currentCombo, currentSum) {
        if (currentCombo.length > 0) {
          const totalSpan = currentSum + (currentCombo.length - 1) * gap;
          if (totalSpan >= minSpan && totalSpan <= maxSpan) {
            const count24 = currentCombo.filter(b => b.id === 'fbs24').length;
            const count12 = currentCombo.filter(b => b.id === 'fbs12').length;
            results.push({
              combo: [...currentCombo],
              span: totalSpan,
              blockCount: currentCombo.length,
              count24,
              count12
            });
          }
          if (totalSpan > maxSpan || currentCombo.length >= maxBlocks) {
            return;
          }
        }

        for (let i = startIdx; i < BLOCK_TYPES.length; i++) {
          currentCombo.push(BLOCK_TYPES[i]);
          backtrack(i, currentCombo, currentSum + BLOCK_TYPES[i].length);
          currentCombo.pop();
        }
      }

      backtrack(0, [], 0);
      return results;
    }

export function scoreDimensionCandidate(outerDim, ktpDim, rowInfo) {
      const overhang = (outerDim - ktpDim) / 2;
      const centerOffset = Math.abs(overhang - BLOCK_WIDTH / 2);
      const penaltyOutOfBounds = overhang < 60 ? 100000 : 0;
      const priorityBonus = rowInfo.count24 * 12 + rowInfo.count12 * 4 - rowInfo.blockCount * 5;
      return penaltyOutOfBounds + centerOffset - priorityBonus;
    }

export function generateAllFoundationVariants(ktpL, ktpB, gap, leadM, addCenterSupport = false) {
      const minSpanL_sym = Math.max(880, ktpL - 650);
      const maxSpanL_sym = ktpL + 600;
      const minSpanB_sym = Math.max(880, ktpB + 120);
      const maxSpanB_sym = ktpB + 950;

      const combosL_sym = getRowCombinations(minSpanL_sym, maxSpanL_sym, gap);
      const combosB_sym = getRowCombinations(minSpanB_sym, maxSpanB_sym, gap);

      const minSpanL_win = Math.max(880, ktpL - 280);
      const maxSpanL_win = ktpL + 650;
      const minSpanB_win = Math.max(880, ktpB - 280);
      const maxSpanB_win = ktpB + 650;

      const combosL_win = getRowCombinations(minSpanL_win, maxSpanL_win, gap);
      const combosB_win = getRowCombinations(minSpanB_win, maxSpanB_win, gap);

      const rawVariants = [];

      combosL_win.forEach(rL => {
        combosB_win.forEach(rB => {
          const sol = buildLayoutSolution(ktpL, ktpB, gap, leadM, 'windmill', rL, rB, addCenterSupport);
          if (sol && sol.marginL >= 60 && sol.marginB >= 60 && sol.marginL <= 550 && sol.marginB <= 550) {
            rawVariants.push(sol);
          }
        });
      });

      combosL_sym.forEach(rL => {
        combosB_sym.forEach(rB => {
          const sol = buildLayoutSolution(ktpL, ktpB, gap, leadM, 'symmetric', rL, rB, addCenterSupport);
          if (sol && sol.marginL >= 60 && sol.marginB >= 60 && sol.marginL <= 550 && sol.marginB <= 550) {
            rawVariants.push(sol);
          }
        });
      });

      rawVariants.sort((a, b) => a.score - b.score);

      const uniqueVariants = [];
      const seenKeys = new Set();
      for (const v of rawVariants) {
        const key = `${v.schemeType}_${v.fundL}_${v.fundB}_${v.summaryText}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          uniqueVariants.push(v);
        }
        if (uniqueVariants.length >= 6) break;
      }

      if (uniqueVariants.length === 0 && !addCenterSupport) {
        const fallbackL = combosL_win[0] || { combo: [BLOCK_TYPES[0], BLOCK_TYPES[0]], span: 4760, blockCount: 2, count24: 2, count12: 0 };
        const fallbackB = combosB_win[0] || { combo: [BLOCK_TYPES[0]], span: 2380, blockCount: 1, count24: 1, count12: 0 };
        uniqueVariants.push(buildLayoutSolution(ktpL, ktpB, gap, leadM, 'windmill', fallbackL, fallbackB));
      }

      return uniqueVariants;
    }
