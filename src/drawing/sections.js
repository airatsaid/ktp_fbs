/** SVG-геометрия угловых элементов обвязки и блоков ФБС. */
export function drawAngleSvg(colors, vx, vy, dx, dy, leg, thick) {
  const pts = [
    `${vx},${vy}`,
    `${vx + dx * leg},${vy}`,
    `${vx + dx * leg},${vy + dy * thick}`,
    `${vx + dx * thick},${vy + dy * thick}`,
    `${vx + dx * thick},${vy + dy * leg}`,
    `${vx},${vy + dy * leg}`
  ].join(" ");
  return `<polygon points="${pts}" fill="${colors.angleFill}" stroke="${colors.angleStroke}" stroke-width="10" stroke-linejoin="miter" />`;
}

export function renderBlockSectionsSvg(placedBlocks, colors) {
  return placedBlocks.map(blk => {
    const parts = [`<rect x="${blk.x}" y="${blk.y}" width="${blk.w}" height="${blk.h}" fill="${colors.blockFill}" stroke="${colors.blockStroke}" stroke-width="16" />`];
    if (blk.orientation === "horizontal") {
      parts.push(`<rect x="${blk.x}" y="${blk.y + blk.h * 0.32}" width="32" height="${blk.h * 0.36}" fill="none" stroke="${colors.blockStroke}" stroke-width="10" />`);
      parts.push(`<rect x="${blk.x + blk.w - 32}" y="${blk.y + blk.h * 0.32}" width="32" height="${blk.h * 0.36}" fill="none" stroke="${colors.blockStroke}" stroke-width="10" />`);
      parts.push(`<text x="${blk.x + blk.w / 2}" y="${blk.y + blk.h / 2 + 34}" text-anchor="middle" fill="${colors.blockStroke}" font-family="JetBrains Mono, monospace" font-style="italic" font-size="95" font-weight="700">${blk.length}</text>`);
    } else {
      parts.push(`<rect x="${blk.x + blk.w * 0.32}" y="${blk.y}" width="${blk.w * 0.36}" height="32" fill="none" stroke="${colors.blockStroke}" stroke-width="10" />`);
      parts.push(`<rect x="${blk.x + blk.w * 0.32}" y="${blk.y + blk.h - 32}" width="${blk.w * 0.36}" height="32" fill="none" stroke="${colors.blockStroke}" stroke-width="10" />`);
      const cx = blk.x + blk.w / 2, cy = blk.y + blk.h / 2;
      parts.push(`<text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="middle" transform="rotate(-90 ${cx} ${cy})" fill="${colors.blockStroke}" font-family="JetBrains Mono, monospace" font-style="italic" font-size="95" font-weight="700">${blk.length}</text>`);
    }
    return parts.join("\\n");
  }).join("\\n");
}

export function renderFoundationOutlineSvg(sol, colors) {
  return `<rect x="0" y="0" width="${sol.fundL}" height="${sol.fundB}" fill="none" stroke="${colors.fundStroke}" stroke-width="20" />`;
}
