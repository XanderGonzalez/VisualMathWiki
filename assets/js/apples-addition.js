document.addEventListener("DOMContentLoaded", () => {
  const containerId = "apples-addition";
  const container = document.getElementById(containerId);

  if (!container || typeof JXG === "undefined" || !window.GardenJXG) return;

  const PALETTE = GardenJXG.getPalette(container);
  const board = GardenJXG.createBoard(
    containerId,
    new Array(0, 8.2, 14.6, 0),
    520,
    292,
  );

  GardenJXG.enableTouch(board, container);

  let countA = 2;
  let countB = 1;
  const MAX_APPLES = 6;
  let hintStage = "A"; // 'A' -> 'B' -> 'done'

  const baskets = {
    A: { x: 2.2, y: 2.3, width: 3.1, height: 2.4, interactive: true },
    B: { x: 6.7, y: 2.3, width: 3.1, height: 2.4, interactive: true },
    C: { x: 11.75, y: 2.3, width: 4.4, height: 3.0, interactive: false },
  };

  const basketObjs = {};

  function createBasket(key, cfg, onClickHandler) {
    const halfW = cfg.width / 2;
    const topY = cfg.y + cfg.height;
    const botY = cfg.y;
    const botHalfW = halfW * 0.82;

    const poly = board.create(
      "polygon",
      new Array(
        new Array(cfg.x - halfW, topY),
        new Array(cfg.x + halfW, topY),
        new Array(cfg.x + botHalfW, botY),
        new Array(cfg.x - botHalfW, botY),
      ),
      {
        fillColor: PALETTE.active.amber,
        fillOpacity: 0.18,
        highlight: false,
        hasInnerPoints: true,
        fixed: true,
        vertices: { visible: false },
        borders: { visible: false },
      },
    );

    const titleText = GardenJXG.createText(
      board,
      new Array(cfg.x, botY - 0.65),
      key.toLowerCase(),
      "title",
      {
        color: PALETTE.active.primary,
        fontSize: 22,
      },
    );

    const countText = GardenJXG.createText(
      board,
      new Array(cfg.x, botY - 1.35),
      () => {
        if (key === "A") return "Count: " + countA;
        if (key === "B") return "Count: " + countB;
        return "Total: " + (countA + countB);
      },
      "caption",
      { color: PALETTE.active.subtext },
    );

    if (cfg.interactive && onClickHandler && poly.rendNode) {
      GardenJXG.onTap(poly.rendNode, onClickHandler);
    }

    basketObjs[key] = { poly, titleText, countText };
  }

  function createApplePool(cfg, maxCount, startsDimmed = false) {
    const apples = new Array();
    const isBasketC = maxCount > MAX_APPLES;
    const initTheme = startsDimmed ? PALETTE.dimmed : PALETTE.active;

    const cols = isBasketC ? 4 : 3;
    const xSpacing = isBasketC ? 0.74 : 0.7;
    const ySpacing = isBasketC ? 0.76 : 0.82;
    const baseYOffset = isBasketC ? 0.55 : 0.62;

    for (let i = 0; i < maxCount; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);

      const ax = cfg.x + (col - (cols - 1) / 2) * xSpacing;
      const ay = cfg.y + baseYOffset + row * ySpacing;

      const body = board.create("point", new Array(ax, ay), {
        size: 8.5,
        fillColor: initTheme.appleFill,
        strokeColor: initTheme.appleStroke,
        strokeWidth: 1.2,
        withLabel: false,
        highlight: false,
        showInfobox: false,
        fixed: true,
        visible: false,
      });

      const leaf = board.create("point", new Array(ax + 0.09, ay + 0.22), {
        size: 2.5,
        fillColor: initTheme.leafFill,
        strokeColor: initTheme.leafStroke,
        withLabel: false,
        highlight: false,
        showInfobox: false,
        fixed: true,
        visible: false,
      });

      if (body.rendNode) body.rendNode.style.pointerEvents = "none";
      if (leaf.rendNode) leaf.rendNode.style.pointerEvents = "none";

      apples.push({ body, leaf });
    }
    return apples;
  }

  function applyBasketStyle(key, apples, count) {
    const dimmed = GardenJXG.isStageDimmed(hintStage, key);
    const theme = dimmed ? PALETTE.dimmed : PALETTE.active;
    const strokeCol = key === "C" ? theme.blue : theme.amber;
    const fillOp = dimmed ? 0.05 : 0.18;

    const { poly, titleText, countText } = basketObjs[key];

    poly.setAttribute({
      fillColor: strokeCol,
      fillOpacity: fillOp,
    });

    if (poly.rendNode) {
      poly.rendNode.style.stroke = strokeCol;
      poly.rendNode.style.strokeWidth = "2.5px";
      poly.rendNode.style.strokeLinejoin = "round";
      poly.rendNode.style.strokeLinecap = "round";

      const shouldPulse =
        (key === "A" && hintStage === "A") ||
        (key === "B" && hintStage === "B");
      poly.rendNode.classList.toggle("jxg-clickable-basket", shouldPulse);
    }

    titleText.setAttribute({ color: theme.primary });
    countText.setAttribute({ color: theme.subtext });

    apples.forEach((apple, idx) => {
      const show = idx < count;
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
    });
  }

  createBasket("A", baskets.A, () => {
    countA = (countA + 1) % (MAX_APPLES + 1);
    if (hintStage === "A") hintStage = "B";
    updateScene();
  });

  createBasket("B", baskets.B, () => {
    countB = (countB + 1) % (MAX_APPLES + 1);
    if (hintStage === "B") hintStage = "done";
    updateScene();
  });

  createBasket("C", baskets.C, null);

  const plusOp = GardenJXG.createText(
    board,
    new Array(4.45, 3.6),
    "+",
    "operator",
    { color: PALETTE.dimmed.subtext },
  );

  const eqOp = GardenJXG.createText(
    board,
    new Array(8.9, 3.6),
    "=",
    "operator",
    { color: PALETTE.dimmed.subtext },
  );

  GardenJXG.createText(
    board,
    new Array(7.3, 6.95),
    () => {
      const dimColor = PALETTE.dimmed.primary;
      const bStyle = GardenJXG.isStageDimmed(hintStage, "B")
        ? 'style="color:' + dimColor + '"'
        : "";
      const cStyle = GardenJXG.isStageDimmed(hintStage, "C")
        ? 'style="color:' + dimColor + '"'
        : "";
      return (
        countA +
        "  <span " +
        bStyle +
        ">+  " +
        countB +
        "</span>  <span " +
        cStyle +
        ">=  " +
        (countA + countB) +
        "</span>"
      );
    },
    "equation",
    { color: PALETTE.active.primary },
  );

  GardenJXG.createResetButton(board, PALETTE, new Array(14.1, 7.55), () => {
    countA = 2;
    countB = 1;
    hintStage = "A";
    updateScene();
  });

  const applesA = createApplePool(baskets.A, MAX_APPLES, false);
  const applesB = createApplePool(baskets.B, MAX_APPLES, true);
  const applesC = createApplePool(baskets.C, MAX_APPLES * 2, true);

  function updateScene() {
    try {
      board.suspendUpdate();
      applyBasketStyle("A", applesA, countA);
      applyBasketStyle("B", applesB, countB);
      applyBasketStyle("C", applesC, countA + countB);

      plusOp.setAttribute({
        color: GardenJXG.isStageDimmed(hintStage, "B")
          ? PALETTE.dimmed.subtext
          : PALETTE.active.subtext,
      });
      eqOp.setAttribute({
        color: GardenJXG.isStageDimmed(hintStage, "C")
          ? PALETTE.dimmed.subtext
          : PALETTE.active.subtext,
      });
    } finally {
      board.unsuspendUpdate();
      board.fullUpdate();
    }
  }

  updateScene();
});
