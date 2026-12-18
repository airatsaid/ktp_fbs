import { state } from "../core/state.js";
import { generateAllFoundationVariants } from "../core/optimizer.js";
import { validateInputParameters, validateSolution } from "../core/validation.js";
import { renderCADDrawing } from "../drawing/renderer.js";
import { generateDXF, generateAutoCADCommandScript } from "../export/dxf.js";
import { buildSpecificationTSV } from "../export/excel.js";
import { showToast } from "./notifications.js";
import { bindThemeToggle } from "./theme.js";

export function renderVariantsList() {
      const listEl = document.getElementById('variants-list');
      const badgeEl = document.getElementById('variants-count-badge');
      if (!listEl) return;

      badgeEl.textContent = `${state.variants.length} шт.`;
      listEl.innerHTML = '';

      state.variants.forEach((v, idx) => {
        const isActive = idx === state.selectedVariantIdx;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `variant-card w-full text-left p-3 cursor-pointer ${isActive ? 'active' : ''}`;
        btn.innerHTML = `
          <div class="flex items-center justify-between gap-2 mb-1">
            <span class="text-xs font-extrabold text-main">
              Вариант ${idx + 1} ${idx === 0 ? '<span class="text-[10px] px-1.5 py-0.5 rounded bg-emerald-600/20 text-emerald-600 ml-1">Оптимальный</span>' : ''}
            </span>
            <span class="text-[11px] font-bold cad-font text-blue-600">${v.fundL}×${v.fundB}</span>
          </div>
          <div class="text-[11px] font-semibold text-muted mb-1">${v.summaryText} (${v.totalBlocks} шт.)</div>
          ${v.centerSupport ? `<div class="text-[10px] font-semibold text-emerald-600 mb-1">Средняя опора: ${v.centerSupport.blocks.map(block => block.code).join(" + ")}; зазоры ${Math.round(v.centerSupport.clearance)} мм</div>` : ''}
          <div class="flex items-center justify-between text-[10px] text-faint">
            <span>${v.schemeLabel}</span>
            <span>Свес: ${Math.round(v.marginL)} / ${Math.round(v.marginB)} мм</span>
          </div>
        `;
        btn.addEventListener('click', () => {
          state.selectedVariantIdx = idx;
          state.currentSolution = state.variants[idx];
          renderVariantsList();
          updateStatsAndTables(state.currentSolution);
          renderCADDrawing(state.currentSolution);
        });
        listEl.appendChild(btn);
      });
    }

export function updateStatsAndTables(sol) {
      if (!sol) return;
      const fmt = (n, d = 2) => n.toFixed(d).replace('.', ',');

      document.getElementById('layout-scheme-badge').textContent = sol.schemeLabel;
      document.getElementById('stat-fund-dims').textContent = `${sol.fundL} × ${sol.fundB} мм`;
      document.getElementById('stat-margin').textContent = `${Math.round(sol.marginL)} / ${Math.round(sol.marginB)} мм`;
      document.getElementById('stat-total-blocks').textContent = `${sol.totalBlocks} шт.`;
      document.getElementById('stat-total-weight').textContent = `${fmt(sol.totalWeightTons, 2)} т (${fmt(sol.totalVolumeM3, 2)} м³)`;

      // Таблица 1: Фундамент и обвязка блоков
      const tbody1 = document.getElementById('spec-tbody');
      const tfoot1 = document.getElementById('spec-tfoot');
      tbody1.innerHTML = '';

      let posCounter = 1;
      sol.blockSpecList.forEach(item => {
        const tr = document.createElement('tr');
        tr.className = 'hover:bg-blue-600/5 transition';
        tr.innerHTML = `
          <td class="py-2 px-2.5 text-center font-bold cad-font border-r border-divider">${posCounter++}</td>
          <td class="py-2 px-3 font-semibold text-left border-r border-divider">${item.fullName}</td>
          <td class="py-2 px-2.5 text-center font-extrabold cad-font border-r border-divider">${item.count}</td>
          <td class="py-2 px-2.5 text-center text-muted">шт.</td>
        `;
        tbody1.appendChild(tr);
      });

      sol.strappingSpecList.forEach(item => {
        const tr = document.createElement('tr');
        tr.className = 'hover:bg-blue-600/5 transition';
        tr.innerHTML = `
          <td class="py-2 px-2.5 text-center font-bold cad-font border-r border-divider">${posCounter++}</td>
          <td class="py-2 px-3 font-medium text-left border-r border-divider">${item.name}</td>
          <td class="py-2 px-2.5 text-center font-extrabold cad-font border-r border-divider">${fmt(item.qty, 2)}</td>
          <td class="py-2 px-2.5 text-center text-muted">${item.unit}</td>
        `;
        tbody1.appendChild(tr);
      });

      tfoot1.innerHTML = `
        <tr>
          <td colspan="2" class="py-2 px-3 text-right border-r border-divider">Итого блоков / масса конструкции:</td>
          <td colspan="2" class="py-2 px-2.5 text-center cad-font text-blue-600">${sol.totalBlocks} шт. / ${fmt(sol.totalWeightTons, 2)} т</td>
        </tr>
      `;

      // Таблица 2: Контур заземления КТП (продолжение сквозной нумерации)
      const groundSection = document.getElementById('grounding-spec-section');
      if (state.showGrounding) {
        groundSection.style.display = 'block';
        document.getElementById('ground-spec-dims').textContent = `${sol.groundL} × ${sol.groundB} мм`;

        const tbody2 = document.getElementById('ground-tbody');
        const tfoot2 = document.getElementById('ground-tfoot');
        tbody2.innerHTML = '';

        let totalGroundWeightKg = 0;
        sol.groundingSpecList.forEach(item => {
          totalGroundWeightKg += item.weightKg;
          const tr = document.createElement('tr');
          tr.className = 'hover:bg-blue-600/5 transition';
          tr.innerHTML = `
            <td class="py-2 px-2.5 text-center font-bold cad-font border-r border-divider">${posCounter++}</td>
            <td class="py-2 px-3 font-medium text-left border-r border-divider">${item.name}</td>
            <td class="py-2 px-2.5 text-center font-extrabold cad-font border-r border-divider">${fmt(item.qty, 2)}</td>
            <td class="py-2 px-2.5 text-center text-muted">${item.unit}</td>
          `;
          tbody2.appendChild(tr);
        });

        tfoot2.innerHTML = `
          <tr>
            <td colspan="2" class="py-2 px-3 text-right border-r border-divider">Итого масса металла ЗУ:</td>
            <td colspan="2" class="py-2 px-2.5 text-center cad-font text-blue-600">${fmt(totalGroundWeightKg, 2)} кг</td>
          </tr>
        `;
      } else {
        groundSection.style.display = 'none';
      }
    }

