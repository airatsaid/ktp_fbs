import { state } from "../core/state.js";
import { BLOCK_WIDTH, GROUND_OFFSET } from "../data/standards.js";
import { computeNonOverlappingCallouts } from "../drawing/dimensions.js";

export function generateDXF(sol) {
      const lines = [
        '0', 'SECTION',
        '2', 'HEADER',
        '9', '$INSUNITS', '70', '4',
        '0', 'ENDSEC',
        '0', 'SECTION',
        '2', 'TABLES',
        '0', 'TABLE', '2', 'LAYER', '70', '5',
        '0', 'LAYER', '2', 'FUND_FBS', '70', '0', '62', '6', '6', 'CONTINUOUS',
        '0', 'LAYER', '2', 'FUND_OUTLINE', '70', '0', '62', '5', '6', 'CONTINUOUS',
        '0', 'LAYER', '2', 'KTP_FRAME', '70', '0', '62', '1', '6', 'CONTINUOUS',
        '0', 'LAYER', '2', 'GROUNDING', '70', '0', '62', '30', '6', 'CONTINUOUS',
        '0', 'LAYER', '2', 'DIMENSIONS', '70', '0', '62', '7', '6', 'CONTINUOUS',
        '0', 'ENDTAB',
        '0', 'ENDSEC',
        '0', 'SECTION',
        '2', 'ENTITIES'
      ];

      const addRect = (layer, x, y, w, h) => {
        const x1 = x.toFixed(2), y1 = (-y).toFixed(2);
        const x2 = (x + w).toFixed(2), y2 = (-(y + h)).toFixed(2);
        const segs = [
          [x1, y1, x2, y1],
          [x2, y1, x2, y2],
          [x2, y2, x1, y2],
          [x1, y2, x1, y1]
        ];
        segs.forEach(([sx1, sy1, sx2, sy2]) => {
          lines.push('0', 'LINE', '8', layer, '10', sx1, '20', sy1, '30', '0.0', '11', sx2, '21', sy2, '31', '0.0');
        });
      };

      const addText = (layer, x, y, h, rot, txt) => {
        lines.push(
          '0', 'TEXT',
          '8', layer,
          '10', x.toFixed(2),
          '20', (-y).toFixed(2),
          '30', '0.0',
          '40', h.toFixed(2),
          '50', rot.toFixed(1),
          '1', txt
        );
      };

      sol.placedBlocks.forEach(b => {
        addRect('FUND_FBS', b.x, b.y, b.w, b.h);
        const rot = b.orientation === 'vertical' ? 90 : 0;
        addText('FUND_FBS', b.x + b.w / 2 - 40, b.y + b.h / 2 + 20, 90, rot, `${b.length}`);
      });

      addRect('FUND_OUTLINE', 0, 0, sol.fundL, sol.fundB);
      addRect('KTP_FRAME', sol.ktpX, sol.ktpY, sol.ktpL, sol.ktpB);

      if (state.showGrounding) {
        addRect('GROUNDING', -GROUND_OFFSET, -GROUND_OFFSET, sol.groundL, sol.groundB);
      }

      addText('DIMENSIONS', sol.fundL / 2 - 220, -250, 110, 0, `Фундамент ФБС: ${sol.fundL}x${sol.fundB} мм`);
      addText('DIMENSIONS', sol.ktpX + sol.ktpL / 2 - 200, sol.ktpY + sol.ktpB / 2, 110, 0, `КТП: ${sol.ktpL}x${sol.ktpB} мм`);

      if (sol.centerSupport) {
        const c = sol.centerSupport;
        const label = `min 0.5 м (${Math.round(c.clearance)} мм)`;
        const addDimLine = (x1, y1, x2, y2) => {
          lines.push('0', 'LINE', '8', 'DIMENSIONS', '10', x1.toFixed(2), '20', (-y1).toFixed(2), '30', '0.0', '11', x2.toFixed(2), '21', (-y2).toFixed(2), '31', '0.0');
        };
        if (c.axis === 'horizontal') {
          const y = c.y + c.h + 150;
          [[BLOCK_WIDTH, c.x], [c.x + c.w, sol.fundL - BLOCK_WIDTH]].forEach(([x1, x2]) => {
            addDimLine(x1, y, x2, y);
            addDimLine(x1, y - 36, x1, y + 36);
            addDimLine(x2, y - 36, x2, y + 36);
            addText('DIMENSIONS', (x1 + x2) / 2 - 250, y - 80, 90, 0, label);
          });
        } else {
          const x = c.x + c.w + 150;
          [[BLOCK_WIDTH, c.y], [c.y + c.h, sol.fundB - BLOCK_WIDTH]].forEach(([y1, y2]) => {
            addDimLine(x, y1, x, y2);
            addDimLine(x - 36, y1, x + 36, y1);
            addDimLine(x - 36, y2, x + 36, y2);
            addText('DIMENSIONS', x - 100, (y1 + y2) / 2, 90, 90, label);
          });
        }
      }

      lines.push('0', 'ENDSEC', '0', 'EOF');
      return lines.join('\n');
    }

