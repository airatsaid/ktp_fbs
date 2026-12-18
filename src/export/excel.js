/** Формирует табличный текст спецификаций с разделителями TAB для Excel. */
export function buildSpecificationTSV(sol, showGrounding = true) {
  if (!sol) return "";
  const fmt = (n, d = 2) => n.toFixed(d).replace(".", ",");
  const lines = ["1. Спецификация элементов фундамента и обвязки блоков ФБС", "Поз.\\tНаименование и марка\\tКол-во\\tЕд. изм."];
  let pos = 1;
  sol.blockSpecList.forEach(item => lines.push(`${pos++}\\t${item.fullName}\\t${item.count}\\tшт.`));
  sol.strappingSpecList.forEach(item => lines.push(`${pos++}\\t${item.name}\\t${fmt(item.qty, 2)}\\t${item.unit}`));
  if (showGrounding) {
    lines.push("", "2. Спецификация материалов для контура заземления КТП", "Поз.\\tНаименование и марка\\tКол-во\\tЕд. изм.");
    sol.groundingSpecList.forEach(item => lines.push(`${pos++}\\t${item.name}\\t${fmt(item.qty, 2)}\\t${item.unit}`));
  }
  return lines.join("\\n");
}
