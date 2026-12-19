document.addEventListener("DOMContentLoaded", () => {
  const containerId = "sets-membership";
  const container = document.getElementById(containerId);

  if (!container || typeof JXG === "undefined" || !window.GardenJXG) return;

  const W = 520;
  const H = 350;
  const X_MAX = 14.6;
  const Y_MAX = 9.8;

  const pxToX = (px) => (px / W) * X_MAX;
  const pxToY = (px) => (px / H) * Y_MAX;

  const PALETTE = GardenJXG.getPalette(container);
  const board = GardenJXG.createBoard(
    containerId,
    new Array(0, Y_MAX, X_MAX, 0),
    W,
    H,
  );

  GardenJXG.enableNativeScroll(containerId);
  const getColors = GardenJXG.createColorGetter(PALETTE);

  const getColors = GardenJXG.createColorGetter(PALETTE);
  const activeColors = getColors(false);
  const dimmedColors = getColors(true);

  const SET_X = 4.65;
  const SET_Y = 4.15;
  const SET_R_PX = 104;

  // 4 distinct shapes inside S, 4 distinct shapes outside S
  const shapesData = new Array(
    {
      id: "star",
      kind: "star",
      colorKey: "b",
      x: 3.45,
      y: 5.15,
      rPx: 19,
      member: true,
    },
    {
      id: "hexagon",
      kind: "hexagon",
      colorKey: "teal",
      x: 5.85,
      y: 5.15,
      rPx: 17,
      member: true,
    },
    {
      id: "heart",
      kind: "heart",
      colorKey: "pink",
      x: 3.55,
      y: 3.05,
      rPx: 18,
      member: true,
    },
    {
      id: "plus",
      kind: "plus",
      colorKey: "c",
      x: 5.8,
      y: 3.05,
      rPx: 17,
      member: true,
    },
    {
      id: "crescent",
      kind: "crescent",
      colorKey: "purple",
      x: 9.85,
      y: 5.45,
      rPx: 18,
      member: false,
    },
    {
      id: "pentagon",
      kind: "pentagon",
      colorKey: "a",
      x: 12.25,
      y: 5.45,
      rPx: 18,
      member: false,
    },
    {
      id: "arrow",
      kind: "arrow",
      colorKey: "coral",
      x: 9.85,
      y: 2.95,
      rPx: 18,
      member: false,
    },
    {
      id: "bolt",
      kind: "bolt",
      colorKey: "red",
      x: 12.25,
      y: 2.95,
      rPx: 19,
      member: false,
    },
  );

  let selectedId = null;

  const stages = GardenJXG.createStageTracker(
    new Array("inside", "outside", "done"),
  );
  const PULSE_INSIDE_ID = "star";
  const PULSE_OUTSIDE_ID = "crescent";

  function getSelectedItem() {
    for (let i = 0; i < shapesData.length; i++) {
      if (shapesData.at(i).id === selectedId) return shapesData.at(i);
    }
    return null;
  }

  function buildCirclePoints(cx, cy, rPx, steps = 36) {
    const pts = new Array();
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      pts.push(
        new Array(cx + pxToX(rPx * Math.cos(a)), cy + pxToY(rPx * Math.sin(a))),
      );
    }
    return pts;
  }

  function buildShapePoints(cx, cy, rPx, kind) {
    const r = rPx;
    const pts = new Array();

    if (kind === "star") {
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r * 1.12 : r * 0.48;
        const a = Math.PI / 2 + (i * Math.PI) / 5;
        pts.push(
          new Array(
            cx + pxToX(rad * Math.cos(a)),
            cy + pxToY(rad * Math.sin(a)),
          ),
        );
      }
      return pts;
    }

    if (kind === "hexagon" || kind === "pentagon") {
      const sides = kind === "hexagon" ? 6 : 5;
      for (let i = 0; i < sides; i++) {
        const a = Math.PI / 2 + (i * 2 * Math.PI) / sides;
        pts.push(
          new Array(
            cx + pxToX(r * 1.04 * Math.cos(a)),
            cy + pxToY(r * 1.04 * Math.sin(a)),
          ),
        );
      }
      return pts;
    }

    if (kind === "heart") {
      const steps = 28;
      for (let i = 0; i < steps; i++) {
        const t = (i / steps) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy =
          13 * Math.cos(t) -
          5 * Math.cos(2 * t) -
          2 * Math.cos(3 * t) -
          Math.cos(4 * t);
        pts.push(
          new Array(
            cx + pxToX((hx / 16) * r),
            cy + pxToY(((hy + 1.5) / 16) * r),
          ),
        );
      }
      return pts;
    }

    if (kind === "plus") {
      const t = r * 0.36;
      const raw = new Array(
        new Array(-t, r),
        new Array(t, r),
        new Array(t, t),
        new Array(r, t),
        new Array(r, -t),
        new Array(t, -t),
        new Array(t, -r),
        new Array(-t, -r),
        new Array(-t, -t),
        new Array(-r, -t),
        new Array(-r, t),
        new Array(-t, t),
      );
      for (let i = 0; i < raw.length; i++) {
        const p = raw.at(i);
        pts.push(new Array(cx + pxToX(p.at(0)), cy + pxToY(p.at(1))));
      }
      return pts;
    }

    if (kind === "crescent") {
      const steps = 16;
      const startA = 0.28 * Math.PI;
      const endA = 1.72 * Math.PI;
      for (let i = 0; i <= steps; i++) {
        const a = startA + (i / steps) * (endA - startA);
        pts.push(
          new Array(cx + pxToX(r * Math.cos(a)), cy + pxToY(r * Math.sin(a))),
        );
      }
      const innerR = r * 0.62;
      const innerShift = r * 0.34;
      for (let i = steps; i >= 0; i--) {
        const a = startA + (i / steps) * (endA - startA);
        pts.push(
          new Array(
            cx + pxToX(innerShift + innerR * Math.cos(a)),
            cy + pxToY(innerR * Math.sin(a)),
          ),
        );
      }
      return pts;
    }

    if (kind === "arrow") {
      const raw = new Array(
        new Array(-r, r * 0.36),
        new Array(r * 0.1, r * 0.36),
        new Array(r * 0.1, r * 0.85),
        new Array(r * 1.05, 0),
        new Array(r * 0.1, -r * 0.85),
        new Array(r * 0.1, -r * 0.36),
        new Array(-r, -r * 0.36),
      );
      for (let i = 0; i < raw.length; i++) {
        const p = raw.at(i);
        pts.push(new Array(cx + pxToX(p.at(0)), cy + pxToY(p.at(1))));
      }
      return pts;
    }

    // lightning bolt
    const raw = new Array(
      new Array(r * 0.15, r * 1.08),
      new Array(-r * 0.68, -r * 0.08),
      new Array(-r * 0.05, -r * 0.08),
      new Array(-r * 0.25, -r * 1.08),
      new Array(r * 0.68, r * 0.12),
      new Array(r * 0.05, r * 0.12),
    );
    for (let i = 0; i < raw.length; i++) {
      const p = raw.at(i);
      pts.push(new Array(cx + pxToX(p.at(0)), cy + pxToY(p.at(1))));
    }
    return pts;
  }

  function setPolygonStroke(poly, color, width, visible = true) {
    if (!poly || !poly.borders) return;
    for (let i = 0; i < poly.borders.length; i++) {
      poly.borders.at(i).setAttribute({
        strokeColor: color,
        strokeWidth: width,
        visible,
      });
    }
  }

  // 1. Top Membership Readout (mini shape icon + SVG-centered "∈ S" / "∉ S") & Reset Button
  const PREVIEW_X = 6.15;
  const PREVIEW_Y = 8.85;
  const PREVIEW_R_PX = 12;

  const previewShapes = {};
  shapesData.forEach((item) => {
    const poly = board.create(
      "polygon",
      buildShapePoints(PREVIEW_X, PREVIEW_Y, PREVIEW_R_PX, item.kind),
      {
        fillColor: activeColors[item.colorKey],
        fillOpacity: 0.96,
        hasInnerPoints: false,
        vertices: { visible: false, fixed: true },
        borders: {
          strokeColor: activeColors.primary,
          strokeWidth: 1.2,
          highlight: false,
          fixed: true,
        },
        visible: false,
        highlight: false,
        fixed: true,
        layer: 9,
      },
    );
    if (poly.rendNode) poly.rendNode.style.pointerEvents = "none";
    setPolygonStroke(poly, activeColors.primary, 1.2, false);
    previewShapes[item.id] = poly;
  });

  const readoutEl = document.createElement("div");
  Object.assign(readoutEl.style, {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "76px",
    height: "40px",
    pointerEvents: "none",
    userSelect: "none",
    whiteSpace: "nowrap",
  });
  container.appendChild(readoutEl);
  GardenJXG.placeOverlay(board, container, readoutEl, 7.65, PREVIEW_Y);

  function updateReadout() {
    const sel = getSelectedItem();
    const isMember = sel ? sel.member : true;
    const symColor = sel
      ? isMember
        ? activeColors.c
        : activeColors.red
      : dimmedColors.primary;
    const setColor = sel ? activeColors.a : dimmedColors.a;
    const fontFamily = GardenJXG.FONT_FAMILY || "sans-serif";

    const slash = isMember
      ? ""
      : `<line x1="25" y1="10" x2="15" y2="30" stroke="${symColor}" stroke-width="2.9" stroke-linecap="round" />`;

    readoutEl.innerHTML = `
      <svg width="76" height="40" viewBox="0 0 76 40" style="display:block;overflow:visible;">
        <path
          d="M 28 12 L 19 12 A 8 8 0 0 0 19 28 L 28 28 M 11 20 L 28 20"
          fill="none"
          stroke="${symColor}"
          stroke-width="3.1"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        ${slash}
        <text
          x="55"
          y="18.5"
          text-anchor="middle"
          dominant-baseline="central"
          font-family="${fontFamily.replace(/"/g, "'")}"
          font-size="32"
          font-weight="700"
          fill="${setColor}"
        >S</text>
      </svg>
    `;
  }

  GardenJXG.createResetButton(board, PALETTE, new Array(14.0, 8.95), () => {
    selectedId = null;
    stages.reset();
    updateScene();
  });

  // 2. Circle for Set S
  const setCircle = board.create(
    "polygon",
    buildCirclePoints(SET_X, SET_Y, SET_R_PX, 48),
    {
      fillColor: dimmedColors.a,
      fillOpacity: 0.08,
      hasInnerPoints: false,
      vertices: { visible: false, fixed: true },
      borders: {
        strokeColor: dimmedColors.a,
        strokeWidth: 2.2,
        highlight: false,
        fixed: true,
      },
      highlight: false,
      fixed: true,
      layer: 2,
    },
  );
  if (setCircle.rendNode) setCircle.rendNode.style.pointerEvents = "none";

  const setTitle = GardenJXG.createText(
    board,
    new Array(SET_X, SET_Y + pxToY(SET_R_PX + 18)),
    "S",
    "title",
    { fontSize: 20, color: dimmedColors.a },
  );
  const outsideTitle = GardenJXG.createText(
    board,
    new Array(11.05, SET_Y + pxToY(SET_R_PX + 18)),
    "Outside S",
    "caption",
    { fontSize: 13, color: dimmedColors.subtext },
  );
  // 3. Create Outer Pulse Halos, Selection Halos, Shapes & Generous Hitboxes
  const shapeNodes = shapesData.map((item) => {
    const pulseHalo = board.create(
      "polygon",
      buildCirclePoints(item.x, item.y, item.rPx + 12, 36),
      {
        fillColor: activeColors[item.colorKey],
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
    const ring = board.create(
      "polygon",
      buildCirclePoints(item.x, item.y, item.rPx + 7, 36),
      {
        fillOpacity: 0,
        hasInnerPoints: false,
        vertices: { visible: false, fixed: true },
        borders: {
          strokeColor: activeColors.c,
          strokeWidth: 2.3,
          highlight: false,
          fixed: true,
          visible: false,
        },
        highlight: false,
        fixed: true,
        layer: 6,
      },
    );
    if (ring.rendNode) ring.rendNode.style.pointerEvents = "none";
    const shape = board.create(
      "polygon",
      buildShapePoints(item.x, item.y, item.rPx, item.kind),
      {
        fillColor: activeColors[item.colorKey],
        fillOpacity: 0.92,
        hasInnerPoints: false,
        vertices: { visible: false, fixed: true },
        borders: {
          strokeColor: activeColors.primary,
          strokeWidth: 1.3,
          highlight: false,
          fixed: true,
        },
        highlight: false,
        fixed: true,
        layer: 7,
      },
    );
    if (shape.rendNode) shape.rendNode.style.pointerEvents = "none";
    const hitZone = board.create(
      "polygon",
      buildCirclePoints(item.x, item.y, item.rPx + 14, 24),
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
      hitZone.rendNode.style.outline = "none";
      hitZone.rendNode.style.webkitTapHighlightColor = "transparent";
      GardenJXG.onTap(hitZone.rendNode, () => {
        selectedId = item.id;
        if (item.member) {
          stages.advanceFrom("inside");
        } else {
          stages.advanceFrom("inside");
          stages.advanceFrom("outside");
        }
        updateScene();
      });
    }
    return { item, shape, ring, pulseHalo };
  });
  // 4. Sync Progressive Dimming, Outer Pulse Halo, Selection Halo & Top Mini Shape
  function updateScene() {
    try {
      board.suspendUpdate();
      const hasSelection = selectedId !== null;
      const setTheme = getColors(!hasSelection);
      setCircle.setAttribute({
        fillColor: setTheme.a,
        fillOpacity: hasSelection ? 0.1 : 0.05,
      });
      setPolygonStroke(setCircle, setTheme.a, 2.2, true);
      setTitle.setAttribute({ color: setTheme.a });
      outsideTitle.setAttribute({ color: setTheme.subtext });
      shapeNodes.forEach(({ item, shape, ring, pulseHalo }) => {
        const isSelected = item.id === selectedId;
        const shouldPulse =
          (stages.is("inside") && item.id === PULSE_INSIDE_ID) ||
          (stages.is("outside") && item.id === PULSE_OUTSIDE_ID);
        const isDimmed = !stages.is("done") && !isSelected && !shouldPulse;
        const theme = getColors(isDimmed);
        const fillCol = theme[item.colorKey];
        shape.setAttribute({
          fillColor: fillCol,
          fillOpacity: isDimmed ? 0.45 : 0.94,
        });
        if (shape.rendNode) {
          shape.rendNode.style.fill = fillCol;
          shape.rendNode.style.fillOpacity = isDimmed ? "0.45" : "0.94";
        }
        const haloColor = activeColors[item.colorKey];
        pulseHalo.setAttribute({
          visible: shouldPulse,
          fillColor: haloColor,
        });
        if (pulseHalo.rendNode) {
          pulseHalo.rendNode.style.fill = haloColor;
          pulseHalo.rendNode.classList.toggle(
            "jxg-clickable-basket",
            shouldPulse,
          );
        }
        if (shouldPulse) {
          GardenJXG.registerPulse(pulseHalo, {
            min: 0.08,
            max: 0.36,
            offset: 0,
          });
        } else {
          GardenJXG.unregisterPulse(pulseHalo);
          if (pulseHalo.rendNode) {
            pulseHalo.rendNode.style.fillOpacity = "0";
          }
        }
        setPolygonStroke(
          shape,
          isDimmed ? theme.border : theme.primary,
          isSelected ? 1.8 : 1.2,
          true,
        );
        const ringColor = item.member ? activeColors.c : activeColors.red;
        setPolygonStroke(ring, ringColor, 2.3, isSelected);
      });
      shapesData.forEach((item) => {
        const poly = previewShapes[item.id];
        const show = item.id === selectedId;
        const fillCol = activeColors[item.colorKey];
        poly.setAttribute({
          visible: show,
          fillColor: fillCol,
          fillOpacity: 0.96,
        });
        if (poly.rendNode) {
          poly.rendNode.style.fill = fillCol;
        }
        setPolygonStroke(poly, activeColors.primary, 1.2, show);
      });
      updateReadout();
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
