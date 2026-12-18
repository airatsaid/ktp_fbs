import { GROUND_OFFSET } from "../data/standards.js";
import { drawAngleSvg } from "./sections.js";

/** Отрисовка контура заземления, электродов и двух подводов к раме КТП. */
export function renderGroundingSvg(sol, colors, drawDimHorizontal) {
  const gx = -GROUND_OFFSET, gy = -GROUND_OFFSET, gw = sol.groundL, gh = sol.groundB;
  const parts = [`<rect x="${gx}" y="${gy}" width="${gw}" height="${gh}" fill="none" stroke="${colors.groundStroke}" stroke-width="18" />`];
  const electrodes = [
    [gx, gy, 1, 1], [gx + gw / 2, gy, 1, 1], [gx + gw, gy, -1, 1],
    [gx, gy + gh / 2, 1, -1], [gx + gw, gy + gh / 2, -1, 1],
    [gx, gy + gh, 1, -1], [gx + gw / 2, gy + gh, 1, -1], [gx + gw, gy + gh, -1, -1]
  ];
  electrodes.forEach(([ex, ey, dx, dy]) => parts.push(drawAngleSvg(colors, ex, ey, dx, dy, 220, 36)));
  const leadY1 = sol.ktpY + sol.ktpB * 0.35, leadY2 = sol.ktpY + sol.ktpB * 0.65;
  parts.push(`<line x1="${gx}" y1="${leadY1}" x2="${sol.ktpX}" y2="${leadY1}" stroke="${colors.groundStroke}" stroke-width="16" />`);
  parts.push(`<circle cx="${gx}" cy="${leadY1}" r="28" fill="${colors.groundStroke}" />`);
  parts.push(`<line x1="${gx + gw}" y1="${leadY2}" x2="${sol.ktpX + sol.ktpL}" y2="${leadY2}" stroke="${colors.groundStroke}" stroke-width="16" />`);
  parts.push(`<circle cx="${gx + gw}" cy="${leadY2}" r="28" fill="${colors.groundStroke}" />`);
  parts.push(drawDimHorizontal(gx, 0, gy + 260, `${GROUND_OFFSET} мм`, colors.dimLine));
  return parts.join("\\n");
}
