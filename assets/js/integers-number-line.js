document.addEventListener("DOMContentLoaded", () => {
  const containerId = "integers-number-line";
  const container = document.getElementById(containerId);

  if (!container || typeof JXG === "undefined" || !window.GardenJXG) return;

  const W = 520;
  const H = 150;
  const X_MAX = 14.6;
  const Y_MAX = 4.2;

  const pxToX = (px) => (px / W) * X_MAX;
  const pxToY = (px) => (px / H) * Y_MAX;

  const PALETTE = GardenJXG.getPalette(container);
  const board = GardenJXG.createShortBoard(
    containerId,
    new Array(0, Y_MAX, X_MAX, 0),
  );

  container.style.touchAction = "pan-x pan-y";
  const scrollWrapper = container.closest(".jxg-scroll-wrapper");
  if (scrollWrapper) {
    scrollWrapper.style.overflowX = "auto";
    scrollWrapper.style.webkitOverflowScrolling = "touch";
    scrollWrapper.style.scrollbarWidth = "auto";
  }

  const getColors = GardenJXG.createColorGetter(PALETTE);
  const activeColors = getColors(false);
  const dimmedColors = getColors(true);

  const ORIGIN_X = 7.3;
  const UNIT_W = 0.98;
  const MIN_INT = -6;
  const MAX_INT = 6;
  const LINE_Y = 1.45;
  const TOP_Y = 3.35;

  const toBoardX = (n) => ORIGIN_X + n * UNIT_W;
  const clampInt = (n) => Math.max(MIN_INT, Math.min(MAX_INT, n));

  function formatInt(n) {
    if (n === 0) return "0";
    return n < 0 ? "−" + Math.abs(n) : String(n);
  }

  let value = 0;
  const stages = GardenJXG.createStageTracker(
    new Array("plus", "minus", "done"),
  );

  function buildRoundedRect(cx, cy, wPx, hPx, rPx) {
    const pts = new Array();
    const hw = wPx / 2 - rPx;
    const hh = hPx / 2 - rPx;
    const corners = new Array(
      { x: hw, y: hh, start: 0, end: Math.PI / 2 },
      { x: -hw, y: hh, start: Math.PI / 2, end: Math.PI },
      { x: -hw, y: -hh, start: Math.PI, end: 1.5 * Math.PI },
      { x: hw, y: -hh, start: 1.5 * Math.PI, end: 2 * Math.PI },
    );

    for (let c = 0; c < corners.length; c++) {
      const corner = corners.at(c);
      for (let i = 0; i <= 5; i++) {
        const a = corner.start + (i / 5) * (corner.end - corner.start);
        pts.push(
          new Array(
            cx + pxToX(corner.x + rPx * Math.cos(a)),
            cy + pxToY(corner.y + rPx * Math.sin(a)),
          ),
        );
      }
    }
    return pts;
  }

  function setPolygonStroke(poly, color, width) {
    if (!poly || !poly.borders) return;
    for (let i = 0; i < poly.borders.length; i++) {
      poly.borders.at(i).setAttribute({
        strokeColor: color,
        strokeWidth: width,
      });
    }
  }

  function createStepButton(cx, cy, symbol, colorKey, onPress) {
    const pulseHalo = board.create(
      "polygon",
      buildRoundedRect(cx, cy, 48, 40, 10),
      {
        fillColor: activeColors[colorKey],
        fillOpacity: 0,
        hasInnerPoints: false,
        vertices: { visible: false, fixed: true },
        borders: { visible: false },
        visible: false,
        highlight: false,
        fixed: true,
        layer: 5,
      },
    );
    if (pulseHalo.rendNode) pulseHalo.rendNode.style.pointerEvents = "none";

    const box = board.create("polygon", buildRoundedRect(cx, cy, 34, 28, 7), {
      fillColor: activeColors[colorKey],
      fillOpacity: 0.14,
      hasInnerPoints: false,
      vertices: { visible: false, fixed: true },
      borders: {
        strokeColor: activeColors[colorKey],
        strokeWidth: 1.8,
        highlight: false,
        fixed: true,
      },
      highlight: false,
      fixed: true,
      layer: 6,
    });
    if (box.rendNode) box.rendNode.style.pointerEvents = "none";

    const label = GardenJXG.createText(
      board,
      new Array(cx, cy - 0.04),
      symbol,
      "operator",
      {
        fontSize: 20,
        color: activeColors[colorKey],
        layer: 7,
      },
    );
    if (label.rendNode) label.rendNode.style.pointerEvents = "none";

    const hitZone = board.create(
      "polygon",
      buildRoundedRect(cx, cy, 52, 42, 10),
      {
        fillColor: "#000000",
        fillOpacity: 0.001,
        hasInnerPoints: true,
        vertices: { visible: false, fixed: true },
        borders: { visible: false },
        highlight: false,
        fixed: true,
        layer: 8,
      },
    );
    if (hitZone.rendNode) {
      hitZone.rendNode.style.cursor = "pointer";
      GardenJXG.onTap(hitZone.rendNode, onPress);
    }

    return { pulseHalo, box, label, hitZone, colorKey };
  }

  // 1. Top Control Row: "-" button, integer readout, "+" button, Reset
  const minusBtn = createStepButton(5.35, TOP_Y, "−", "red", () => {
    if (value > MIN_INT) {
      value = clampInt(value - 1);
    }
    stages.advanceFrom("plus");
    stages.advanceFrom("minus");
    updateScene();
  });

  const plusBtn = createStepButton(9.25, TOP_Y, "+", "c", () => {
    if (value < MAX_INT) {
      value = clampInt(value + 1);
    }
    stages.advanceFrom("plus");
    updateScene();
  });

  GardenJXG.createText(
    board,
    new Array(ORIGIN_X, TOP_Y - 0.04),
    () => {
      const valCol =
        value > 0
          ? activeColors.c
          : value < 0
            ? activeColors.red
            : activeColors.a;
      const shownCol = stages.is("done")
        ? valCol
        : value > 0
          ? dimmedColors.c
          : value < 0
            ? dimmedColors.red
            : dimmedColors.a;
      return `<span style="color:${shownCol}">${formatInt(value)}</span>`;
    },
    "equation",
    { fontSize: 24, color: activeColors.primary },
  );

  GardenJXG.createResetButton(board, PALETTE, new Array(14.0, TOP_Y), () => {
    value = 0;
    stages.reset();
    updateScene();
  });

  // 2. Integer Number Line Axis & Ticks (-6 to 6)
  board.create(
    "arrow",
    new Array(
      new Array(toBoardX(MIN_INT - 0.65), LINE_Y),
      new Array(toBoardX(MAX_INT + 0.72), LINE_Y),
    ),
    {
      strokeColor: activeColors.subtext,
      strokeWidth: 1.8,
      firstArrow: true,
      lastArrow: true,
      highlight: false,
      fixed: true,
      point1: { fixed: true, visible: false },
      point2: { fixed: true, visible: false },
    },
  );

  const tickLabels = new Array();
  for (let n = MIN_INT; n <= MAX_INT; n++) {
    const isZero = n === 0;
    board.create(
      "segment",
      new Array(
        new Array(toBoardX(n), LINE_Y + (isZero ? 0.28 : 0.19)),
        new Array(toBoardX(n), LINE_Y - (isZero ? 0.28 : 0.19)),
      ),
      {
        strokeColor: isZero ? activeColors.primary : activeColors.subtext,
        strokeWidth: isZero ? 2.1 : 1.3,
        highlight: false,
        fixed: true,
        point1: { fixed: true, visible: false },
        point2: { fixed: true, visible: false },
      },
    );

    const lbl = GardenJXG.createText(
      board,
      new Array(toBoardX(n), LINE_Y - 0.6),
      formatInt(n),
      "caption",
      {
        fontSize: 11,
        color: isZero ? activeColors.primary : activeColors.subtext,
      },
    );
    tickLabels.push({ n, lbl });
  }

  // 3. Highlighted Span from 0 to Current Integer & Marker Dot
  const spanSeg = board.create(
    "segment",
    new Array(
      new Array(ORIGIN_X, LINE_Y),
      new Array(() => toBoardX(value), LINE_Y),
    ),
    {
      strokeColor: activeColors.a,
      strokeWidth: 3.4,
      highlight: false,
      fixed: true,
      layer: 5,
    },
  );

  const markerDot = board.create(
    "point",
    new Array(() => toBoardX(value), LINE_Y),
    {
      size: 6.5,
      fillColor: activeColors.a,
      strokeColor: activeColors.primary,
      strokeWidth: 1.5,
      withLabel: false,
      highlight: false,
      showInfobox: false,
      fixed: true,
      layer: 7,
    },
  );

  function styleButton(btn, enabled, shouldPulse, isDimmed) {
    const theme = getColors(isDimmed);
    const accent = theme[btn.colorKey];

    btn.box.setAttribute({
      fillColor: accent,
      fillOpacity: enabled ? (isDimmed ? 0.08 : 0.16) : 0.04,
    });
    if (btn.box.rendNode) {
      btn.box.rendNode.style.fill = accent;
    }
    setPolygonStroke(btn.box, accent, 1.8);
    btn.label.setAttribute({ color: enabled ? accent : dimmedColors.subtext });

    if (btn.hitZone.rendNode) {
      btn.hitZone.rendNode.style.cursor = enabled ? "pointer" : "not-allowed";
    }

    const haloCol = activeColors[btn.colorKey];
    btn.pulseHalo.setAttribute({
      visible: shouldPulse,
      fillColor: haloCol,
    });
    if (btn.pulseHalo.rendNode) {
      btn.pulseHalo.rendNode.style.fill = haloCol;
      btn.pulseHalo.rendNode.classList.toggle(
        "jxg-clickable-basket",
        shouldPulse,
      );
    }

    if (shouldPulse) {
      GardenJXG.registerPulse(btn.pulseHalo, {
        min: 0.08,
        max: 0.36,
        offset: 0,
      });
    } else {
      GardenJXG.unregisterPulse(btn.pulseHalo);
      if (btn.pulseHalo.rendNode) {
        btn.pulseHalo.rendNode.style.fillOpacity = "0";
      }
    }
  }

  function updateScene() {
    try {
      board.suspendUpdate();
      const accent =
        value > 0
          ? activeColors.c
          : value < 0
            ? activeColors.red
            : activeColors.a;

      spanSeg.setAttribute({
        strokeColor: accent,
        visible: value !== 0,
      });
      if (spanSeg.rendNode) {
        spanSeg.rendNode.style.stroke = accent;
      }

      markerDot.setAttribute({
        fillColor: accent,
        strokeColor: activeColors.primary,
      });

      for (let i = 0; i < tickLabels.length; i++) {
        const entry = tickLabels.at(i);
        const isCurrent = entry.n === value;
        const isZero = entry.n === 0;
        entry.lbl.setAttribute({
          color: isCurrent
            ? accent
            : isZero
              ? activeColors.primary
              : activeColors.subtext,
        });
      }

      const pulsePlus = stages.is("plus");
      const pulseMinus = stages.is("minus");

      styleButton(
        plusBtn,
        value < MAX_INT,
        pulsePlus,
        !stages.is("done") && !pulsePlus,
      );
      styleButton(
        minusBtn,
        value > MIN_INT,
        pulseMinus,
        !stages.is("done") && !pulseMinus,
      );

      if (!stages.is("done")) {
        GardenJXG.syncCSSAnimations("jxg-basket-pulse");
      }
    } finally {
      board.unsuspendUpdate();
      board.fullUpdate();
    }
  }
  updateScene();
});
