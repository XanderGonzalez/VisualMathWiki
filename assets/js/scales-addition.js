(function () {
  function initScalesAddition() {
    const containerId = 'scales-addition';
    const container = document.getElementById(containerId);
    if (!container || typeof GardenJXG === 'undefined') return;

    const PALETTE = GardenJXG.getPalette(container);
    const board = GardenJXG.createBoard(containerId, [0, 9.8, 14.6, 0], 520, 350);

    const colorA = PALETTE.primary || PALETTE.blue || '#3391ff';
    const colorB = PALETTE.secondary || PALETTE.amber || '#f59e0b';
    const colorC = PALETTE.accent || PALETTE.green || '#10b981';
    const ink = PALETTE.text || PALETTE.fg || '#e8e6e3';
    const muted = PALETTE.muted || PALETTE.border || '#6b7280';
    const bg = PALETTE.bg || '#181a1b';

    // State variables (integers in [-4, 4])
    let valA = 3;
    let valB = -2;
    const clamp = (v) => Math.max(-4, Math.min(4, v));

    // Guided pulse index: 0 (a +1) -> 1 (a -1) -> 2 (b +1) -> 3 (b -1) -> 4 (done)
    let pulseStep = 0;
    const hitZones = [];

    // Large Top Equation Readout
    board.create('text', [7.3, 8.85, () => {
      const c = valA + valB;
      const bStr = valB < 0 ? `(${valB})` : `${valB}`;
      return `${valA} + ${bStr} = ${c}`;
    }], {
      anchorX: 'middle',
      fontSize: 28,
      color: ink,
      cssStyle: 'font-weight:bold; letter-spacing: 0.02em;',
      highlight: false,
      fixed: true
    });

    // Reset Button (top-right)
    const resetBtn = board.create('text', [14.0, 9.0, '↺ Reset'], {
      anchorX: 'right',
      fontSize: 12,
      color: muted,
      highlightColor: ink,
      cssStyle: 'cursor:pointer; font-weight:600;',
      fixed: false
    });
    resetBtn.on('over', () => { container.style.cursor = 'pointer'; });
    resetBtn.on('out', () => { container.style.cursor = 'default'; });
    resetBtn.on('down', () => {
      valA = 0;
      valB = 0;
      pulseStep = 0;
      syncZoneStyles();
      board.update();
    });

    // Helper: Balance scale assembly
    function createBalanceScale(cx, cy, labelFn, titleColor, getLeftLoad, getRightLoad, radPerUnit) {
      const halfArm = 1.95;
      const panHalfW = 0.78;
      const hangerLen = 0.62;

      board.create('text', [cx, cy + 1.48, labelFn], {
        anchorX: 'middle',
        fontSize: 12,
        color: titleColor,
        cssStyle: 'font-weight:bold',
        highlight: false,
        fixed: true
      });

      // Base & Pillar
      board.create('polygon', [
        [cx - 0.7, cy - 1.32],
        [cx + 0.7, cy - 1.32],
        [cx + 0.45, cy - 1.14],
        [cx - 0.45, cy - 1.14]
      ], {
        fillColor: muted,
        fillOpacity: 0.85,
        borders: { strokeColor: muted, strokeWidth: 1, highlight: false },
        vertices: { visible: false },
        highlight: false,
        fixed: true
      });

      board.create('segment', [[cx, cy - 1.14], [cx, cy]], {
        strokeColor: muted,
        strokeWidth: 3,
        highlight: false,
        fixed: true
      });

      const getTheta = () => {
        const net = getLeftLoad() - getRightLoad();
        return Math.max(-0.42, Math.min(0.42, net * radPerUnit));
      };

      const leftTip = board.create('point', [
        () => cx - halfArm * Math.cos(getTheta()),
        () => cy - halfArm * Math.sin(getTheta())
      ], { visible: false });

      const rightTip = board.create('point', [
        () => cx + halfArm * Math.cos(getTheta()),
        () => cy + halfArm * Math.sin(getTheta())
      ], { visible: false });

      board.create('segment', [leftTip, rightTip], {
        strokeColor: ink,
        strokeWidth: 2.5,
        highlight: false,
        fixed: true
      });

      board.create('point', [cx, cy], {
        size: 2.5,
        fillColor: ink,
        strokeColor: bg,
        name: '',
        highlight: false,
        fixed: true,
        showInfobox: false
      });

      const leftPan = board.create('point', [
        () => leftTip.X(),
        () => leftTip.Y() - hangerLen
      ], { visible: false });

      const rightPan = board.create('point', [
        () => rightTip.X(),
        () => rightTip.Y() - hangerLen
      ], { visible: false });

      board.create('segment', [leftTip, leftPan], { strokeColor: muted, strokeWidth: 1, highlight: false, fixed: true });
      board.create('segment', [rightTip, rightPan], { strokeColor: muted, strokeWidth: 1, highlight: false, fixed: true });

      board.create('segment', [
        [() => leftPan.X() - panHalfW, () => leftPan.Y()],
        [() => leftPan.X() + panHalfW, () => leftPan.Y()]
      ], { strokeColor: ink, strokeWidth: 2, highlight: false, fixed: true });

      board.create('segment', [
        [() => rightPan.X() - panHalfW, () => rightPan.Y()],
        [() => rightPan.X() + panHalfW, () => rightPan.Y()]
      ], { strokeColor: ink, strokeWidth: 2, highlight: false, fixed: true });

      return { leftPan, rightPan };
    }

    // Helper: Non-interactive weight blocks
    function createWeightStack(panPoint, maxCount, xOffset, color, getCount) {
      const halfW = 0.16;
      const stepY = 0.24;

      for (let i = 0; i < maxCount; i++) {
        board.create('polygon', [
          [() => panPoint.X() + xOffset - halfW, () => panPoint.Y() + i * stepY + 0.03],
          [() => panPoint.X() + xOffset + halfW, () => panPoint.Y() + i * stepY + 0.03],
          [() => panPoint.X() + xOffset + halfW, () => panPoint.Y() + i * stepY + 0.22],
          [() => panPoint.X() + xOffset - halfW, () => panPoint.Y() + i * stepY + 0.22]
        ], {
          fillColor: color,
          fillOpacity: 0.92,
          borders: { strokeColor: ink, strokeWidth: 0.75, highlight: false },
          vertices: { visible: false },
          visible: () => getCount() > i,
          highlight: false,
          layer: 5,
          fixed: true
        });
      }
    }

    // Helper: Clickable / tappable hit-zone with sequential pulse
    function createPanHitZone(stepIndex, panPoint, signLabel, accentColor, canClick, onClick) {
      const halfW = 0.85;

      board.create('text', [
        () => panPoint.X(),
        () => panPoint.Y() + 1.18,
        signLabel
      ], {
        anchorX: 'middle',
        fontSize: 12,
        color: accentColor,
        cssStyle: 'font-weight:bold; pointer-events:none; user-select:none;',
        highlight: false,
        layer: 8,
        fixed: true
      });

      const zone = board.create('polygon', [
        [() => panPoint.X() - halfW, () => panPoint.Y() - 0.12],
        [() => panPoint.X() + halfW, () => panPoint.Y() - 0.12],
        [() => panPoint.X() + halfW, () => panPoint.Y() + 1.36],
        [() => panPoint.X() - halfW, () => panPoint.Y() + 1.36]
      ], {
        fillColor: accentColor,
        fillOpacity: 0.06,
        highlight: false,
        borders: {
          strokeColor: muted,
          strokeWidth: 1,
          dash: 1,
          highlight: false
        },
        vertices: { visible: false, fixed: true },
        hasInnerPoints: true,
        layer: 9,
        fixed: false
      });

      hitZones.push({ zone, stepIndex, accentColor });

      zone.on('over', () => {
        container.style.cursor = canClick() ? 'pointer' : 'not-allowed';
      });
      zone.on('out', () => {
        container.style.cursor = 'default';
      });
      zone.on('down', () => {
        onClick();
        if (pulseStep === stepIndex) {
          pulseStep += 1;
          syncZoneStyles();
        }
        container.style.cursor = canClick() ? 'pointer' : 'not-allowed';
      });
    }

    // Scale 1: a (Top-Left)
    const incA = () => { valA = clamp(valA + 1); board.update(); };
    const decA = () => { valA = clamp(valA - 1); board.update(); };

    const scaleA = createBalanceScale(
      3.6, 6.1,
      () => `a = ${valA}`,
      colorA,
      () => Math.max(0, valA),
      () => Math.max(0, -valA),
      0.085
    );
    createWeightStack(scaleA.leftPan, 4, 0, colorA, () => Math.max(0, valA));
    createWeightStack(scaleA.rightPan, 4, 0, colorA, () => Math.max(0, -valA));
    createPanHitZone(0, scaleA.leftPan, '+1', colorA, () => valA < 4, incA);
    createPanHitZone(1, scaleA.rightPan, '−1', colorA, () => valA > -4, decA);

    // Scale 2: b (Top-Right)
    const incB = () => { valB = clamp(valB + 1); board.update(); };
    const decB = () => { valB = clamp(valB - 1); board.update(); };

    const scaleB = createBalanceScale(
      11.0, 6.1,
      () => `b = ${valB}`,
      colorB,
      () => Math.max(0, valB),
      () => Math.max(0, -valB),
      0.085
    );
    createWeightStack(scaleB.leftPan, 4, 0, colorB, () => Math.max(0, valB));
    createWeightStack(scaleB.rightPan, 4, 0, colorB, () => Math.max(0, -valB));
    createPanHitZone(2, scaleB.leftPan, '+1', colorB, () => valB < 4, incB);
    createPanHitZone(3, scaleB.rightPan, '−1', colorB, () => valB > -4, decB);

    // Scale 3: a + b (Bottom-Center)
    const scaleC = createBalanceScale(
      7.3, 2.45,
      () => `a + b = ${valA + valB}`,
      colorC,
      () => Math.max(0, valA) + Math.max(0, valB),
      () => Math.max(0, -valA) + Math.max(0, -valB),
      0.044
    );
    createWeightStack(scaleC.leftPan, 4, -0.24, colorA, () => Math.max(0, valA));
    createWeightStack(scaleC.leftPan, 4, 0.24, colorB, () => Math.max(0, valB));
    createWeightStack(scaleC.rightPan, 4, -0.24, colorA, () => Math.max(0, -valA));
    createWeightStack(scaleC.rightPan, 4, 0.24, colorB, () => Math.max(0, -valB));

    function syncZoneStyles() {
      for (let i = 0; i < hitZones.length; i++) {
        const item = hitZones[i];
        const isActive = item.stepIndex === pulseStep;
        item.zone.setAttribute({
          strokeColor: isActive ? item.accentColor : muted,
          strokeWidth: isActive ? 2 : 1,
          dash: isActive ? 0 : 1
        });
      }
    }
    syncZoneStyles();

    // Update inline CSS style.fillOpacity directly so mobile SVG renderers animate reliably
let startTime = null;
function animatePulse(timestamp) {
if (!document.body.contains(container)) return;
if (!startTime) startTime = timestamp;
const now = document.timeline ? document.timeline.currentTime : performance.now();
const cyclePos = (now % 1800) / 1800;
const wave = 0.5 + 0.5 * Math.cos(cyclePos * Math.PI * 2);
for (let i = 0; i < hitZones.length; i++) {
const item = hitZones[i];
const node = item.zone.rendNode;
if (!node) continue;
if (item.stepIndex === pulseStep) {
node.style.fillOpacity = (0.06 + 0.30 * wave).toFixed(3);
} else {
node.style.fillOpacity = '0.06';
}
}
requestAnimationFrame(animatePulse);
}
requestAnimationFrame(animatePulse);
}
if (document.readyState === 'loading') {
document.addEventListener('DOMContentLoaded', initScalesAddition);
} else {
initScalesAddition();
}
})();