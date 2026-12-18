import { BLOCK_TYPES } from "../data/fbs-catalog.js";
import { BLOCK_WIDTH, GROUND_OFFSET, WEIGHT_ANGLE_50x5, WEIGHT_STRIP_40x5 } from "../data/standards.js";

// Локальная оценка кандидата. Не импортируем её из optimizer.js,
// чтобы избежать циклической зависимости calculator <-> optimizer.
function scoreDimensionCandidate(outerDim, ktpDim, rowInfo) {
  const overhang = (outerDim - ktpDim) / 2;
  const centerOffset = Math.abs(overhang - BLOCK_WIDTH / 2);
  const penaltyOutOfBounds = overhang < 60 ? 100000 : 0;
  const priorityBonus = rowInfo.count24 * 12 + rowInfo.count12 * 4 - rowInfo.blockCount * 5;
  return penaltyOutOfBounds + centerOffset - priorityBonus;
}

export function buildLayoutSolution(ktpL, ktpB, gap, leadM, schemeType, rowLInfo, rowBInfo, addCenterSupport = false) {
      const placedBlocks = [];
      let fundL = 0;
      let fundB = 0;

      if (schemeType === 'symmetric') {
        fundB = rowBInfo.span;
        fundL = rowLInfo.span + 2 * BLOCK_WIDTH;

        // Левая поперечная стена
        let curY = 0;
        rowBInfo.combo.forEach(blk => {
          placedBlocks.push({
            ...blk,
            x: 0,
            y: curY,
            w: BLOCK_WIDTH,
            h: blk.length,
            orientation: 'vertical'
          });
          curY += blk.length + gap;
        });

        // Правая поперечная стена
        curY = 0;
        rowBInfo.combo.forEach(blk => {
          placedBlocks.push({
            ...blk,
            x: fundL - BLOCK_WIDTH,
            y: curY,
            w: BLOCK_WIDTH,
            h: blk.length,
            orientation: 'vertical'
          });
          curY += blk.length + gap;
        });

        // Верхняя и нижняя продольные стены между поперечными
        let curX = BLOCK_WIDTH;
        rowLInfo.combo.forEach(blk => {
          placedBlocks.push({
            ...blk,
            x: curX,
            y: 0,
            w: blk.length,
            h: BLOCK_WIDTH,
            orientation: 'horizontal'
          });
          placedBlocks.push({
            ...blk,
            x: curX,
            y: fundB - BLOCK_WIDTH,
            w: blk.length,
            h: BLOCK_WIDTH,
            orientation: 'horizontal'
          });
          curX += blk.length + gap;
        });
      } else {
        // Перевязка углов «мельницей» (вертушкой)
        fundL = rowLInfo.span + BLOCK_WIDTH;
        fundB = rowBInfo.span + BLOCK_WIDTH;

        // Верхняя продольная стена (от левого угла x=0)
        let curX = 0;
        rowLInfo.combo.forEach(blk => {
          placedBlocks.push({
            ...blk,
            x: curX,
            y: 0,
            w: blk.length,
            h: BLOCK_WIDTH,
            orientation: 'horizontal'
          });
          curX += blk.length + gap;
        });

        // Правая поперечная стена (сверху вниз от y=0)
        let curY = 0;
        rowBInfo.combo.forEach(blk => {
          placedBlocks.push({
            ...blk,
            x: fundL - BLOCK_WIDTH,
            y: curY,
            w: BLOCK_WIDTH,
            h: blk.length,
            orientation: 'vertical'
          });
          curY += blk.length + gap;
        });

        // Нижняя продольная стена (справа налево от правого края)
        curX = BLOCK_WIDTH;
        [...rowLInfo.combo].reverse().forEach(blk => {
          placedBlocks.push({
            ...blk,
            x: curX,
            y: fundB - BLOCK_WIDTH,
            w: blk.length,
            h: BLOCK_WIDTH,
            orientation: 'horizontal'
          });
          curX += blk.length + gap;
        });

        // Левая поперечная стена (снизу вверх от нижнего края)
        curY = BLOCK_WIDTH;
        [...rowBInfo.combo].reverse().forEach(blk => {
          placedBlocks.push({
            ...blk,
            x: 0,
            y: curY,
            w: BLOCK_WIDTH,
            h: blk.length,
            orientation: 'vertical'
          });
          curY += blk.length + gap;
        });
      }

      // Дополнительная средняя опора: подбираем непрерывный ряд из одного
      // или нескольких блоков, максимально используя доступную длину при
      // обязательном свободном промежутке не менее 500 мм с каждого торца.
      let centerSupport = null;
      if (addCenterSupport) {
        const horizontal = ktpL >= ktpB;
        const clearSpan = (horizontal ? fundL : fundB) - 2 * BLOCK_WIDTH;
        const maxSupportSpan = clearSpan - 1000;
        const maxBlocks = 20;
        let bestCombo = null;

        function searchSupport(startIdx, combo, sum) {
          if (combo.length > 0) {
            const totalSpan = sum + (combo.length - 1) * gap;
            if (totalSpan <= maxSupportSpan) {
              const candidate = {
                combo: [...combo],
                span: totalSpan,
                count24: combo.filter(block => block.id === "fbs24").length,
                count12: combo.filter(block => block.id === "fbs12").length
              };
              if (
                !bestCombo ||
                candidate.span > bestCombo.span ||
                (candidate.span === bestCombo.span && candidate.count24 > bestCombo.count24) ||
                (candidate.span === bestCombo.span && candidate.count24 === bestCombo.count24 && candidate.combo.length < bestCombo.combo.length)
              ) bestCombo = candidate;
            }
            if (combo.length >= maxBlocks || totalSpan >= maxSupportSpan) return;
          }
          for (let i = startIdx; i < BLOCK_TYPES.length; i++) {
            combo.push(BLOCK_TYPES[i]);
            searchSupport(i, combo, sum + BLOCK_TYPES[i].length);
            combo.pop();
          }
        }

        searchSupport(0, [], 0);
        if (!bestCombo) return null;

        const clearance = (clearSpan - bestCombo.span) / 2;
        const supportStart = BLOCK_WIDTH + clearance;
        const supportBlocks = [];
        let offset = supportStart;
        bestCombo.combo.forEach((block, index) => {
          const placed = {
            ...block,
            x: horizontal ? offset : (fundL - BLOCK_WIDTH) / 2,
            y: horizontal ? (fundB - BLOCK_WIDTH) / 2 : offset,
            w: horizontal ? block.length : BLOCK_WIDTH,
            h: horizontal ? BLOCK_WIDTH : block.length,
            orientation: horizontal ? "horizontal" : "vertical",
            isCenterSupport: true,
            centerSupportIndex: index + 1
          };
          placedBlocks.push(placed);
          supportBlocks.push(placed);
          offset += block.length + gap;
        });

        centerSupport = {
          blocks: supportBlocks.map(block => ({
            id: block.id,
            code: block.code,
            length: block.length,
            x: block.x,
            y: block.y,
            w: block.w,
            h: block.h
          })),
          blockCount: supportBlocks.length,
          totalLength: bestCombo.span,
          start: supportStart,
          end: supportStart + bestCombo.span,
          clearance,
          axis: horizontal ? "horizontal" : "vertical",
          x: horizontal ? supportStart : (fundL - BLOCK_WIDTH) / 2,
          y: horizontal ? (fundB - BLOCK_WIDTH) / 2 : supportStart,
          w: horizontal ? bestCombo.span : BLOCK_WIDTH,
          h: horizontal ? BLOCK_WIDTH : bestCombo.span
        };
      }

      const ktpX = (fundL - ktpL) / 2;
      const ktpY = (fundB - ktpB) / 2;
      const marginL = ktpX;
      const marginB = ktpY;

      // Подсчёт спецификации блоков
      const counts = { fbs24: 0, fbs12: 0, fbs9: 0 };
      placedBlocks.forEach(b => { counts[b.id]++; });

      const blockSpecList = [];
      let totalBlocks = 0;
      let totalVolumeM3 = 0;
      let totalBlocksWeightKg = 0;

      BLOCK_TYPES.forEach(bt => {
        const cnt = counts[bt.id];
        if (cnt > 0) {
          blockSpecList.push({
            id: bt.id,
            code: bt.code,
            fullName: bt.fullName,
            count: cnt,
            weightKg: bt.weightKg * cnt
          });
          totalBlocks += cnt;
          totalVolumeM3 += bt.volume * cnt;
          totalBlocksWeightKg += bt.weightKg * cnt;
        }
      });

      // Расчёт материалов обвязки блоков ФБС
      const perimBlocksM = 2 * ((fundL + fundB) / 1000);
      const cornerAngleLenM = 4 * 0.6;
      const strappingSpecList = [
        {
          name: 'Уголок 50×50×5 ГОСТ 8509-86 (угловые накладки 4×0,6 м)',
          qty: cornerAngleLenM,
          unit: 'м',
          weightKg: cornerAngleLenM * WEIGHT_ANGLE_50x5
        },
        {
          name: 'Уголок 50×50×5 ГОСТ 8509-86 (обвязка блоков сверху)',
          qty: perimBlocksM,
          unit: 'м',
          weightKg: perimBlocksM * WEIGHT_ANGLE_50x5
        },
        {
          name: 'Полоса 40×5 ГОСТ 103-2006 (обвязка блоков снизу)',
          qty: perimBlocksM,
          unit: 'м',
          weightKg: perimBlocksM * WEIGHT_STRIP_40x5
        }
      ];

      // Расчёт материалов контура заземления
      const groundL = fundL + 2 * GROUND_OFFSET;
      const groundB = fundB + 2 * GROUND_OFFSET;
      const groundStripLenM = ((groundL / 1000) + (groundB / 1000) + leadM) * 2;
      const groundingSpecList = [
        {
          name: 'Уголок 50×50×5 ГОСТ 8509-86 (вертикальные электроды 3 м × 8 шт.)',
          qty: 24.0,
          unit: 'м',
          weightKg: 24.0 * WEIGHT_ANGLE_50x5
        },
        {
          name: `Полоса 5×40 ГОСТ 103-2006 (контур и подводы ${leadM.toFixed(1).replace('.', ',')} м × 2)`,
          qty: groundStripLenM,
          unit: 'м',
          weightKg: groundStripLenM * WEIGHT_STRIP_40x5
        }
      ];

      const totalMetalWeightKg = strappingSpecList.reduce((acc, i) => acc + i.weightKg, 0);
      const totalWeightTons = (totalBlocksWeightKg + totalMetalWeightKg) / 1000;

      const summaryText = blockSpecList.map(b => `${b.count}×${b.code.replace('ФБС ', '').replace('.4.6-т', '')}`).join(' + ');

      // Сквозная нумерация позиций: Таблица 1 -> затем продолжение в Таблице 2 (Контур заземления)
      const blockPosMap = {};
      let nextPos = 1;
      blockSpecList.forEach(item => {
        blockPosMap[item.id] = nextPos++;
      });
      const cornerAnglePos = nextPos++;
      // Пропускаем позиции верхней обвязки и нижней полосы обвязки
      nextPos += (strappingSpecList.length - 1);
      const groundStartPos = nextPos;

      return {
        schemeType,
        schemeLabel: schemeType === 'windmill' ? 'Перевязка «мельницей»' : 'Симметричная перевязка',
        ktpL,
        ktpB,
        fundL,
        fundB,
        ktpX,
        ktpY,
        marginL,
        marginB,
        groundL,
        groundB,
        placedBlocks,
        blockSpecList,
        strappingSpecList,
        groundingSpecList,
        blockPosMap,
        cornerAnglePos,
        groundStartPos,
        totalBlocks,
        totalVolumeM3,
        totalWeightTons,
        summaryText,
        score: scoreDimensionCandidate(fundL, ktpL, rowLInfo) + scoreDimensionCandidate(fundB, ktpB, rowBInfo)
      };
    }
