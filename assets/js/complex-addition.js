document.addEventListener("DOMContentLoaded", () => {
  const containerId = "complex-addition";
  const container = document.getElementById(containerId);

  if (!container || typeof JXG === "undefined" || !window.GardenJXG) return;

  const PALETTE = GardenJXG.getPalette(container);
  const board = GardenJXG.createBoard(
    containerId,
    new Array(-7.28, 6.2, 7.28, -3.6),
    520,
    350,
  );

  // Mobile touch precision & gesture lock
  board.options.precision.touch = 28;
  board.options.precision.touchMaxDist = 36;
  container.style.touchAction = "none";

  // Grabbing cursor override
  if (!document.getElementById("jxg-grabbing-style")) {
    const styleTag = document.createElement("style");
    styleTag.id = "jxg-grabbing-style";
    styleTag.textContent =
      "html.jxg-is-grabbing, html.jxg-is-grabbing * { cursor: grabbing !important; cursor: -webkit-grabbing !important; }";
    document.head.appendChild(styleTag);
  }

  function setGrabbing(active) {
    document.documentElement.classList.toggle("jxg-is-grabbing", active);
    const svgRoot = board.renderer && board.renderer.svgRoot;
    if (active) {
      container.style.cursor = "grabbing";
      if (svgRoot) svgRoot.style.cursor = "grabbing";
    } else {
      container.style.cursor = "default";
      if (svgRoot) svgRoot.style.cursor = "default";
    }
  }

  const getColors = (dimmed) => {
    const t = dimmed ? PALETTE.dimmed : PALETTE.active;
    return {
      primary: t.primary || (dimmed ? "#57534e" : "#e8e6e3"),
      subtext: t.subtext || (dimmed ? "#44403c" : "#9e9689"),
      border: t.border || (dimmed ? "#2c2f31" : "#3a3e41"),
      bg: PALETTE.active.bg || "#202324",
      a: t.blue || (dimmed ? "#1e3a5f" : "#3391ff"),
      b: t.amber || (dimmed ? "#4d3d22" : "#e5a93c"),
      c: t.leafFill || (dimmed ? "#244738" : "#52b788"),
    };
  };

  // Bounds for draggable points on the grid
  const MIN_X = -6.5;
  const MAX_X = 6.5;
  const MIN_Y = -3;
  const MAX_Y = 3.5;

  // State: z1 is from (0,0) to z1; z2 is the vector from z1's head to (z1 + z2)
  let snapToGrid = true;
  let z1 = { re: 2, im: 1 };
  let z2 = { re: -1, im: 2 };
  let hintStage = "A"; // "A" -> "B" -> "done"

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  function snapCoord(v, min, max) {
    const c = clamp(v, min, max);
    if (snapToGrid) {
      return Math.round(c * 2) / 2;
    }
    return Math.round(c * 10) / 10;
  }

  function fmtNum(n) {
    if (Math.abs(n) < 1e-9) return "0";
    const sign = n < 0 ? "−" : "";
    const abs = Math.abs(n).toFixed(1).replace(/\.0$/, "");
    return sign + abs;
  }

  function formatComplex(re, im, wrapParens = false) {
    const rZero = Math.abs(re) < 1e-9;
    const iZero = Math.abs(im) < 1e-9;

    if (rZero && iZero) return "0";

    const absIm = Math.abs(im).toFixed(1).replace(/\.0$/, "");
    const imPart = (absIm === "1" ? "" : absIm) + "i";

    if (rZero) {
      const pure = (im < 0 ? "−" : "") + imPart;
      return wrapParens && im < 0 ? "(" + pure + ")" : pure;
    }

    if (iZero) {
      const realOnly = fmtNum(re);
      return wrapParens && re < 0 ? "(" + realOnly + ")" : realOnly;
    }

    const op = im < 0 ? " − " : " + ";
    const full = fmtNum(re) + op + imPart;
    return wrapParens ? "(" + full + ")" : full;
  }

  function isStageDimmed(key) {
    if (key === "A") return false;
    if (key === "B") return hintStage === "A";
    if (key === "C") return hintStage !== "done";
    return false;
  }

  // 1. Top Control Bar (y = 5.55): Snap Toggle Pill (Left) & Reset (Right)
  const activeTabText = "#111315";
  const inactiveTabText = PALETTE.active.primary;

  const pillBg = board.create(
    "polygon",
    new Array(
      new Array(-6.8, 5.88),
      new Array(-3.2, 5.88),
      new Array(-3.2, 5.22),
      new Array(-6.8, 5.22),
    ),
    {
      fillColor: PALETTE.active.border || "#3a3e41",
      fillOpacity: 0.45,
      borders: {
        strokeColor: PALETTE.active.border || "#3a3e41",
        strokeWidth: 1,
        highlight: false,
      },
      vertices: { visible: false },
      highlight: false,
      fixed: true,
    },
  );

  const modePill = board.create(
    "polygon",
    new Array(
      new Array(() => (snapToGrid ? -6.74 : -5.0), 5.82),
      new Array(() => (snapToGrid ? -5.0 : -3.26), 5.82),
      new Array(() => (snapToGrid ? -5.0 : -3.26), 5.28),
      new Array(() => (snapToGrid ? -6.74 : -5.0), 5.28),
    ),
    {
      fillColor: PALETTE.active.blue,
      fillOpacity: 1,
      borders: { visible: false },
      vertices: { visible: false },
      highlight: false,
      fixed: true,
    },
  );
  if (modePill.rendNode) modePill.rendNode.style.pointerEvents = "none";

  const snapLabel = GardenJXG.createText(
    board,
    new Array(-5.87, 5.55),
    "Snap ½",
    "control",
    { color: activeTabText },
  );
  const freeLabel = GardenJXG.createText(
    board,
    new Array(-4.13, 5.55),
    "Free",
    "control",
    { color: inactiveTabText },
  );
  if (snapLabel.rendNode) snapLabel.rendNode.style.pointerEvents = "none";
  if (freeLabel.rendNode) freeLabel.rendNode.style.pointerEvents = "none";

  const resetBtn = GardenJXG.createText(
    board,
    new Array(6.8, 5.55),
    "↺ Reset",
    "control",
    {
      anchorX: "right",
      color: PALETTE.active.subtext,
    },
  );

  // 2. Centered Complex Equation Readout (y = 4.55) — color-matched to vectors
  GardenJXG.createText(
    board,
    new Array(0, 4.55),
    () => {
      const themeA = getColors(isStageDimmed("A"));
      const themeB = getColors(isStageDimmed("B"));
      const themeC = getColors(isStageDimmed("C"));

      const s1 = formatComplex(z1.re, z1.im, true);
      const s2 = formatComplex(z2.re, z2.im, true);
      const s3 = formatComplex(z1.re + z2.re, z1.im + z2.im, false);

      return (
        '<span style="color:' +
        themeA.a +
        '">' +
        s1 +
        '</span>  <span style="color:' +
        themeB.primary +
        '">+</span>  <span style="color:' +
        themeB.b +
        '">' +
        s2 +
        '</span>  <span style="color:' +
        themeC.primary +
        '">=</span>  <span style="color:' +
        themeC.c +
        '">' +
        s3 +
        "</span>"
      );
    },
    "equation",
    { fontSize: 22, color: PALETTE.active.primary },
  );

  // 3. Complex Plane Grid & Axes
  const gridColor = PALETTE.active.border || "#3a3e41";
  const axisColor = PALETTE.active.subtext || "#9e9689";

  for (let gx = -6; gx <= 6; gx++) {
    if (gx === 0) continue;
    board.create(
      "segment",
      new Array(new Array(gx, MIN_Y), new Array(gx, MAX_Y)),
      {
        strokeColor: gridColor,
        strokeWidth: 0.75,
        strokeOpacity: 0.45,
        highlight: false,
        fixed: true,
      },
    );
    if (gx % 2 === 0) {
      GardenJXG.createText(
        board,
        new Array(gx, -0.28),
        gx < 0 ? "−" + Math.abs(gx) : String(gx),
        "caption",
        { fontSize: 10, color: axisColor },
      );
    }
  }

  for (let gy = MIN_Y; gy <= Math.floor(MAX_Y); gy++) {
    if (gy === 0) continue;
    board.create("segment", new Array(new Array(-6, gy), new Array(6, gy)), {
      strokeColor: gridColor,
      strokeWidth: 0.75,
      strokeOpacity: 0.45,
      highlight: false,
      fixed: true,
    });
    if (gy % 2 === 0) {
      const iLabel =
        gy === -1
          ? "−i"
          : gy === 1
            ? "i"
            : (gy < 0 ? "−" + Math.abs(gy) : gy) + "i";
      GardenJXG.createText(board, new Array(-0.22, gy), iLabel, "caption", {
        anchorX: "right",
        fontSize: 10,
        color: axisColor,
      });
    }
  }

  // Real & Imaginary Axes
  board.create("arrow", new Array(new Array(-6.3, 0), new Array(6.4, 0)), {
    strokeColor: axisColor,
    strokeWidth: 1.4,
    highlight: false,
    fixed: true,
  });

  board.create(
    "arrow",
    new Array(new Array(0, MIN_Y - 0.25), new Array(0, MAX_Y + 0.35)),
    {
      strokeColor: axisColor,
      strokeWidth: 1.4,
      highlight: false,
      fixed: true,
    },
  );

  GardenJXG.createText(board, new Array(6.55, 0), "Re", "title", {
    anchorX: "left",
    fontSize: 12,
    color: axisColor,
  });

  GardenJXG.createText(board, new Array(0.35, MAX_Y + 0.3), "Im", "title", {
    anchorX: "left",
    fontSize: 12,
    color: axisColor,
  });

  // Origin dot
  board.create("point", new Array(0, 0), {
    size: 2.5,
    fillColor: PALETTE.active.primary,
    strokeColor: PALETTE.active.bg,
    withLabel: false,
    highlight: false,
    showInfobox: false,
    fixed: true,
  });

  // 4. Draggable Head of z1 and Draggable Head of z2 (= z1 + z2)
  const ptZ1 = board.create("point", new Array(z1.re, z1.im), {
    size: 6.5,
    fillColor: PALETTE.active.blue,
    strokeColor: PALETTE.active.primary,
    strokeWidth: 1.5,
    withLabel: false,
    highlight: false,
    showInfobox: false,
    layer: 9,
  });

  const haloZ1 = board.create("point", new Array(z1.re, z1.im), {
    size: 22,
    fillColor: PALETTE.active.blue,
    fillOpacity: 0,
    strokeOpacity: 0,
    withLabel: false,
    highlight: false,
    showInfobox: false,
    layer: 10,
  });

  // ptTip sits at (z1.re + z2.re, z1.im + z2.im), which is both the head of z2 and the sum z1 + z2
  const ptTip = board.create("point", new Array(z1.re + z2.re, z1.im + z2.im), {
    size: 6.5,
    fillColor: PALETTE.active.amber,
    strokeColor: PALETTE.active.primary,
    strokeWidth: 1.5,
    withLabel: false,
    highlight: false,
    showInfobox: false,
    layer: 9,
  });

  const haloTip = board.create(
    "point",
    new Array(z1.re + z2.re, z1.im + z2.im),
    {
      size: 22,
      fillColor: PALETTE.active.amber,
      fillOpacity: 0,
      strokeOpacity: 0,
      withLabel: false,
      highlight: false,
      showInfobox: false,
      layer: 10,
    },
  );

  // 5. Tip-to-Tail Vectors:
  //    vecZ1: (0, 0) -> z1
  //    vecZ2: z1 -> (z1 + z2)   [tail of z2 is at head of z1]
  //    vecSum: (0, 0) -> (z1 + z2)
  const vecZ1 = board.create(
    "arrow",
    new Array(
      new Array(0, 0),
      new Array(
        () => z1.re,
        () => z1.im,
      ),
    ),
    {
      strokeColor: PALETTE.active.blue,
      strokeWidth: 2.8,
      lastArrow: () => Math.hypot(z1.re, z1.im) > 0.15,
      highlight: false,
      fixed: true,
    },
  );
  const vecZ2 = board.create(
    "arrow",
    new Array(
      new Array(
        () => z1.re,
        () => z1.im,
      ),
      new Array(
        () => z1.re + z2.re,
        () => z1.im + z2.im,
      ),
    ),
    {
      strokeColor: PALETTE.active.amber,
      strokeWidth: 2.8,
      lastArrow: () => Math.hypot(z2.re, z2.im) > 0.15,
      highlight: false,
      fixed: true,
    },
  );
  const vecSum = board.create(
    "arrow",
    new Array(
      new Array(0, 0),
      new Array(
        () => z1.re + z2.re,
        () => z1.im + z2.im,
      ),
    ),
    {
      strokeColor: PALETTE.active.leafFill,
      strokeWidth: 3.2,
      lastArrow: () => Math.hypot(z1.re + z2.re, z1.im + z2.im) > 0.15,
      highlight: false,
      fixed: true,
    },
  );
  // Live Complex Value Labels:
  // - labelZ1 at head of z1
  // - labelZ2 at midpoint of z2 (shows the displacement vector z2's complex value)
  // - labelSum at head of z1 + z2
  const labelZ1 = GardenJXG.createText(
    board,
    new Array(
      () => z1.re + (z1.re >= 0 ? 0.25 : -0.25),
      () => z1.im + (z1.im >= 0 ? 0.25 : -0.3),
    ),
    () => formatComplex(z1.re, z1.im, false),
    "badge",
    {
      anchorX: () => (z1.re >= 0 ? "left" : "right"),
      color: PALETTE.active.blue,
    },
  );
  const labelZ2 = GardenJXG.createText(
    board,
    new Array(
      () => z1.re + z2.re / 2 + (z2.im >= 0 ? -0.25 : 0.25),
      () => z1.im + z2.im / 2 + (z2.re >= 0 ? 0.25 : -0.28),
    ),
    () => formatComplex(z2.re, z2.im, false),
    "badge",
    {
      anchorX: () => (z2.im >= 0 ? "right" : "left"),
      color: PALETTE.active.amber,
    },
  );
  const labelSum = GardenJXG.createText(
    board,
    new Array(
      () => z1.re + z2.re + (z1.re + z2.re >= 0 ? 0.25 : -0.25),
      () => z1.im + z2.im + (z1.im + z2.im >= 0 ? 0.25 : -0.3),
    ),
    () => formatComplex(z1.re + z2.re, z1.im + z2.im, false),
    "badge",
    {
      anchorX: () => (z1.re + z2.re >= 0 ? "left" : "right"),
      color: PALETTE.active.leafFill,
    },
  );
  new Array(labelZ1, labelZ2, labelSum).forEach((lbl) => {
    if (lbl.rendNode) lbl.rendNode.style.pointerEvents = "none";
  });
  // 6. Cursor Handlers & Drag Synchronization
  new Array(ptZ1, haloZ1, ptTip, haloTip).forEach((el) => {
    if (!el) return;
    if (el.rendNode) el.rendNode.style.cursor = "grab";
    el.on("over", () => {
      if (!document.documentElement.classList.contains("jxg-is-grabbing")) {
        container.style.cursor = "grab";
      }
    });
    el.on("out", () => {
      if (!document.documentElement.classList.contains("jxg-is-grabbing")) {
        container.style.cursor = "default";
      }
    });
    el.on("down", () => setGrabbing(true));
    el.on("drag", () => setGrabbing(true));
    el.on("up", () => setGrabbing(false));
  });
  board.on("up", () => setGrabbing(false));
  window.addEventListener("pointerup", () => setGrabbing(false));
  window.addEventListener("mouseup", () => setGrabbing(false));
  window.addEventListener("pointercancel", () => setGrabbing(false));
  function syncPoints() {
    ptZ1.setPosition(JXG.COORDS_BY_USER, new Array(z1.re, z1.im));
    haloZ1.setPosition(JXG.COORDS_BY_USER, new Array(z1.re, z1.im));
    ptTip.setPosition(
      JXG.COORDS_BY_USER,
      new Array(z1.re + z2.re, z1.im + z2.im),
    );
    haloTip.setPosition(
      JXG.COORDS_BY_USER,
      new Array(z1.re + z2.re, z1.im + z2.im),
    );
    board.update();
  }
  // Dragging z1's head moves z1 and carries z2's tail along with it
  function onDragZ1() {
    const nextRe = snapCoord(this.X(), MIN_X, MAX_X);
    const nextIm = snapCoord(this.Y(), MIN_Y, MAX_Y);
    z1 = { re: nextRe, im: nextIm };
    syncPoints();
    if (hintStage === "A") {
      hintStage = "B";
      updateScene();
    }
  }
  // Dragging z2's head updates z2 = tip - z1
  function onDragTip() {
    const tipRe = snapCoord(this.X(), MIN_X, MAX_X);
    const tipIm = snapCoord(this.Y(), MIN_Y, MAX_Y);
    z2 = {
      re: Math.round((tipRe - z1.re) * 10) / 10,
      im: Math.round((tipIm - z1.im) * 10) / 10,
    };
    ptTip.setPosition(
      JXG.COORDS_BY_USER,
      new Array(z1.re + z2.re, z1.im + z2.im),
    );
    haloTip.setPosition(
      JXG.COORDS_BY_USER,
      new Array(z1.re + z2.re, z1.im + z2.im),
    );
    if (hintStage === "B") {
      hintStage = "done";
      updateScene();
    }
  }
  ptZ1.on("drag", onDragZ1);
  haloZ1.on("drag", onDragZ1);
  ptTip.on("drag", onDragTip);
  haloTip.on("drag", onDragTip);
  if (pillBg.rendNode) {
    pillBg.rendNode.style.cursor = "pointer";
    GardenJXG.onTap(pillBg.rendNode, () => {
      snapToGrid = !snapToGrid;
      z1 = {
        re: snapCoord(z1.re, MIN_X, MAX_X),
        im: snapCoord(z1.im, MIN_Y, MAX_Y),
      };
      z2 = {
        re: snapCoord(z2.re, -12, 12),
        im: snapCoord(z2.im, -6, 6),
      };
      syncPoints();
      updateScene();
    });
  }
  if (resetBtn.rendNode) {
    resetBtn.rendNode.style.cursor = "pointer";
    GardenJXG.onTap(resetBtn.rendNode, () => {
      z1 = { re: 2, im: 1 };
      z2 = { re: -1, im: 2 };
      hintStage = "A";
      syncPoints();
      updateScene();
    });
  }
  // 7. Theme & Progressive Dimming Sync
  function updateScene() {
    try {
      board.suspendUpdate();
      const pillCol = snapToGrid
        ? PALETTE.active.blue
        : PALETTE.active.leafFill;
      modePill.setAttribute({
        fillColor: pillCol,
        fillOpacity: 1,
      });
      if (modePill.rendNode) {
        modePill.rendNode.style.fill = pillCol;
      }
      snapLabel.setAttribute({
        color: snapToGrid ? activeTabText : inactiveTabText,
      });
      freeLabel.setAttribute({
        color: !snapToGrid ? activeTabText : inactiveTabText,
      });
      const themeA = getColors(isStageDimmed("A"));
      const themeB = getColors(isStageDimmed("B"));
      const themeC = getColors(isStageDimmed("C"));
      ptZ1.setAttribute({ fillColor: themeA.a, strokeColor: themeA.primary });
      ptTip.setAttribute({
        fillColor: hintStage === "done" ? themeC.c : themeB.b,
        strokeColor: themeB.primary,
      });
      vecZ1.setAttribute({ strokeColor: themeA.a });
      vecZ2.setAttribute({ strokeColor: themeB.b });
      vecSum.setAttribute({ strokeColor: themeC.c });
      labelZ1.setAttribute({ color: themeA.a });
      labelZ2.setAttribute({ color: themeB.b });
      labelSum.setAttribute({ color: themeC.c });
      if (ptZ1.rendNode) {
        ptZ1.rendNode.style.cursor = "grab";
        ptZ1.rendNode.classList.toggle(
          "jxg-clickable-basket",
          hintStage === "A",
        );
      }
      if (haloZ1.rendNode) {
        haloZ1.rendNode.style.cursor = "grab";
      }
      if (ptTip.rendNode) {
        ptTip.rendNode.style.cursor = "grab";
        ptTip.rendNode.classList.toggle(
          "jxg-clickable-basket",
          hintStage === "B",
        );
      }
      if (haloTip.rendNode) {
        haloTip.rendNode.style.cursor = "grab";
      }
    } finally {
      board.unsuspendUpdate();
      board.fullUpdate();
    }
  }
  updateScene();
});
