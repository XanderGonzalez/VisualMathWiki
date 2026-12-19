document.addEventListener("DOMContentLoaded", () => {
  const containerId = "single-apple-basket";
  const container = document.getElementById(containerId);

  if (!container || typeof JXG === "undefined" || !window.GardenJXG) return;

  const PALETTE = GardenJXG.getPalette(container);
  const board = GardenJXG.createBoard(
    containerId,
    new Array(0, 8.2, 14.6, 0),
    520,
    292,
  );

  GardenJXG.enableNativeScroll(containerId);

  const MAX_APPLES = 9;
  let count = 2;
  const stages = GardenJXG.createStageTracker(new Array("tap", "done"));

  const basketCfg = {
    x: 7.3,
    y: 1.55,
    width: 4.5,
    height: 3.1,
  };

  const halfW = basketCfg.width / 2;
  const topY = basketCfg.y + basketCfg.height;
  const botY = basketCfg.y;
  const botHalfW = halfW * 0.82;

  // 1. Count Readout Above the Basket & Reset Button
  const countReadout = GardenJXG.createText(
    board,
    new Array(basketCfg.x, 6.45),
    () => String(count),
    "equation",
    {
      fontSize: 38,
      color: PALETTE.dimmed.primary,
    },
  );

  const captionText = GardenJXG.createText(
    board,
    new Array(basketCfg.x, 5.45),
    () => (count === 1 ? "1 apple" : count + " apples"),
    "caption",
    {
      fontSize: 14,
      color: PALETTE.dimmed.subtext,
    },
  );

  GardenJXG.createResetButton(board, PALETTE, new Array(14.1, 7.55), () => {
    count = 2;
    stages.reset();
    updateScene();
  });

  // 2. Outer Pulse Halo & Clickable Basket Polygon
  const pulseHalo = board.create(
    "polygon",
    new Array(
      new Array(basketCfg.x - halfW - 0.24, topY + 0.2),
      new Array(basketCfg.x + halfW + 0.24, topY + 0.2),
      new Array(basketCfg.x + botHalfW + 0.24, botY - 0.2),
      new Array(basketCfg.x - botHalfW - 0.24, botY - 0.2),
    ),
    {
      fillColor: PALETTE.active.amber,
      fillOpacity: 0,
      hasInnerPoints: false,
      vertices: { visible: false, fixed: true },
      borders: { visible: false },
      visible: false,
      highlight: false,
      fixed: true,
      layer: 4,
    },
  );
  if (pulseHalo.rendNode) pulseHalo.rendNode.style.pointerEvents = "none";

  const basketPoly = board.create(
    "polygon",
    new Array(
      new Array(basketCfg.x - halfW, topY),
      new Array(basketCfg.x + halfW, topY),
      new Array(basketCfg.x + botHalfW, botY),
      new Array(basketCfg.x - botHalfW, botY),
    ),
    {
      fillColor: PALETTE.active.amber,
      fillOpacity: 0.18,
      hasInnerPoints: true,
      vertices: { visible: false, fixed: true },
      borders: { visible: false },
      highlight: false,
      fixed: true,
      layer: 5,
    },
  );

  if (basketPoly.rendNode) {
    basketPoly.rendNode.style.cursor = "pointer";
    GardenJXG.onTap(basketPoly.rendNode, () => {
      count = (count + 1) % (MAX_APPLES + 1);
      stages.advanceFrom("tap");
      updateScene();
    });
  }

  // 3. Pre-Built 3x3 Apple Pool (body + leaf)
  const apples = new Array();
  const cols = 3;
  const xSpacing = 0.96;
  const ySpacing = 0.88;
  const baseYOffset = 0.62;

  for (let i = 0; i < MAX_APPLES; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);

    const ax = basketCfg.x + (col - (cols - 1) / 2) * xSpacing;
    const ay = basketCfg.y + baseYOffset + row * ySpacing;

    const body = board.create("point", new Array(ax, ay), {
      size: 9.5,
      fillColor: PALETTE.active.appleFill,
      strokeColor: PALETTE.active.appleStroke,
      strokeWidth: 1.3,
      withLabel: false,
      highlight: false,
      showInfobox: false,
      fixed: true,
      visible: false,
      layer: 7,
    });

    const leaf = board.create("point", new Array(ax + 0.1, ay + 0.25), {
      size: 2.8,
      fillColor: PALETTE.active.leafFill,
      strokeColor: PALETTE.active.leafStroke,
      withLabel: false,
      highlight: false,
      showInfobox: false,
      fixed: true,
      visible: false,
      layer: 8,
    });

    if (body.rendNode) body.rendNode.style.pointerEvents = "none";
    if (leaf.rendNode) leaf.rendNode.style.pointerEvents = "none";

    apples.push({ body, leaf });
  }

  // 4. Sync Pulse, Basket Style & Apple Visibility
  function updateScene() {
    try {
      board.suspendUpdate();
      const shouldPulse = stages.is("tap");
      const theme = PALETTE.active;

      countReadout.setAttribute({
        color: shouldPulse ? PALETTE.dimmed.primary : theme.primary,
      });
      captionText.setAttribute({
        color: shouldPulse ? PALETTE.dimmed.subtext : theme.subtext,
      });

      basketPoly.setAttribute({
        fillColor: theme.amber,
        fillOpacity: 0.18,
      });
      if (basketPoly.rendNode) {
        basketPoly.rendNode.style.stroke = theme.amber;
        basketPoly.rendNode.style.strokeWidth = "2.5px";
        basketPoly.rendNode.style.strokeLinejoin = "round";
        basketPoly.rendNode.style.strokeLinecap = "round";
      }

      pulseHalo.setAttribute({
        visible: shouldPulse,
        fillColor: theme.amber,
      });
      if (pulseHalo.rendNode) {
        pulseHalo.rendNode.style.fill = theme.amber;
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
        GardenJXG.syncCSSAnimations("jxg-basket-pulse");
      } else {
        GardenJXG.unregisterPulse(pulseHalo);
        if (pulseHalo.rendNode) {
          pulseHalo.rendNode.style.fillOpacity = "0";
        }
      }

      for (let i = 0; i < apples.length; i++) {
        const apple = apples.at(i);
        const show = i < count;
        if (apple.body.rendNode) {
          apple.body.rendNode.style.fill = theme.appleFill;
          apple.body.rendNode.style.stroke = theme.appleStroke;
        }
        if (apple.leaf.rendNode) {
          apple.leaf.rendNode.style.fill = theme.leafFill;
          apple.leaf.rendNode.style.stroke = theme.leafStroke;
        }
        apple.body.setAttribute({
          visible: show,
          fillColor: theme.appleFill,
          strokeColor: theme.appleStroke,
        });
        apple.leaf.setAttribute({
          visible: show,
          fillColor: theme.leafFill,
          strokeColor: theme.leafStroke,
        });
      }
    } finally {
      board.unsuspendUpdate();
      board.fullUpdate();
    }
  }

  updateScene();
});
