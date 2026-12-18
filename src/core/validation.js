/** Проверка исходных геометрических параметров до запуска оптимизатора. */
export function validateInputParameters({ ktpLengthMm, ktpWidthMm, jointGapMm, groundLeadM }) {
  const errors = [];
  if (!Number.isFinite(ktpLengthMm) || ktpLengthMm < 500) errors.push("Длина рамы должна быть не менее 500 мм.");
  if (!Number.isFinite(ktpWidthMm) || ktpWidthMm < 500) errors.push("Ширина рамы должна быть не менее 500 мм.");
  if (!Number.isFinite(jointGapMm) || jointGapMm < 0 || jointGapMm > 50) errors.push("Шов блоков должен быть в диапазоне 0–50 мм.");
  if (!Number.isFinite(groundLeadM) || groundLeadM < 0 || groundLeadM > 50) errors.push("Длина подводов ЗУ должна быть в диапазоне 0–50 м.");
  return { valid: errors.length === 0, errors };
}

/** Базовая проверка целостности результата; не является расчётом несущей способности. */
export function validateSolution(solution) {
  if (!solution) return { valid: false, errors: ["Оптимизатор не сформировал вариант раскладки."] };
  const errors = [];
  for (const key of ["fundL", "fundB", "ktpL", "ktpB", "totalBlocks"]) {
    if (!Number.isFinite(solution[key]) || solution[key] <= 0) errors.push("Некорректное значение результата: " + key + ".");
  }
  if (!Array.isArray(solution.placedBlocks) || solution.placedBlocks.length === 0) errors.push("Вариант не содержит размещённых блоков.");
  return { valid: errors.length === 0, errors };
}