export function generateAutoCADCommandScript(sol) {
      const scale = 0.02; // Масштаб 1:50 (1000 мм = 20 ед. чертежа, высота текста 2.5 = 125 мм в натуре)
      const fmt = (n, d = 2) => n.toFixed(d).replace('.', ',');
      const cmds = ['_OSMODE 0'];

      const toX = (x) => (x * scale).toFixed(3);
      const toY = (y) => (-y * scale).toFixed(3);

      // Замкнутый прямоугольник полилинией
      const addPlineRect = (x, y, w, h) => {
        const x1 = toX(x), y1 = toY(y);
        const x2 = toX(x + w), y2 = toY(y + h);
        cmds.push(`_PLINE ${x1},${y1} ${x2},${y1} ${x2},${y2} ${x1},${y2} ${x1},${y1}`);
        cmds.push('');
      };

      // Отрезок полилинией
      const addPlineSeg = (x1, y1, x2, y2) => {
        cmds.push(`_PLINE ${toX(x1)},${toY(y1)} ${toX(x2)},${toY(y2)}`);
        cmds.push('');
      };

      // Ломаная полилиния из массива точек [[x, y], ...]
      const addPlinePath = (pts) => {
        const coordStr = pts.map(([px, py]) => `${toX(px)},${toY(py)}`).join(' ');
        cmds.push(`_PLINE ${coordStr}`);
        cmds.push('');
      };

      // Текст AutoCAD высотой 2.5 шрифтом ISOCPEUR курсив через неинтерактивную команду _-MTEXT
      const addAcadText = (x, y, rotDeg, str, align = '_MC', boxWidthMm = 500) => {
        const halfBox = 250; // рамка привязки 5 мм в масштабе 1:50
        const halfW = boxWidthMm / 2;
        const formatted = `{\\fISOCPEUR|i1;${str}}`;
        if (align === '_L' || align === '_ML') {
          // Стандартный коэффициент ширины символа (1) без сжатия/растяжения
          cmds.push(`_-MTEXT ${toX(x)},${toY(y - halfBox)} _H 2.5 _J _ML _R ${rotDeg} ${toX(x + boxWidthMm)},${toY(y + halfBox)} ${formatted}`);
        } else {
          const x1 = toX(x - halfW), y1 = toY(y - halfBox);
          const x2 = toX(x + halfW), y2 = toY(y + halfBox);
          cmds.push(`_-MTEXT ${x1},${y1} _H 2.5 _J _MC _R ${rotDeg} ${x2},${y2} ${formatted}`);
        }
        cmds.push('');
      };

      // L-образный уголок полилинией
      const addPlineAngle = (vx, vy, dx, dy, leg, thick) => {
        addPlinePath([
          [vx, vy],
          [vx + dx * leg, vy],
          [vx + dx * leg, vy + dy * thick],
          [vx + dx * thick, vy + dy * thick],
          [vx + dx * thick, vy + dy * leg],
          [vx, vy + dy * leg],
          [vx, vy]
        ]);
      };

      // Размерные линии полилиниями + текст размера
      const addDimHorizontalCad = (x1, x2, y, label, extFromY = y) => {
        const tick = 36;
        const midX = (x1 + x2) / 2;
        addPlineSeg(x1, extFromY, x1, y - 45);
        addPlineSeg(x2, extFromY, x2, y - 45);
        addPlineSeg(x1 - 50, y, x2 + 50, y);
        addPlineSeg(x1 - tick, y + tick, x1 + tick, y - tick);
        addPlineSeg(x2 - tick, y + tick, x2 + tick, y - tick);
        addAcadText(midX, y - 85, 0, label, '_MC');
      };

      const addDimVerticalCad = (y1, y2, x, label, extFromX = x) => {
        const tick = 36;
        const midY = (y1 + y2) / 2;
        addPlineSeg(extFromX, y1, x + 45, y1);
        addPlineSeg(extFromX, y2, x + 45, y2);
        addPlineSeg(x, y1 - 50, x, y2 + 50);
        addPlineSeg(x - tick, y1 + tick, x + tick, y1 - tick);
        addPlineSeg(x - tick, y2 + tick, x + tick, y2 - tick);
        addAcadText(x - 85, midY, 90, label, '_MC');
      };

      // Позиционная выноска (полилиния + номер позиции из таблицы)
      const addCalloutCad = (px, py, elbowX, elbowY, shelfDir, label) => {
        const shelfLen = 220;
        const endX = elbowX + shelfDir * shelfLen;
        const textX = (elbowX + endX) / 2;
        addPlinePath([[px, py], [elbowX, elbowY], [endX, elbowY]]);
        addAcadText(textX, elbowY - 75, 0, label, '_MC');
      };

      // 1. Блоки ФБС (полилинии + подпись длины 880 / 1180 / 2380 внутри каждого блока) — фиолетовый (ACI 6)
      cmds.push('_CECOLOR 6');
      sol.placedBlocks.forEach(b => {
        addPlineRect(b.x, b.y, b.w, b.h);
        const cx = b.x + b.w / 2;
        const cy = b.y + b.h / 2;
        const rot = b.orientation === 'vertical' ? 90 : 0;
        addAcadText(cx, cy, rot, `${b.length}`, '_MC');
      });

      // 2. Контур рамы КТП — красный (ACI 1)
      cmds.push('_CECOLOR 1');
      addPlineRect(sol.ktpX, sol.ktpY, sol.ktpL, sol.ktpB);

      // 3. Уголки обвязки и электроды контура заземления — оранжевый (ACI 30)
      cmds.push('_CECOLOR 30');
      const strapLeg = 260;
      const strapThick = 34;
      addPlineAngle(0, 0, 1, 1, strapLeg, strapThick);
      addPlineAngle(sol.fundL, 0, -1, 1, strapLeg, strapThick);
      addPlineAngle(0, sol.fundB, 1, -1, strapLeg, strapThick);
      addPlineAngle(sol.fundL, sol.fundB, -1, -1, strapLeg, strapThick);

      if (state.showGrounding) {
        const gx = -GROUND_OFFSET;
        const gy = -GROUND_OFFSET;
        const gw = sol.groundL;
        const gh = sol.groundB;
        const elLeg = 220;
        const elThick = 36;
        const electrodes = [
          [gx, gy, 1, 1],
          [gx + gw / 2, gy, 1, 1],
          [gx + gw, gy, -1, 1],
          [gx, gy + gh / 2, 1, -1],
          [gx + gw, gy + gh / 2, -1, 1],
          [gx, gy + gh, 1, -1],
          [gx + gw / 2, gy + gh, 1, -1],
          [gx + gw, gy + gh, -1, -1]
        ];
        electrodes.forEach(([ex, ey, dx, dy]) => addPlineAngle(ex, ey, dx, dy, elLeg, elThick));

        // 4. Контур заземления и токоотводы — синий (ACI 5)
        cmds.push('_CECOLOR 5');
        addPlineRect(gx, gy, gw, gh);
        const leadY1 = sol.ktpY + sol.ktpB * 0.35;
        const leadY2 = sol.ktpY + sol.ktpB * 0.65;
        addPlineSeg(gx, leadY1, sol.ktpX, leadY1);
        addPlineSeg(gx + gw, leadY2, sol.ktpX + sol.ktpL, leadY2);
      }

      // 5. Размерные линии (полилинии) и значения размеров (текст)
      cmds.push('_CECOLOR 1');
      const topY1 = state.showGrounding ? -1250 : -320;
      const rightX1 = state.showGrounding ? sol.fundL + 1220 : sol.fundL + 300;
      addDimHorizontalCad(sol.ktpX, sol.ktpX + sol.ktpL, topY1, `${sol.ktpL}`, sol.ktpY);
      addDimVerticalCad(sol.ktpY, sol.ktpY + sol.ktpB, rightX1, `${sol.ktpB}`, sol.ktpX + sol.ktpL);

      cmds.push('_CECOLOR 5');
      const topY2 = state.showGrounding ? -1520 : -580;
      const rightX2 = state.showGrounding ? sol.fundL + 1480 : sol.fundL + 560;
      addDimHorizontalCad(0, sol.fundL, topY2, `${sol.fundL}`, 0);
      addDimVerticalCad(0, sol.fundB, rightX2, `${sol.fundB}`, sol.fundL);

      if (sol.centerSupport) {
        const c = sol.centerSupport;
        const label = `min 0.5 м (${Math.round(c.clearance)} мм)`;
        if (c.axis === 'horizontal') {
          const y = c.y + c.h + 150;
          addDimHorizontalCad(BLOCK_WIDTH, c.x, y, label, c.y + c.h);
          addDimHorizontalCad(c.x + c.w, sol.fundL - BLOCK_WIDTH, y, label, c.y + c.h);
        } else {
          const x = c.x + c.w + 150;
          addDimVerticalCad(BLOCK_WIDTH, c.y, x, label, c.x + c.w);
          addDimVerticalCad(c.y + c.h, sol.fundB - BLOCK_WIDTH, x, label, c.x + c.w);
        }
      }

      if (state.showGrounding) {
        cmds.push('_CECOLOR 7');
        const gx = -GROUND_OFFSET;
        const gy = -GROUND_OFFSET;
        addDimHorizontalCad(gx, 0, gy + 260, `${GROUND_OFFSET}`, gy);
        const bottomY = sol.fundB + GROUND_OFFSET + 320;
        const rightX3 = sol.fundL + GROUND_OFFSET + 740;
        addDimHorizontalCad(-GROUND_OFFSET, sol.fundL + GROUND_OFFSET, bottomY, `${sol.groundL}`, sol.fundB + GROUND_OFFSET);
        addDimVerticalCad(-GROUND_OFFSET, sol.fundB + GROUND_OFFSET, rightX3, `${sol.groundB}`, sol.fundL + GROUND_OFFSET);
      }

      // 6. Позиционные выноски на элементы чертежа (чёрный/белый цвет ACI 7, без пересечений)
      cmds.push('_CECOLOR 7');
      const callouts = computeNonOverlappingCallouts(sol, state.showGrounding);
      callouts.fbsCallouts.forEach(c => {
        addCalloutCad(c.px, c.py, c.elbowX, c.elbowY, c.dir, c.label);
      });
      addCalloutCad(
        callouts.angleCallout.px,
        callouts.angleCallout.py,
        callouts.angleCallout.elbowX,
        callouts.angleCallout.elbowY,
        callouts.angleCallout.dir,
        callouts.angleCallout.label
      );
      callouts.groundCallouts.forEach(c => {
        addCalloutCad(c.px, c.py, c.elbowX, c.elbowY, c.dir, c.label);
      });

      // Ширины столбцов в мм натуры (в масштабе 1:50 = 15, 146, 25, 20 ед. чертежа -> ширина наименований с запасом под коэффициент 1)
      const tableStartX = (state.showGrounding ? sol.fundL + GROUND_OFFSET + 1400 : sol.fundL + 1100);
      let tableCursorY = (state.showGrounding ? -GROUND_OFFSET : 0);
      const colWidths = [750, 7300, 1250, 1000];
      const totalTableW = colWidths.reduce((a, b) => a + b, 0);
      const rowH = 380; // 7.6 ед. чертежа на строку при высоте текста 2.5

      const drawAcadSpecTable = (title, rowsData) => {
        // Заголовок над таблицей с нормальным межбуквенным интервалом
        addAcadText(tableStartX, tableCursorY - 120, 0, title, '_ML', totalTableW);

        const allRows = [
          ['Поз.', 'Наименование и марка', 'Кол-во', 'Ед. изм.'],
          ...rowsData
        ];

        const tableTopY = tableCursorY;
        const tableBottomY = tableTopY + allRows.length * rowH;

        // Внешний контур таблицы полилинией
        addPlineRect(tableStartX, tableTopY, totalTableW, allRows.length * rowH);

        // Вертикальные линии столбцов полилиниями
        let curColX = tableStartX;
        for (let c = 0; c < colWidths.length - 1; c++) {
          curColX += colWidths[c];
          addPlineSeg(curColX, tableTopY, curColX, tableBottomY);
        }

        // Горизонтальные разделители строк и текст ячеек
        allRows.forEach((rowCells, rIdx) => {
          const rTop = tableTopY + rIdx * rowH;
          const rMidY = rTop + rowH / 2;
          if (rIdx > 0) {
            addPlineSeg(tableStartX, rTop, tableStartX + totalTableW, rTop);
          }

          let cellX = tableStartX;
          rowCells.forEach((cellVal, cIdx) => {
            const cw = colWidths[cIdx];
            if (cIdx === 1) {
              if (rIdx === 0) {
                // Заголовок столбца "Наименование и марка" по центру ячейки с пользовательской шириной рамки 50 (2500 мм в 1:50)
                addAcadText(cellX + cw / 2, rMidY, 0, String(cellVal), '_MC', 2500);
              } else {
                // Строки наименований с нормальным интервалом и выравниванием по левому краю с отступом
                addAcadText(cellX + 120, rMidY, 0, String(cellVal), '_ML', cw - 200);
              }
            } else {
              addAcadText(cellX + cw / 2, rMidY, 0, String(cellVal), '_MC');
            }
            cellX += cw;
          });
        });

        tableCursorY = tableBottomY + 650;
      };

      // Формируем строки Таблицы 1
      const t1Rows = [];
      let posCounter = 1;
      sol.blockSpecList.forEach(item => {
        t1Rows.push([String(posCounter++), item.fullName, String(item.count), 'шт.']);
      });
      sol.strappingSpecList.forEach(item => {
        t1Rows.push([String(posCounter++), item.name, fmt(item.qty, 2), item.unit]);
      });
      drawAcadSpecTable('1. Спецификация элементов фундамента и обвязки блоков ФБС', t1Rows);

      // Формируем строки Таблицы 2 с продолжением сквозной нумерации
      if (state.showGrounding) {
        const t2Rows = sol.groundingSpecList.map(item => [
          String(posCounter++),
          item.name,
          fmt(item.qty, 2),
          item.unit
        ]);
        drawAcadSpecTable('2. Спецификация материалов для контура заземления КТП', t2Rows);
      }

      // Возврат текущего цвета в ByLayer
      cmds.push('_CECOLOR BYLAYER');

      // Выделение всей вставленной композиции (чертёж + размеры + таблицы) и перенос за базовую точку 0,0 вручную
      const selMinX = ((state.showGrounding ? -GROUND_OFFSET : 0) - 450) * scale;
      const selMaxY = ((state.showGrounding ? GROUND_OFFSET : 0) + 1700) * scale;
      const selMaxX = (tableStartX + totalTableW + 200) * scale;
      const selMinY = -(Math.max(state.showGrounding ? sol.fundB + GROUND_OFFSET + 600 : sol.fundB + 500, tableCursorY)) * scale;

      cmds.push(`_MOVE _C ${selMinX.toFixed(2)},${selMaxY.toFixed(2)} ${selMaxX.toFixed(2)},${selMinY.toFixed(2)}`);
      cmds.push('');
      cmds.push('0,0');
      return cmds.join('\n');
    }