export function recalculateAndRender() {
      const lenInput = document.getElementById('input-length');
      const widInput = document.getElementById('input-width');
      const gapInput = document.getElementById('input-joint-gap');
      const leadInput = document.getElementById('input-ground-lead');

      // Сначала проверяем именно введённые значения. Пустые поля и значения
      // вне диапазона не должны незаметно превращаться в допустимые.
      const rawL = Number.parseFloat(lenInput.value);
      const rawB = Number.parseFloat(widInput.value);
      const rawGap = Number.parseFloat(gapInput.value);
      const rawLead = Number.parseFloat(leadInput.value);

      const inputLengthMm = state.unit === 'mm' ? rawL : rawL * 1000;
      const inputWidthMm = state.unit === 'mm' ? rawB : rawB * 1000;

      const validation = validateInputParameters({
        ktpLengthMm: inputLengthMm,
        ktpWidthMm: inputWidthMm,
        jointGapMm: rawGap,
        groundLeadM: rawLead
      });
      if (!validation.valid) {
        showToast(validation.errors[0]);
        return;
      }

      // Нормализация выполняется только после успешной проверки исходных данных.
      const ktpLengthMm = Math.round(inputLengthMm);
      const ktpWidthMm = Math.round(inputWidthMm);

      state.ktpLengthMm = ktpLengthMm;
      state.ktpWidthMm = ktpWidthMm;
      state.jointGapMm = rawGap;
      state.groundLeadM = rawLead;

      state.variants = generateAllFoundationVariants(
        state.ktpLengthMm,
        state.ktpWidthMm,
        state.jointGapMm,
        state.groundLeadM,
        state.addCenterSupport
      );
      if (state.variants.length === 0) {
        state.selectedVariantIdx = 0;
        state.currentSolution = null;
        renderVariantsList();
        showToast('Не найден блок средней опоры с зазорами не менее 500 мм. Увеличьте габарит КТП или отключите среднюю опору.');
        return;
      }
      state.selectedVariantIdx = 0;
      state.currentSolution = state.variants[0];
      const resultValidation = validateSolution(state.currentSolution);
      if (!resultValidation.valid) { showToast(resultValidation.errors[0]); return; }

      renderVariantsList();
      updateStatsAndTables(state.currentSolution);
      renderCADDrawing(state.currentSolution);
    }

export function copyTextToClipboard(text, successMsg) {
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  document.body.appendChild(textarea);
  textarea.select();
  try { document.execCommand("copy"); showToast(successMsg); }
  catch { showToast("Не удалось скопировать в буфер обмена"); }
  document.body.removeChild(textarea);
}

