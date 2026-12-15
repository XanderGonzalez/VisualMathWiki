document.addEventListener('DOMContentLoaded', () => {
  const containerId = 'apples-addition';
  const container = document.getElementById(containerId);

  if (!container || typeof JXG === 'undefined' || !window.GardenJXG) return;

  const PALETTE = GardenJXG.getPalette(container);
  const board = GardenJXG.createBoard(containerId, [0, 8.2, 14.6, 0], 520, 292);

  let countA = 2;
  let countB = 1;
  const MAX_APPLES = 6;
  let hintStage = 'A'; // 'A' -> 'B' -> 'done'

  const baskets = {
    A: { x: 2.2, y: 2.3, width: 3.1, height: 2.4, interactive: true },
    B: { x: 6.7, y: 2.3, width: 3.1, height: 2.4, interactive: true },
    C: { x: 11.75, y: 2.3, width: 4.4, height: 3.0, interactive: false }
  };

  const basketObjs = {};

  function isBasketDimmed(label) {
    if (label === 'A') return false;
    if (label === 'B') return hintStage === 'A';
    if (label === 'C') return hintStage !== 'done';
    return false;
  }

  function createBasket(label, cfg, onClickHandler) {
    const halfW = cfg.width / 2;
    const topY = cfg.y + cfg.height;
    const botY = cfg.y;
    const botHalfW = halfW * 0.82;

    const p1 = board.create('point', [cfg.x - halfW, topY], { visible: false, fixed: true });
    const p2 = board.create('point', [cfg.x + halfW, topY], { visible: false, fixed: true });
    const p3 = board.create('point', [cfg.x + botHalfW, botY], { visible: false, fixed: true });
    const p4 = board.create('point', [cfg.x - botHalfW, botY], { visible: false, fixed: true });

    const poly = board.create('polygon', [p1, p2, p3, p4], {
      fillColor: PALETTE.active.amber,
      fillOpacity: 0.18,
      highlight: false,
      hasInnerPoints: true,
      fixed: true,
      borders: { visible: false }
    });

    const titleText = board.create('text', [cfg.x, botY - 0.65, `Basket ${label}`], {
      anchorX: 'middle',
      fontSize: 15,
      fontWeight: 'bold',
      color: PALETTE.active.primary,
      highlight: false,
      fixed: true
    });

    const countText = board.create('text', [cfg.x, botY - 1.25, () => {
      if (label === 'A') return `Count: ${countA}`;
      if (label === 'B') return `Count: ${countB}`;
      return `Total: ${countA + countB}`;
    }], {
      anchorX: 'middle',
      fontSize: 13,
      color: PALETTE.active.subtext,
      highlight: false,
      fixed: true
    });

    if (cfg.interactive && onClickHandler && poly.rendNode) {
      GardenJXG.onTap(poly.rendNode, onClickHandler);
    }

    basketObjs[label] = { poly, titleText, countText };
  }

  function createApplePool(cfg, maxCount) {
    const apples = [];
    const isBasketC = maxCount > MAX_APPLES;

    const cols = isBasketC ? 4 : 3;
    const xSpacing = isBasketC ? 0.74 : 0.70;
    const ySpacing = isBasketC ? 0.76 : 0.82;
    const baseYOffset = isBasketC ? 0.55 : 0.62;

    for (let i = 0; i < maxCount; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);

      const xOffset = (col - (cols - 1) / 2) * xSpacing;
      const yOffset = baseYOffset + row * ySpacing;

      const ax = cfg.x + xOffset;
      const ay = cfg.y + yOffset;

      const body = board.create('point', [ax, ay], {
        size: 8.5,
        fillColor: PALETTE.active.appleFill,
        strokeColor: PALETTE.active.appleStroke,
        strokeWidth: 1.2,
        withLabel: false,
        highlight: false,
        showInfobox: false,
        fixed: true,
        visible: false
      });

      const leaf = board.create('point', [ax + 0.09, ay + 0.22], {
        size: 2.5,
        fillColor: PALETTE.active.leafFill,
        strokeColor: PALETTE.active.leafStroke,
        withLabel: false,
        highlight: false,
        showInfobox: false,
        fixed: true,
        visible: false
      });

      if (body.rendNode) body.rendNode.style.pointerEvents = 'none';
      if (leaf.rendNode) leaf.rendNode.style.pointerEvents = 'none';

      apples.push({ body, leaf });
    }
    return apples;
  }

  function applyBasketStyle(label, apples, count) {
    const dimmed = isBasketDimmed(label);
    const theme = dimmed ? PALETTE.dimmed : PALETTE.active;
    const isC = label === 'C';
    const strokeCol = isC ? theme.blue : theme.amber;
    const fillOp = dimmed ? 0.05 : 0.18;

    const { poly, titleText, countText } = basketObjs[label];

    poly.setAttribute({
      fillColor: strokeCol,
      fillOpacity: fillOp
    });

    if (poly.rendNode) {
      poly.rendNode.style.stroke = strokeCol;
      poly.rendNode.style.strokeWidth = '2.5px';
      poly.rendNode.style.strokeLinejoin = 'round';
      poly.rendNode.style.strokeLinecap = 'round';

      const shouldPulse = (label === 'A' && hintStage === 'A') || (label === 'B' && hintStage === 'B');
      poly.rendNode.classList.toggle('jxg-clickable-basket', shouldPulse);
    }

    titleText.setAttribute({ color: theme.primary });
    countText.setAttribute({ color: theme.subtext });

    apples.forEach((apple, idx) => {
      const show = idx < count;
      apple.body.setAttribute({
        visible: show,
        fillColor: theme.appleFill,
        strokeColor: theme.appleStroke
      });
      apple.leaf.setAttribute({
        visible: show,
        fillColor: theme.leafFill,
        strokeColor: theme.leafStroke
      });
    });
  }

  function incrementA() {
    countA = (countA + 1) % (MAX_APPLES + 1);
    if (hintStage === 'A') hintStage = 'B';
    updateScene();
  }

  function incrementB() {
    countB = (countB + 1) % (MAX_APPLES + 1);
    if (hintStage === 'B') hintStage = 'done';
    updateScene();
  }

  createBasket('A', baskets.A, incrementA);
  createBasket('B', baskets.B, incrementB);
  createBasket('C', baskets.C, null);

  const plusOp = board.create('text', [4.45, 3.6, '+'], {
    anchorX: 'middle',
    fontSize: 26,
    fontWeight: 'bold',
    color: PALETTE.dimmed.subtext,
    highlight: false,
    fixed: true
  });

  const eqOp = board.create('text', [8.9, 3.6, '='], {
    anchorX: 'middle',
    fontSize: 26,
    fontWeight: 'bold',
    color: PALETTE.dimmed.subtext,
    highlight: false,
    fixed: true
  });

  board.create('text', [7.3, 6.95, () => {
    const dimColor = PALETTE.dimmed.primary;
    const bStyle = hintStage === 'A' ? `style="color:${dimColor}"` : '';
    const cStyle = hintStage !== 'done' ? `style="color:${dimColor}"` : '';
    return `${countA}  <span ${bStyle}>+  ${countB}</span>  <span ${cStyle}>=  ${countA + countB}</span>`;
  }], {
    anchorX: 'middle',
    fontSize: 32,
    fontWeight: 'bold',
    color: PALETTE.active.primary,
    highlight: false,
    fixed: true
  });

  const applesA = createApplePool(baskets.A, MAX_APPLES);
  const applesB = createApplePool(baskets.B, MAX_APPLES);
  const applesC = createApplePool(baskets.C, MAX_APPLES * 2);

  function updateScene() {
    const total = countA + countB;

    board.update();

    applyBasketStyle('A', applesA, countA);
    applyBasketStyle('B', applesB, countB);
    applyBasketStyle('C', applesC, total);

    plusOp.setAttribute({
      color: hintStage === 'A' ? PALETTE.dimmed.subtext : PALETTE.active.subtext
    });
    eqOp.setAttribute({
      color: hintStage !== 'done' ? PALETTE.dimmed.subtext : PALETTE.active.subtext
    });
  }

  updateScene();
});
