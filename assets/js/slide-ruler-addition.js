document.addEventListener("DOMContentLoaded", () => {
  const containerId = "slide-ruler-addition";
  const container = document.getElementById(containerId);

  if (!container || typeof JXG === "undefined" || !window.GardenJXG) return;

  const PALETTE = GardenJXG.getPalette(container);
  const board = GardenJXG.createBoard(
    containerId,
    new Array(0, 9.8, 14.6, 0),
    520,
    350,
  );

  GardenJXG.enableTouch(board, container);
  GardenJXG.attachScrollbar(container, PALETTE);
  const getColors = GardenJXG.createColorGetter(PALETTE);

  // Layout constants
  const ORIGIN_X = 7.3;
  const UNIT_W = 0.8;
  const Y_A = 5.95;
  const Y_B = 3.9;
  const Y_C = 1.85;

  const toBoardX = (val) => ORIGIN_X + val * UNIT_W;
  const fromBoardX = (bx) => (bx - ORIGIN_X) / UNIT_W;
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  // State
  let mode = "rational";
  let valA = 1.5;
  let valB = -0.75;
  let hintStage = "A";

  function snapValue(v) {
    const clamped = clamp(v, -4, 4);
    if (mode === "rational") {
      return Math.round(clamped * 4) / 4;
    }
    return Math.round(clamped * 100) / 100;
  }

  function gcd(x, y) {
    let a = Math.abs(x);
    let b = Math.abs(y);
    while (b) {
      const t = b;
      b = a % b;
      a = t;
    }
    return a;
  }

  function formatNumber(v, wrapNeg = false) {
    if (Math.abs(v) < 1e-9) return "0";
    const neg = v < 0;
    const abs = Math.abs(v);
    let body = "";

    if (mode === "rational") {
      const num = Math.round(abs * 4);
      const den = 4;
      const d = gcd(num, den);
      const rNum = num / d;
      const rDen = den / d;
      body = rDen === 1 ? String(rNum) : rNum + "/" + rDen;
    } else {
      body = abs.toFixed(2).replace(/\.?0+$/, "");
    }

    const signed = neg ? "−" + body : body;
    return neg && wrapNeg ? "(" + signed + ")" : signed;
  }

  // 1. Top Control Bar (y = 9.15)
  const modeToggle = GardenJXG.createModePill(board, PALETTE, {
    x1: 0.5,
    x2: 4.3,
    y1: 8.82,
    y2: 9.48,
    leftLabel: "Rational ℚ",
    rightLabel: "Real ℝ",
    isLeftActive: () => mode === "rational",
    onToggle: () => {
      mode = mode === "rational" ? "real" : "rational";
      valA = snapValue(valA);
      valB = snapValue(valB);
      syncAllHandles();
      updateScene();
    },
  });

  GardenJXG.createResetButton(board, PALETTE, new Array(14.1, 9.15), () => {
    valA = 0;
    valB = 0;
    hintStage = "A";
    syncAllHandles();
    updateScene();
  });

  // 2. Dedicated Full-Width Equation Row (y = 7.75)
  GardenJXG.createText(
    board,
    new Array(7.3, 7.75),
    () => {
      const dimCol = PALETTE.dimmed.primary || "#57534e";
      const bStyle = GardenJXG.isStageDimmed(hintStage, "B")
        ? 'style="color:' + dimCol + '"'
        : "";
      const cStyle = GardenJXG.isStageDimmed(hintStage, "C")
        ? 'style="color:' + dimCol + '"'
        : "";
      const aStr = formatNumber(valA, false);
      const bStr = formatNumber(valB, true);
      const cStr = formatNumber(valA + valB, false);
      return (
        aStr +
        "  <span " +
        bStyle +
        ">+  " +
        bStr +
        "</span>  <span " +
        cStyle +
        ">=  " +
        cStr +
        "</span>"
      );
    },
    "equation",
    { color: PALETTE.active.primary },
  );

  // 3. Helper to build a ruler track
  function createRuler(yPos, minUnit, maxUnit, getOriginX, labelStr) {
    const init = getColors(false);

    const rowLabel = GardenJXG.createText(
      board,
      new Array(0.55, yPos + 0.56),
      labelStr,
      "title",
      {
        anchorX: "left",
        color: init.primary,
      },
    );

    const body = board.create(
      "polygon",
      new Array(
        new Array(() => getOriginX() + minUnit * UNIT_W - 0.25, yPos + 0.28),
        new Array(() => getOriginX() + maxUnit * UNIT_W + 0.25, yPos + 0.28),
        new Array(() => getOriginX() + maxUnit * UNIT_W + 0.25, yPos - 0.28),
        new Array(() => getOriginX() + minUnit * UNIT_W - 0.25, yPos - 0.28),
      ),
      {
        fillColor: init.bg,
        fillOpacity: 0.9,
        borders: {
          strokeColor: init.border,
          strokeWidth: 1.2,
          highlight: false,
        },
        vertices: { visible: false },
        highlight: false,
        fixed: true,
      },
    );

    const majorTicks = new Array();
    const majorLabels = new Array();
    const rationalTicks = new Array();
    const realTicks = new Array();

    for (let u = minUnit; u <= maxUnit; u++) {
      const maj = board.create(
        "segment",
        new Array(
          new Array(() => getOriginX() + u * UNIT_W, yPos + 0.28),
          new Array(() => getOriginX() + u * UNIT_W, yPos + 0.04),
        ),
        {
          strokeColor: init.primary,
          strokeWidth: u === 0 ? 2 : 1.2,
          highlight: false,
          fixed: true,
        },
      );
      majorTicks.push({ seg: maj, isZero: u === 0 });

      const showLabel = maxUnit <= 5 || u % 2 === 0;
      if (showLabel) {
        const lbl = GardenJXG.createText(
          board,
          new Array(() => getOriginX() + u * UNIT_W, yPos - 0.13),
          u < 0 ? "−" + Math.abs(u) : String(u),
          "caption",
          {
            fontSize: 10,
            color: u === 0 ? init.primary : init.subtext,
          },
        );
        majorLabels.push({ txt: lbl, isZero: u === 0 });
      }

      if (u < maxUnit) {
        for (let q = 1; q <= 3; q++) {
          const offset = u + q * 0.25;
          const rTick = board.create(
            "segment",
            new Array(
              new Array(() => getOriginX() + offset * UNIT_W, yPos + 0.28),
              new Array(
                () => getOriginX() + offset * UNIT_W,
                yPos + (q === 2 ? 0.11 : 0.17),
              ),
            ),
            {
              strokeColor: init.subtext,
              strokeWidth: q === 2 ? 1.1 : 0.8,
              highlight: false,
              fixed: true,
            },
          );
          rationalTicks.push(rTick);
        }

        for (let d = 1; d <= 9; d++) {
          const offset = u + d * 0.1;
          const dTick = board.create(
            "segment",
            new Array(
              new Array(() => getOriginX() + offset * UNIT_W, yPos + 0.28),
              new Array(
                () => getOriginX() + offset * UNIT_W,
                yPos + (d === 5 ? 0.12 : 0.19),
              ),
            ),
            {
              strokeColor: init.subtext,
              strokeWidth: d === 5 ? 1 : 0.65,
              visible: false,
              highlight: false,
              fixed: true,
            },
          );
          realTicks.push(dTick);
        }
      }
    }

    return {
      rowLabel,
      body,
      majorTicks,
      majorLabels,
      rationalTicks,
      realTicks,
    };
  }

  // Build the 3 Rulers
  const rulerA = createRuler(Y_A, -4, 4, () => ORIGIN_X, "a");
  const rulerB = createRuler(Y_B, -4, 4, () => toBoardX(valA), "b");
  const rulerC = createRuler(Y_C, -8, 8, () => ORIGIN_X, "a + b");

  // 4. Horizontal Track Lines & Draggable Handles
  const trackA = board.create(
    "segment",
    new Array(
      new Array(toBoardX(-4), Y_A + 0.28),
      new Array(toBoardX(4), Y_A + 0.28),
    ),
    { visible: false, fixed: true },
  );

  const trackB = board.create(
    "segment",
    new Array(
      new Array(() => toBoardX(valA - 4), Y_B + 0.28),
      new Array(() => toBoardX(valA + 4), Y_B + 0.28),
    ),
    { visible: false, fixed: true },
  );

  const dragA = GardenJXG.createDragHandle(board, container, PALETTE, {
    type: "glider",
    coords: new Array(toBoardX(valA), Y_A + 0.28, trackA),
    size: 7.5,
    color: PALETTE.active.blue,
    onDrag() {
      const nextA = snapValue(fromBoardX(this.X()));
      if (nextA !== valA) {
        valA = nextA;
        syncAllHandles();
      }
      if (hintStage === "A") {
        hintStage = "B";
        updateScene();
      }
    },
  });

  const dragB = GardenJXG.createDragHandle(board, container, PALETTE, {
    type: "glider",
    coords: new Array(toBoardX(valA + valB), Y_B + 0.28, trackB),
    size: 7.5,
    color: PALETTE.active.amber,
    onDrag() {
      const nextB = snapValue(fromBoardX(this.X()) - valA);
      if (nextB !== valB) {
        valB = nextB;
        dragB.setPos(new Array(toBoardX(valA + valB), Y_B + 0.28));
      }
      if (hintStage === "B") {
        hintStage = "done";
        updateScene();
      }
    },
  });

  const pointC = board.create(
    "point",
    new Array(() => toBoardX(valA + valB), Y_C + 0.28),
    {
      size: 5,
      fillColor: PALETTE.active.leafFill,
      strokeColor: PALETTE.active.primary,
      strokeWidth: 1.2,
      withLabel: false,
      highlight: false,
      showInfobox: false,
      fixed: true,
      layer: 8,
    },
  );

  // 5. Directional Vectors & Alignment Guides
  const vecA = board.create(
    "arrow",
    new Array(
      new Array(ORIGIN_X, Y_A + 0.28),
      new Array(() => toBoardX(valA), Y_A + 0.28),
    ),
    {
      strokeColor: PALETTE.active.blue,
      strokeWidth: 3.5,
      lastArrow: () => Math.abs(valA) > 0.02,
      highlight: false,
      fixed: true,
    },
  );

  const vecB = board.create(
    "arrow",
    new Array(
      new Array(() => toBoardX(valA), Y_B + 0.28),
      new Array(() => toBoardX(valA + valB), Y_B + 0.28),
    ),
    {
      strokeColor: PALETTE.active.amber,
      strokeWidth: 3.5,
      lastArrow: () => Math.abs(valB) > 0.02,
      highlight: false,
      fixed: true,
    },
  );

  const vecC = board.create(
    "arrow",
    new Array(
      new Array(ORIGIN_X, Y_C + 0.28),
      new Array(() => toBoardX(valA + valB), Y_C + 0.28),
    ),
    {
      strokeColor: PALETTE.active.leafFill,
      strokeWidth: 3.5,
      lastArrow: () => Math.abs(valA + valB) > 0.02,
      highlight: false,
      fixed: true,
    },
  );
  const guideAB = board.create(
    "segment",
    new Array(
      new Array(() => toBoardX(valA), Y_A + 0.28),
      new Array(() => toBoardX(valA), Y_B - 0.28),
    ),
    {
      strokeColor: PALETTE.active.blue,
      strokeWidth: 1.3,
      dash: 2,
      highlight: false,
      fixed: true,
    },
  );
  const guideBC = board.create(
    "segment",
    new Array(
      new Array(() => toBoardX(valA + valB), Y_B + 0.28),
      new Array(() => toBoardX(valA + valB), Y_C - 0.28),
    ),
    {
      strokeColor: PALETTE.active.leafFill,
      strokeWidth: 1.3,
      dash: 2,
      highlight: false,
      fixed: true,
    },
  );
  function syncAllHandles() {
    board.update();
    dragA.setPos(new Array(toBoardX(valA), Y_A + 0.28));
    dragB.setPos(new Array(toBoardX(valA + valB), Y_B + 0.28));
  }
  // 6. Theme & Progressive Dimming Sync
  function styleRuler(ruler, key) {
    const dimmed = GardenJXG.isStageDimmed(hintStage, key);
    const theme = getColors(dimmed);
    const accent = key === "A" ? theme.a : key === "B" ? theme.b : theme.c;
    const strokeCol = dimmed ? theme.border : accent;
    const isRational = mode === "rational";
    ruler.rowLabel.setAttribute({ color: accent });
    ruler.body.setAttribute({ fillColor: theme.bg, strokeColor: strokeCol });
    if (ruler.body.rendNode) ruler.body.rendNode.style.stroke = strokeCol;
    for (let i = 0; i < ruler.majorTicks.length; i++) {
      const { seg, isZero } = ruler.majorTicks[i];
      const col = isZero ? accent : theme.primary;
      seg.setAttribute({ strokeColor: col });
      if (seg.rendNode) seg.rendNode.style.stroke = col;
    }
    for (let i = 0; i < ruler.majorLabels.length; i++) {
      const { txt, isZero } = ruler.majorLabels[i];
      txt.setAttribute({ color: isZero ? accent : theme.subtext });
    }
    for (let i = 0; i < ruler.rationalTicks.length; i++) {
      const seg = ruler.rationalTicks[i];
      seg.setAttribute({ visible: isRational, strokeColor: theme.subtext });
      if (seg.rendNode) seg.rendNode.style.stroke = theme.subtext;
    }
    for (let i = 0; i < ruler.realTicks.length; i++) {
      const seg = ruler.realTicks[i];
      seg.setAttribute({ visible: !isRational, strokeColor: theme.subtext });
      if (seg.rendNode) seg.rendNode.style.stroke = theme.subtext;
    }
  }
  function updateScene() {
    try {
      board.suspendUpdate();
      modeToggle.update();
      styleRuler(rulerA, "A");
      styleRuler(rulerB, "B");
      styleRuler(rulerC, "C");
      const themeA = getColors(GardenJXG.isStageDimmed(hintStage, "A"));
      const themeB = getColors(GardenJXG.isStageDimmed(hintStage, "B"));
      const themeC = getColors(GardenJXG.isStageDimmed(hintStage, "C"));
      dragA.setStyle({ fillColor: themeA.a, strokeColor: themeA.primary });
      dragB.setStyle({ fillColor: themeB.b, strokeColor: themeB.primary });
      pointC.setAttribute({ fillColor: themeC.c, strokeColor: themeC.primary });
      vecA.setAttribute({ strokeColor: themeA.a });
      vecB.setAttribute({ strokeColor: themeB.b });
      vecC.setAttribute({ strokeColor: themeC.c });
      guideAB.setAttribute({ strokeColor: themeB.a });
      guideBC.setAttribute({ strokeColor: themeC.c });
      dragA.setPulse(hintStage === "A");
      dragB.setPulse(hintStage === "B");
    } finally {
      board.unsuspendUpdate();
      board.fullUpdate();
    }
  }
  updateScene();
});
