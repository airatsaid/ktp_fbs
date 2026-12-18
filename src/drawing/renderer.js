import { state } from "../core/state.js";
import { BLOCK_WIDTH, GROUND_OFFSET } from "../data/standards.js";
import { computeNonOverlappingCallouts, drawDimHorizontal, drawDimVertical } from "./dimensions.js";
import { drawAngleSvg, renderBlockSectionsSvg, renderFoundationOutlineSvg } from "./sections.js";
import { renderGroundingSvg } from "./grounding.js";

export function renderCADDrawing(sol) {
      const svg = document.getElementById('cad-svg');
      if (!svg || !sol) return;

      const isDark = state.theme === 'dark';
      const colors = {
        fundStroke: isDark ? '#38bdf8' : '#1d4ed8',
        blockStroke: isDark ? '#e879f9' : '#9333ea',
        blockFill: isDark ? 'rgba(232, 121, 249, 0.08)' : 'rgba(147, 51, 234, 0.06)',
        ktpStroke: isDark ? '#f87171' : '#dc2626',
        groundStroke: isDark ? '#60a5fa' : '#2563eb',
        dimLine: isDark ? '#94a3b8' : '#475569',
        dimFund: isDark ? '#38bdf8' : '#1d4ed8',
        dimKtp: isDark ? '#f87171' : '#dc2626',
        angleStroke: '#ea580c',
        angleFill: isDark ? 'rgba(249, 115, 22, 0.35)' : 'rgba(249, 115, 22, 0.25)',
        leaderStroke: isDark ? '#f8fafc' : '#000000'
      };

      // Вспомогательная функция отрисовки позиционной выноски (лидер с полкой и номером позиции)
      const drawCalloutSvg = (px, py, elbowX, elbowY, shelfDir, label) => {
        const shelfLen = 210;
        const endX = elbowX + shelfDir * shelfLen;
        const textX = (elbowX + endX) / 2;
        return `
          <g>
            <circle cx="${px}" cy="${py}" r="22" fill="${colors.leaderStroke}" />
            <polyline points="${px},${py} ${elbowX},${elbowY} ${endX},${elbowY}" fill="none" stroke="${colors.leaderStroke}" stroke-width="11" />
            <text x="${textX}" y="${elbowY - 26}" text-anchor="middle" fill="${colors.leaderStroke}" font-family="JetBrains Mono, monospace" font-style="italic" font-size="115" font-weight="700">${label}</text>
          </g>
        `;
      };

      const pad = state.showGrounding ? 1750 : 950;
      const minX = -pad;
      const minY = -pad;
      const vbW = sol.fundL + pad * 2;
      const vbH = sol.fundB + pad * 2;

      svg.setAttribute('viewBox', `${minX} ${minY} ${vbW} ${vbH}`);

      const parts = [];
      parts.push(`<g transform="translate(${state.panX}, ${state.panY}) scale(${state.zoom})">`);

      // Контур заземления вынесен в drawing/grounding.js.
      if (state.showGrounding) parts.push(renderGroundingSvg(sol, colors, drawDimHorizontal));

      // Геометрия блоков вынесена в drawing/sections.js.
      parts.push(renderBlockSectionsSvg(sol.placedBlocks, colors));

      // Размеры свободных промежутков для кабельных перемычек у средней опоры.
      if (sol.centerSupport) {
        const c = sol.centerSupport;
        const label = `min 0.5 м (${Math.round(c.clearance)} мм)`;
        if (c.axis === 'horizontal') {
          const dimY = c.y + c.h + 150;
          parts.push(drawDimHorizontal(BLOCK_WIDTH, c.x, dimY, label, colors.dimLine));
          parts.push(drawDimHorizontal(c.x + c.w, sol.fundL - BLOCK_WIDTH, dimY, label, colors.dimLine));
        } else {
          const dimX = c.x + c.w + 150;
          parts.push(drawDimVertical(BLOCK_WIDTH, c.y, dimX, label, colors.dimLine));
          parts.push(drawDimVertical(c.y + c.h, sol.fundB - BLOCK_WIDTH, dimX, label, colors.dimLine));
        }
      }

      // 3. Наружный контур фундамента ФБС
      parts.push(renderFoundationOutlineSvg(sol, colors));

      // 3.1. Угловые накладки обвязки (4 шт. по углам фундамента, L-образные уголки 50x5 оранжевого цвета)
      const strapLeg = 260;
      const strapThick = 34;
      parts.push(drawAngleSvg(colors, 0, 0, 1, 1, strapLeg, strapThick));
      parts.push(drawAngleSvg(colors, sol.fundL, 0, -1, 1, strapLeg, strapThick));
      parts.push(drawAngleSvg(colors, 0, sol.fundB, 1, -1, strapLeg, strapThick));
      parts.push(drawAngleSvg(colors, sol.fundL, sol.fundB, -1, -1, strapLeg, strapThick));

      // 3.2. Позиционные выноски без взаимных пересечений (чёрный цвет)
      const callouts = computeNonOverlappingCallouts(sol, state.showGrounding);
      callouts.fbsCallouts.forEach(c => {
        parts.push(drawCalloutSvg(c.px, c.py, c.elbowX, c.elbowY, c.dir, c.label));
      });
      parts.push(drawCalloutSvg(
        callouts.angleCallout.px,
        callouts.angleCallout.py,
        callouts.angleCallout.elbowX,
        callouts.angleCallout.elbowY,
        callouts.angleCallout.dir,
        callouts.angleCallout.label
      ));
      callouts.groundCallouts.forEach(c => {
        parts.push(drawCalloutSvg(c.px, c.py, c.elbowX, c.elbowY, c.dir, c.label));
      });

      // 4. Контур рамы КТП (красный)
      parts.push(`<rect x="${sol.ktpX}" y="${sol.ktpY}" width="${sol.ktpL}" height="${sol.ktpB}" fill="none" stroke="${colors.ktpStroke}" stroke-width="28" />`);

      // 5. Размерные линии (сверху и справа)
      const topY1 = state.showGrounding ? -1250 : -320;
      const topY2 = state.showGrounding ? -1520 : -580;
      const rightX1 = state.showGrounding ? sol.fundL + 1220 : sol.fundL + 300;
      const rightX2 = state.showGrounding ? sol.fundL + 1480 : sol.fundL + 560;

      // Выносные линии размеров КТП и фундамента
      parts.push(`<g stroke="${colors.dimKtp}" stroke-width="8" stroke-dasharray="28 18" opacity="0.75">
        <line x1="${sol.ktpX}" y1="${sol.ktpY}" x2="${sol.ktpX}" y2="${topY1}" />
        <line x1="${sol.ktpX + sol.ktpL}" y1="${sol.ktpY}" x2="${sol.ktpX + sol.ktpL}" y2="${topY1}" />
        <line x1="${sol.ktpX + sol.ktpL}" y1="${sol.ktpY}" x2="${rightX1}" y2="${sol.ktpY}" />
        <line x1="${sol.ktpX + sol.ktpL}" y1="${sol.ktpY + sol.ktpB}" x2="${rightX1}" y2="${sol.ktpY + sol.ktpB}" />
      </g>`);
      parts.push(drawDimHorizontal(sol.ktpX, sol.ktpX + sol.ktpL, topY1, `${sol.ktpL} мм`, colors.dimKtp));
      parts.push(drawDimVertical(sol.ktpY, sol.ktpY + sol.ktpB, rightX1, `${sol.ktpB} мм`, colors.dimKtp));

      parts.push(`<g stroke="${colors.dimFund}" stroke-width="8" stroke-dasharray="28 18" opacity="0.75">
        <line x1="0" y1="0" x2="0" y2="${topY2}" />
        <line x1="${sol.fundL}" y1="0" x2="${sol.fundL}" y2="${topY2}" />
        <line x1="${sol.fundL}" y1="0" x2="${rightX2}" y2="0" />
        <line x1="${sol.fundL}" y1="${sol.fundB}" x2="${rightX2}" y2="${sol.fundB}" />
      </g>`);
      parts.push(drawDimHorizontal(0, sol.fundL, topY2, `${sol.fundL} мм`, colors.dimFund));
      parts.push(drawDimVertical(0, sol.fundB, rightX2, `${sol.fundB} мм`, colors.dimFund));

      if (state.showGrounding) {
        const bottomY = sol.fundB + GROUND_OFFSET + 320;
        const rightX3 = sol.fundL + GROUND_OFFSET + 740;
        parts.push(drawDimHorizontal(-GROUND_OFFSET, sol.fundL + GROUND_OFFSET, bottomY, `${sol.groundL} мм (ЗУ)`, colors.dimLine));
        parts.push(drawDimVertical(-GROUND_OFFSET, sol.fundB + GROUND_OFFSET, rightX3, `${sol.groundB} мм (ЗУ)`, colors.dimLine));
      }

      parts.push('</g>');
      svg.innerHTML = parts.join('\n');
    }
