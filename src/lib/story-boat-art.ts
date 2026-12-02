export type BoatColors = { outline: string; hull: string; deck: string; sail: string; sailShade: string; foam: string };
/** Shared transparent boat artwork; the water is always painted by the map, never by the boat. */
export function boatColors(element: Element): BoatColors {
  const css = getComputedStyle(element);
  return {
    outline: css.getPropertyValue('--boat-outline').trim(), hull: css.getPropertyValue('--boat-hull').trim(),
    deck: css.getPropertyValue('--boat-deck').trim(), sail: css.getPropertyValue('--boat-sail').trim(),
    sailShade: css.getPropertyValue('--boat-sail-shade').trim(), foam: css.getPropertyValue('--boat-foam').trim(),
  };
}
export function drawStoryBoat(ctx: CanvasRenderingContext2D, x: number, y: number, time: number, moving: boolean, colors: BoatColors) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + Math.sin(time * 2.4) * 1.5));
  // Small ripples meet the hull; no rectangular water patch or surrounding frame.
  ctx.strokeStyle = colors.foam; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(0, 10, 33 + Math.sin(time * 2) * 2, 6, 0, 0.1, Math.PI - 0.1); ctx.stroke();
  if (moving) {
    ctx.globalAlpha = 0.6;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(0, 17 + i * 6, 23 + i * 4, 4, 0, 0, Math.PI); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = colors.outline;
  ctx.beginPath(); ctx.moveTo(-33, -7); ctx.quadraticCurveTo(0, -15, 34, -7); ctx.lineTo(22, 14); ctx.quadraticCurveTo(0, 21, -22, 14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = colors.hull;
  ctx.beginPath(); ctx.moveTo(-29, -3); ctx.lineTo(29, -3); ctx.lineTo(20, 11); ctx.quadraticCurveTo(0, 17, -20, 11); ctx.closePath(); ctx.fill();
  ctx.fillStyle = colors.deck; ctx.beginPath(); ctx.ellipse(0, -5, 28, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = colors.outline; ctx.lineWidth = 1;
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 9, -8); ctx.lineTo(i * 9, -2); ctx.stroke(); }
  ctx.fillStyle = colors.outline; ctx.fillRect(7, -58, 4, 54);
  const flutter = Math.sin(time * 2.2) * 2;
  ctx.fillStyle = colors.sail;
  ctx.beginPath(); ctx.moveTo(12, -55); ctx.quadraticCurveTo(34 + flutter, -42, 37, -18); ctx.lineTo(12, -18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = colors.sailShade;
  ctx.beginPath(); ctx.moveTo(6, -46); ctx.quadraticCurveTo(-12 + flutter, -37, -20, -19); ctx.lineTo(6, -19); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = colors.outline; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(9, -55); ctx.lineTo(29, -4); ctx.moveTo(8, -46); ctx.lineTo(-23, -4); ctx.stroke();
  ctx.fillStyle = colors.deck; ctx.fillRect(11, -57, 12, 4);
  ctx.restore();
}