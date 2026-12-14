export interface CardPose {
  x: number;
  y: number;
  z: number;
  rotateX: number;
  rotateY: number;
  rotateZ: number;
  scale: number;
  opacity: number;
}

/**
 * Arrangement 1: Curved horizontal cylinder ribbon (radius ~1400px)
 * passing in front of the main serif headline on load.
 */
export function getRibbonLayout(
  index: number,
  total: number,
  vw: number,
  vh: number
): CardPose {
  const radius = Math.min(1400, Math.max(920, vw * 0.98));
  const spreadDeg = 132;
  const t = total > 1 ? index / (total - 1) - 0.5 : 0;
  const angleDeg = t * spreadDeg;
  const angleRad = (angleDeg * Math.PI) / 180;

  const x = Math.sin(angleRad) * radius;
  const z = Math.cos(angleRad) * radius - radius + 120;
  const y = Math.sin(t * Math.PI * 1.4) * Math.min(36, vh * 0.04) + vh * 0.16;

  return {
    x,
    y,
    z,
    rotateX: 4,
    rotateY: -angleDeg * 0.85,
    rotateZ: t * -6,
    scale: vw < 1100 ? 0.74 : 0.86,
    opacity: 1,
  };
}

/**
 * Arrangement 2: Diagonal tilted strip along the top
 * (rotateZ -8deg, scale 0.6) so the main headline is fully revealed.
 */
export function getDiagonalStripLayout(
  index: number,
  total: number,
  vw: number,
  vh: number
): CardPose {
  const spacing = Math.max(138, Math.min(195, (vw * 1.15) / Math.min(total, 12)));
  const centerOffset = index - (total - 1) / 2;
  const x = centerOffset * spacing;
  const slopeY = x * -0.14;
  const y = -vh * 0.34 + slopeY;

  return {
    x,
    y,
    z: -120 - Math.abs(centerOffset) * 14,
    rotateX: 6,
    rotateY: -10,
    rotateZ: -8,
    scale: 0.6,
    opacity: 0.96,
  };
}

/**
 * Arrangement 3: Deep 3D fanned wallet deck running diagonally
 * positioned center-right so left serif headline and right filter list stay clear.
 */
export function getFannedDeckLayout(
  index: number,
  total: number,
  vw: number,
  vh: number
): CardPose {
  const stepX = vw < 1100 ? 20 : 28;
  const stepY = vw < 1100 ? -14 : -19;
  const stepZ = -58;
  const centerIdx = (total - 1) / 2;
  const delta = index - centerIdx;

  const baseX = Math.min(180, vw * 0.12);
  const baseY = -vh * 0.06;

  return {
    x: baseX + delta * stepX,
    y: baseY + delta * stepY,
    z: delta * stepZ,
    rotateX: 8,
    rotateY: -35,
    rotateZ: -4,
    scale: vw < 1100 ? 0.72 : 0.82,
    opacity: index < 12 ? 1 : 0.7,
  };
}

/**
 * Arrangement 4: Flat 4-column grid for the 12 core modules.
 * Fits cleanly below the "Pilih modul kerjamu" header with zero edge clipping.
 */
export function getGridLayout(
  index: number,
  _total: number,
  vw: number,
  vh: number
): CardPose {
  if (index >= 12) {
    return {
      x: 0,
      y: vh * 0.45,
      z: -420,
      rotateX: 0,
      rotateY: 0,
      rotateZ: 0,
      scale: 0.35,
      opacity: 0,
    };
  }

  const cols = vw < 1024 ? 3 : 4;
  const rows = Math.ceil(12 / cols);
  const col = index % cols;
  const row = Math.floor(index / cols);

  const topReserve = 178;
  const bottomReserve = 34;
  const availH = Math.max(400, vh - topReserve - bottomReserve);
  const availW = Math.min(vw - 160, 1060);
  const gapX = vw < 1024 ? 18 : 26;
  const cardBaseW = 320;
  const cardBaseH = cardBaseW / 1.586;
  const captionH = 38;
  const slotW = (availW - gapX * (cols - 1)) / cols;

  const scaleByW = slotW / cardBaseW;
  const scaleByH = (availH / rows - 22) / (cardBaseH + captionH);
  const scale = Math.min(0.74, Math.max(0.46, Math.min(scaleByW, scaleByH)));

  const cardRenderW = cardBaseW * scale;
  const cardRenderH = (cardBaseH + captionH) * scale;
  const rowPitch = cardRenderH + 22;
  const colPitch = cardRenderW + gapX;

  const gridW = (cols - 1) * colPitch;
  const gridH = (rows - 1) * rowPitch;
  const centerYOffset = (topReserve - bottomReserve) / 2;

  return {
    x: -gridW / 2 + col * colPitch,
    y: centerYOffset - gridH / 2 + row * rowPitch,
    z: 0,
    rotateX: 0,
    rotateY: 0,
    rotateZ: 0,
    scale,
    opacity: 1,
  };
}

/**
 * Section 2: Gentle concave arc behind the closing CTA headline.
 */
export function getConcaveArcLayout(index: number, total: number, vw: number): CardPose {
  const t = total > 1 ? index / (total - 1) - 0.5 : 0;
  const radius = Math.min(1150, Math.max(680, vw * 0.82));
  const angleDeg = t * 92;
  const angleRad = (angleDeg * Math.PI) / 180;

  return {
    x: Math.sin(angleRad) * radius,
    y: -Math.cos(angleRad) * 110 + 70,
    z: -Math.cos(angleRad) * 260,
    rotateX: 6,
    rotateY: angleDeg * 0.55,
    rotateZ: t * 10,
    scale: vw < 768 ? 0.62 : 0.78,
    opacity: 0.72,
  };
}
