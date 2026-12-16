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

  board.options.precision.touch = 28;
  board.options.precision.touchMaxDist = 36;
  container.style.touchAction = "none";

  // Inject grabbing cursor override once so it works immediately without external SCSS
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

  // 0. Always-Visible Centered Custom Horizontal Scrollbar
  const scrollWrapper =
    container.closest(".jxg-scroll-wrapper") || container.parentElement;
  if (scrollWrapper) {
    scrollWrapper.style.scrollbarWidth = "none";

    const bar = document.createElement("div");
    bar.className = "jxg-custom-scrollbar";
    Object.assign(bar.style, {
      display: "block",
      position: "relative",
      width: "100%",
      maxWidth: "522px",
      height: "14px",
      marginTop: "6px",
      marginLeft: "auto",
      marginRight: "auto",
      backgroundColor: PALETTE.active.bg || "#202324",
      border: "1px solid " + (PALETTE.active.border || "#3a3e41"),
      borderRadius: "7px",
      boxSizing: "border-box",
      touchAction: "none",
      userSelect: "none",
      cursor: "pointer",
    });

    const thumb = document.createElement("div");
    thumb.className = "jxg-custom-thumb";
    Object.assign(thumb.style, {
      position: "absolute",
      top: "2px",
      left: "0px",
      height: "8px",
      minWidth: "36px",
      backgroundColor: PALETTE.active.subtext || "#6b7280",
      borderRadius: "4px",
      cursor: "grab",
    });

    bar.appendChild(thumb);
    scrollWrapper.insertAdjacentElement("afterend", bar);

    function syncCustomScrollbar() {
      const wrapperW = scrollWrapper.offsetWidth;
      if (wrapperW > 0) {
        bar.style.width = wrapperW + "px";
      }

      const scrollW = scrollWrapper.scrollWidth;
      const clientW = scrollWrapper.clientWidth;
      const trackW = Math.max(36, bar.clientWidth - 4);

      if (scrollW <= clientW + 1) {
        bar.style.opacity = "0.4";
        bar.style.cursor = "default";
        thumb.style.cursor = "default";
        thumb.style.width = trackW + "px";
        thumb.style.transform = "translateX(2px)";
        return;
      }

      bar.style.opacity = "1";
      bar.style.cursor = "pointer";
      thumb.style.cursor = "grab";
      const thumbW = Math.max(36, (clientW / scrollW) * trackW);
      const maxScroll = scrollW - clientW;
      const maxThumbX = trackW - thumbW;
      const thumbX =
        maxScroll > 0 ? (scrollWrapper.scrollLeft / maxScroll) * maxThumbX : 0;

      thumb.style.width = thumbW + "px";
      thumb.style.transform = "translateX(" + (thumbX + 2) + "px)";
    }

    scrollWrapper.addEventListener("scroll", syncCustomScrollbar, {
      passive: true,
    });
    window.addEventListener("resize", syncCustomScrollbar);

    let draggingBar = false;
    let startX = 0;
    let startScrollLeft = 0;

    bar.addEventListener("pointerdown", (e) => {
      if (scrollWrapper.scrollWidth <= scrollWrapper.clientWidth + 1) return;
      e.preventDefault();
      draggingBar = true;
      setGrabbing(true);
      bar.setPointerCapture(e.pointerId);

      if (e.target !== thumb) {
        const rect = bar.getBoundingClientRect();
        const clickRatio = Math.max(
          0,
          Math.min(1, (e.clientX - rect.left) / rect.width),
        );
        scrollWrapper.scrollLeft =
          clickRatio * (scrollWrapper.scrollWidth - scrollWrapper.clientWidth);
      }

      startX = e.clientX;
      startScrollLeft = scrollWrapper.scrollLeft;
    });

    bar.addEventListener("pointermove", (e) => {
      if (!draggingBar) return;
      const trackW = bar.clientWidth - 4;
      const thumbW = thumb.offsetWidth;
      const maxThumbX = Math.max(1, trackW - thumbW);
      const maxScroll = scrollWrapper.scrollWidth - scrollWrapper.clientWidth;
      const dx = e.clientX - startX;
      scrollWrapper.scrollLeft = startScrollLeft + (dx / maxThumbX) * maxScroll;
    });

    const stopBarDrag = () => {
      if (!draggingBar) return;
      draggingBar = false;
      setGrabbing(false);
      const canScroll =
        scrollWrapper.scrollWidth > scrollWrapper.clientWidth + 1;
      bar.style.cursor = canScroll ? "pointer" : "default";
      thumb.style.cursor = canScroll ? "grab" : "default";
    };

    bar.addEventListener("pointerup", stopBarDrag);
    bar.addEventListener("pointercancel", stopBarDrag);

    syncCustomScrollbar();
    requestAnimationFrame(syncCustomScrollbar);
    setTimeout(syncCustomScrollbar, 150);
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

  function isStageDimmed(key) {
    if (key === "A") return false;
    if (key === "B") return hintStage === "A";
    if (key === "C") return hintStage !== "done";
    return false;
  }

  // 1. Top Control Bar (y = 9.15)
  const activeTabText = "#111315";
  const inactiveTabText = PALETTE.active.primary;

  const pillBg = board.create(
    "polygon",
    new Array(
      new Array(0.5, 9.48),
      new Array(4.3, 9.48),
      new Array(4.3, 8.82),
      new Array(0.5, 8.82),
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
      new Array(() => (mode === "rational" ? 0.56 : 2.4), 9.42),
      new Array(() => (mode === "rational" ? 2.4 : 4.24), 9.42),
      new Array(() => (mode === "rational" ? 2.4 : 4.24), 8.88),
      new Array(() => (mode === "rational" ? 0.56 : 2.4), 8.88),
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

  const rationalLabel = GardenJXG.createText(
    board,
    new Array(1.48, 9.15),
    "Rational ℚ",
    "control",
    {
      color: activeTabText,
    },
  );
  const realLabel = GardenJXG.createText(
    board,
    new Array(3.32, 9.15),
    "Real ℝ",
    "control",
    {
      color: inactiveTabText,
    },
  );
  if (rationalLabel.rendNode)
    rationalLabel.rendNode.style.pointerEvents = "none";
  if (realLabel.rendNode) realLabel.rendNode.style.pointerEvents = "none";

  const resetBtn = GardenJXG.createText(
    board,
    new Array(14.1, 9.15),
    "↺ Reset",
    "control",
    {
      anchorX: "right",
      color: PALETTE.active.subtext,
    },
  );

  // 2. Dedicated Full-Width Equation Row (y = 7.75)
  GardenJXG.createText(
    board,
    new Array(7.3, 7.75),
    () => {
      const dimCol = PALETTE.dimmed.primary || "#57534e";
      const bStyle = isStageDimmed("B") ? 'style="color:' + dimCol + '"' : "";
      const cStyle = isStageDimmed("C") ? 'style="color:' + dimCol + '"' : "";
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
  // 4. Horizontal Track Lines, Visible Handles & Wide Mobile Touch Halos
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
  const handleA = board.create(
    "glider",
    new Array(toBoardX(valA), Y_A + 0.28, trackA),
    {
      size: 7.5,
      fillColor: PALETTE.active.blue,
      strokeColor: PALETTE.active.primary,
      strokeWidth: 1.5,
      withLabel: false,
      highlight: false,
      showInfobox: false,
      layer: 9,
    },
  );
  const touchHaloA = board.create(
    "glider",
    new Array(toBoardX(valA), Y_A + 0.28, trackA),
    {
      size: 22,
      fillColor: PALETTE.active.blue,
      fillOpacity: 0,
      strokeOpacity: 0,
      withLabel: false,
      highlight: false,
      showInfobox: false,
      layer: 10,
    },
  );
  const handleB = board.create(
    "glider",
    new Array(toBoardX(valA + valB), Y_B + 0.28, trackB),
    {
      size: 7.5,
      fillColor: PALETTE.active.amber,
      strokeColor: PALETTE.active.primary,
      strokeWidth: 1.5,
      withLabel: false,
      highlight: false,
      showInfobox: false,
      layer: 9,
    },
  );
  const touchHaloB = board.create(
    "glider",
    new Array(toBoardX(valA + valB), Y_B + 0.28, trackB),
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
  // 6. Sync Helper, Grabbing Cursors & Drag Handlers
  const interactiveHandles = new Array(
    handleA,
    touchHaloA,
    handleB,
    touchHaloB,
  );
  interactiveHandles.forEach((el) => {
    if (!el) return;
    if (el.rendNode) el.rendNode.style.cursor = "grab";
    el.on("over", () => {
      if (!document.body.classList.contains("jxg-is-grabbing")) {
        container.style.cursor = "grab";
      }
    });
    el.on("out", () => {
      if (!document.body.classList.contains("jxg-is-grabbing")) {
        container.style.cursor = "default";
      }
    });
    el.on("down", () => {
      setGrabbing(true);
    });
    el.on("drag", () => {
      setGrabbing(true);
    });
    el.on("up", () => {
      setGrabbing(false);
    });
  });
  board.on("up", () => setGrabbing(false));
  window.addEventListener("pointerup", () => setGrabbing(false));
  window.addEventListener("mouseup", () => setGrabbing(false));
  window.addEventListener("pointercancel", () => setGrabbing(false));
  function syncAllHandles() {
    board.update();
    handleA.setPosition(
      JXG.COORDS_BY_USER,
      new Array(toBoardX(valA), Y_A + 0.28),
    );
    touchHaloA.setPosition(
      JXG.COORDS_BY_USER,
      new Array(toBoardX(valA), Y_A + 0.28),
    );
    handleB.setPosition(
      JXG.COORDS_BY_USER,
      new Array(toBoardX(valA + valB), Y_B + 0.28),
    );
    touchHaloB.setPosition(
      JXG.COORDS_BY_USER,
      new Array(toBoardX(valA + valB), Y_B + 0.28),
    );
  }
  function onDragA() {
    const nextA = snapValue(fromBoardX(this.X()));
    if (nextA !== valA) {
      valA = nextA;
      syncAllHandles();
    }
    if (hintStage === "A") {
      hintStage = "B";
      updateScene();
    }
  }
  function onDragB() {
    const nextB = snapValue(fromBoardX(this.X()) - valA);
    if (nextB !== valB) {
      valB = nextB;
      handleB.setPosition(
        JXG.COORDS_BY_USER,
        new Array(toBoardX(valA + valB), Y_B + 0.28),
      );
      touchHaloB.setPosition(
        JXG.COORDS_BY_USER,
        new Array(toBoardX(valA + valB), Y_B + 0.28),
      );
    }
    if (hintStage === "B") {
      hintStage = "done";
      updateScene();
    }
  }
  handleA.on("drag", onDragA);
  touchHaloA.on("drag", onDragA);
  handleB.on("drag", onDragB);
  touchHaloB.on("drag", onDragB);
  if (pillBg.rendNode) {
    pillBg.rendNode.style.cursor = "pointer";
    GardenJXG.onTap(pillBg.rendNode, () => {
      mode = mode === "rational" ? "real" : "rational";
      valA = snapValue(valA);
      valB = snapValue(valB);
      syncAllHandles();
      updateScene();
    });
  }
  if (resetBtn.rendNode) {
    resetBtn.rendNode.style.cursor = "pointer";
    GardenJXG.onTap(resetBtn.rendNode, () => {
      valA = 0;
      valB = 0;
      hintStage = "A";
      syncAllHandles();
      updateScene();
    });
  }
  // 7. Guaranteed-Flush Theme & Progressive Dimming Sync
  function styleRuler(ruler, key) {
    const dimmed = isStageDimmed(key);
    const theme = getColors(dimmed);
    const accent = key === "A" ? theme.a : key === "B" ? theme.b : theme.c;
    const strokeCol = dimmed ? theme.border : accent;
    const isRational = mode === "rational";
    ruler.rowLabel.setAttribute({ color: accent });
    ruler.body.setAttribute({
      fillColor: theme.bg,
      strokeColor: strokeCol,
    });
    if (ruler.body.rendNode) {
      ruler.body.rendNode.style.stroke = strokeCol;
    }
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
      const isRat = mode === "rational";
      const pillCol = isRat ? PALETTE.active.blue : PALETTE.active.leafFill;
      modePill.setAttribute({
        fillColor: pillCol,
        fillOpacity: 1,
      });
      if (modePill.rendNode) {
        modePill.rendNode.style.fill = pillCol;
      }
      rationalLabel.setAttribute({
        color: isRat ? activeTabText : inactiveTabText,
      });
      realLabel.setAttribute({
        color: !isRat ? activeTabText : inactiveTabText,
      });
      styleRuler(rulerA, "A");
      styleRuler(rulerB, "B");
      styleRuler(rulerC, "C");
      const themeA = getColors(isStageDimmed("A"));
      const themeB = getColors(isStageDimmed("B"));
      const themeC = getColors(isStageDimmed("C"));
      handleA.setAttribute({
        fillColor: themeA.a,
        strokeColor: themeA.primary,
      });
      handleB.setAttribute({
        fillColor: themeB.b,
        strokeColor: themeB.primary,
      });
      pointC.setAttribute({ fillColor: themeC.c, strokeColor: themeC.primary });
      vecA.setAttribute({ strokeColor: themeA.a });
      vecB.setAttribute({ strokeColor: themeB.b });
      vecC.setAttribute({ strokeColor: themeC.c });
      guideAB.setAttribute({ strokeColor: themeB.a });
      guideBC.setAttribute({ strokeColor: themeC.c });
      if (handleA.rendNode) {
        handleA.rendNode.style.cursor = "grab";
        handleA.rendNode.classList.toggle(
          "jxg-clickable-basket",
          hintStage === "A",
        );
      }
      if (touchHaloA.rendNode) {
        touchHaloA.rendNode.style.cursor = "grab";
      }
      if (handleB.rendNode) {
        handleB.rendNode.style.cursor = "grab";
        handleB.rendNode.classList.toggle(
          "jxg-clickable-basket",
          hintStage === "B",
        );
      }
      if (touchHaloB.rendNode) {
        touchHaloB.rendNode.style.cursor = "grab";
      }
    } finally {
      board.unsuspendUpdate();
      board.fullUpdate();
    }
  }
  updateScene();
});