export function initializeControls() {
      const lenInput = document.getElementById('input-length');
      const widInput = document.getElementById('input-width');
      const gapInput = document.getElementById('input-joint-gap');
      const leadInput = document.getElementById('input-ground-lead');
      const unitMmBtn = document.getElementById('unit-mm');
      const unitMBtn = document.getElementById('unit-m');
      const groundingToggle = document.getElementById('toggle-grounding');
      const centerSupportToggle = document.getElementById('toggle-center-support');
      const themeBtn = document.getElementById('btn-theme-toggle');
      const themeLabel = document.getElementById('theme-label');

      // Подпись кнопки показывает тему, на которую произойдёт переключение.
      themeLabel.textContent = state.theme === 'light' ? 'Тёмная тема' : 'Светлая тема';

      // Переключение единиц измерения (мм / м)
      unitMmBtn.addEventListener('click', () => {
        if (state.unit === 'mm') return;
        state.unit = 'mm';
        lenInput.step = '10';
        widInput.step = '10';
        lenInput.value = state.ktpLengthMm;
        widInput.value = state.ktpWidthMm;
        unitMmBtn.className = 'px-2.5 py-1 rounded-md text-xs font-bold bg-blue-600 text-white shadow-xs transition cursor-pointer';
        unitMBtn.className = 'px-2.5 py-1 rounded-md text-xs font-bold text-muted hover:text-main transition cursor-pointer';
      });

      unitMBtn.addEventListener('click', () => {
        if (state.unit === 'm') return;
        state.unit = 'm';
        lenInput.step = '0.05';
        widInput.step = '0.05';
        lenInput.value = (state.ktpLengthMm / 1000).toFixed(2);
        widInput.value = (state.ktpWidthMm / 1000).toFixed(2);
        unitMBtn.className = 'px-2.5 py-1 rounded-md text-xs font-bold bg-blue-600 text-white shadow-xs transition cursor-pointer';
        unitMmBtn.className = 'px-2.5 py-1 rounded-md text-xs font-bold text-muted hover:text-main transition cursor-pointer';
      });

      bindThemeToggle(themeBtn, themeLabel, () => renderCADDrawing(state.currentSolution));

      // Ввод параметров
      [lenInput, widInput, gapInput, leadInput].forEach(inp => {
        inp.addEventListener('input', recalculateAndRender);
      });

      centerSupportToggle.addEventListener('change', (e) => {
        state.addCenterSupport = e.target.checked;
        recalculateAndRender();
      });

      groundingToggle.addEventListener('change', (e) => {
        state.showGrounding = e.target.checked;
        updateStatsAndTables(state.currentSolution);
        renderCADDrawing(state.currentSolution);
      });

      // Управление зумом и панорамированием холста
      const viewport = document.getElementById('canvas-viewport');
      const zoomLevelEl = document.getElementById('zoom-level');

      const applyZoom = (newZoom) => {
        state.zoom = Math.min(4, Math.max(0.35, newZoom));
        zoomLevelEl.textContent = `${Math.round(state.zoom * 100)}%`;
        renderCADDrawing(state.currentSolution);
      };

      document.getElementById('zoom-in').addEventListener('click', () => applyZoom(state.zoom * 1.2));
      document.getElementById('zoom-out').addEventListener('click', () => applyZoom(state.zoom / 1.2));
      document.getElementById('zoom-reset').addEventListener('click', () => {
        state.panX = 0;
        state.panY = 0;
        applyZoom(1);
      });

      viewport.addEventListener('wheel', (e) => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.12 : 0.88;
        applyZoom(state.zoom * factor);
      }, { passive: false });

      // Pointer Events обеспечивают панорамирование мышью и касанием на мобильных устройствах.
      viewport.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        state.isDragging = true;
        state.dragStartX = e.clientX - state.panX;
        state.dragStartY = e.clientY - state.panY;
        viewport.setPointerCapture(e.pointerId);
      });

      viewport.addEventListener('pointermove', (e) => {
        if (!state.isDragging) return;
        state.panX = e.clientX - state.dragStartX;
        state.panY = e.clientY - state.dragStartY;
        renderCADDrawing(state.currentSolution);
      });

      const stopDragging = () => { state.isDragging = false; };
      viewport.addEventListener('pointerup', stopDragging);
      viewport.addEventListener('pointercancel', stopDragging);
      viewport.addEventListener('lostpointercapture', stopDragging);

      // Скачивание DXF
      document.getElementById('btn-export-dxf').addEventListener('click', () => {
        if (!state.currentSolution) return;
        const dxfText = generateDXF(state.currentSolution);
        const blob = new Blob([dxfText], { type: 'application/dxf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `KTP_FBS_${state.currentSolution.ktpL}x${state.currentSolution.ktpB}.dxf`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('Файл DXF успешно сформирован и скачан');
      });

      // Копирование скрипта AutoCAD (1:50) в буфер обмена
      document.getElementById('btn-copy-acad').addEventListener('click', () => {
        if (!state.currentSolution) return;
        const script = generateAutoCADCommandScript(state.currentSolution);
        copyTextToClipboard(
          script,
          'Скопировано для AutoCAD (1:50)! В AutoCAD нажмите F2 -> Ctrl+V -> укажите точку вставки мышью'
        );
      });

      // Копирование спецификаций в Excel.
      document.getElementById('btn-copy-table').addEventListener('click', () => {
        if (!state.currentSolution) return;
        copyTextToClipboard(buildSpecificationTSV(state.currentSolution, state.showGrounding), 'Обе спецификации скопированы в буфер для вставки в Excel');
      });

      // Первичный расчёт и отрисовка при запуске
      recalculateAndRender();
}

document.addEventListener("DOMContentLoaded", initializeControls);
