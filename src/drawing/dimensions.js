import { GROUND_OFFSET } from "../data/standards.js";

export function computeNonOverlappingCallouts(sol, showGrounding) {
      const fbsCallouts = [];
      const usedPts = [];

      // Разводим выноски блоков ФБС по разным зонам (верх-лево, низ-лево, левая сторона), чтобы линии не пересекались
      const zoneSlots = [
        {
          pickBlock: (blocks) => blocks.find(b => b.y === 0 && b.x === 0) || blocks[0],
          getCoords: (b) => ({
            px: b.x + Math.min(b.w * 0.28, 220),
            py: b.y + b.h * 0.35,
            elbowX: -240,
            elbowY: -220,
            dir: -1
          })
        },
        {
          pickBlock: (blocks) => blocks.find(b => b.y > 0 && b.x < sol.fundL / 2) || blocks[blocks.length - 1],
          getCoords: (b) => ({
            px: b.x + Math.min(b.w * 0.28, 220),
            py: b.y + b.h * 0.65,
            elbowX: -240,
            elbowY: sol.fundB + 220,
            dir: -1
          })
        },
        {
          pickBlock: (blocks) => blocks.find(b => b.x === 0 && b.y > 0) || blocks[Math.floor(blocks.length / 2)],
          getCoords: (b) => ({
            px: b.x + b.w * 0.45,
            py: b.y + b.h * 0.5,
            elbowX: -320,
            elbowY: sol.fundB * 0.52,
            dir: -1
          })
        }
      ];

      sol.blockSpecList.forEach((item, idx) => {
        const matchingBlocks = sol.placedBlocks.filter(b => b.id === item.id);
        if (matchingBlocks.length === 0) return;

        // Выбираем блок, отличный от уже использованных, если возможно
        let candidate = matchingBlocks.find(mb => !usedPts.some(u => u.x === mb.x && u.y === mb.y)) || matchingBlocks[0];
        const slot = zoneSlots[idx % zoneSlots.length];
        const preferred = slot.pickBlock(matchingBlocks);
        if (preferred && !usedPts.some(u => u.x === preferred.x && u.y === preferred.y)) {
          candidate = preferred;
        }
        usedPts.push({ x: candidate.x, y: candidate.y });

        const c = slot.getCoords(candidate);
        fbsCallouts.push({
          ...c,
          label: `${sol.blockPosMap[item.id]}`
        });
      });

      // Выноска на угловую накладку обвязки (правый нижний угол фундамента -> вправо-вниз)
      const angleCallout = {
        px: sol.fundL - 60,
        py: sol.fundB - 18,
        elbowX: sol.fundL + 230,
        elbowY: sol.fundB + 220,
        dir: 1,
        label: `${sol.cornerAnglePos}`
      };

      // Выноски для контура заземления (разнесены в разные свободные углы контура)
      const groundCallouts = [];
      if (showGrounding) {
        const gx = -GROUND_OFFSET;
        const gy = -GROUND_OFFSET;
        const gw = sol.groundL;
        const gh = sol.groundB;

        // Вертикальный электрод (верхний правый угол контура ЗУ -> вправо-вверх, не пересекает верхние размеры)
        groundCallouts.push({
          px: gx + gw - 70,
          py: gy + 18,
          elbowX: gx + gw + 180,
          elbowY: gy - 180,
          dir: 1,
          label: `${sol.groundStartPos}`
        });

        // Горизонтальная полоса контура ЗУ (нижний левый угол контура ЗУ -> влево-вниз)
        groundCallouts.push({
          px: gx + 280,
          py: gy + gh,
          elbowX: gx - 160,
          elbowY: gy + gh + 220,
          dir: -1,
          label: `${sol.groundStartPos + 1}`
        });
      }

      return { fbsCallouts, angleCallout, groundCallouts };
    }

export function drawDimHorizontal(x1, x2, y, label, color) {
      const tick = 36;
      const midX = (x1 + x2) / 2;
      return `
        <g stroke="${color}" stroke-width="11" fill="none">
          <line x1="${x1 - 50}" y1="${y}" x2="${x2 + 50}" y2="${y}" />
          <line x1="${x1 - tick}" y1="${y + tick}" x2="${x1 + tick}" y2="${y - tick}" stroke-width="16" />
          <line x1="${x2 - tick}" y1="${y + tick}" x2="${x2 + tick}" y2="${y - tick}" stroke-width="16" />
        </g>
        <text x="${midX}" y="${y - 42}" text-anchor="middle" fill="${color}" font-family="JetBrains Mono, monospace" font-style="italic" font-size="115" font-weight="700">${label}</text>
      `;
    }

export function drawDimVertical(y1, y2, x, label, color) {
      const tick = 36;
      const midY = (y1 + y2) / 2;
      return `
        <g stroke="${color}" stroke-width="11" fill="none">
          <line x1="${x}" y1="${y1 - 50}" x2="${x}" y2="${y2 + 50}" />
          <line x1="${x - tick}" y1="${y1 + tick}" x2="${x + tick}" y2="${y1 - tick}" stroke-width="16" />
          <line x1="${x - tick}" y1="${y2 + tick}" x2="${x + tick}" y2="${y2 - tick}" stroke-width="16" />
        </g>
        <text x="${x - 45}" y="${midY}" text-anchor="middle" dominant-baseline="middle" transform="rotate(-90 ${x - 45} ${midY})" fill="${color}" font-family="JetBrains Mono, monospace" font-style="italic" font-size="115" font-weight="700">${label}</text>
      `;
    }
