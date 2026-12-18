document.addEventListener("DOMContentLoaded", () => {
  const containerId = "scales-addition";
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
  const getColors = GardenJXG.createColorGetter(PALETTE);

  let valA = 3;
  let valB = -2;
  const clamp = (v) => Math.max(-4, Math.min(4, v));

  const stages = GardenJXG.createStageTracker(
    new Array("A_pos", "A_neg", "B_pos", "B_neg", "done"),
  );

  function isScaleDimmed(scaleKey) {
    if (scaleKey === "A") return false;
    if (scaleKey === "B") return stages.isBefore("B_pos");
    if (scaleKey === "C") return !stages.is("done");
    return false;
  }

  GardenJXG.createText(
    board,
    new Array(7.3, 8.85),
    () => {
      const dimCol = PALETTE.dimmed.primary || "#57534e";
      const bStr = valB < 0 ? "(" + valB + ")" : String(valB);
      const bStyle = isScaleDimmed("B") ? 'style="color:' + dimCol + '"' : "";
      const cStyle = isScaleDimmed("C") ? 'style="color:' + dimCol + '"' : "";

      return (
        valA +
        "  <span " +
        bStyle +
        ">+  " +
        bStr +
        "</span>  <span " +
        cStyle +
        ">=  " +
        (valA + valB) +
        "</span>"
      );
    },
    "equation",
    { color: PALETTE.active.primary },
  );

  GardenJXG.createResetButton(board, PALETTE, new Array(14.0, 9.0), () => {
    valA = 0;
    valB = 0;
    stages.reset();
    updateScene();
  });

  function createBalanceScale(
    cx,
    cy,
    labelFn,
    getLeftLoad,
    getRightLoad,
    radPerUnit,
  ) {
    const halfArm = 1.95;
    const panHalfW = 0.78;
    const hangerLen = 0.62;
    const init = getColors(false);

    const titleText = GardenJXG.createText(
      board,
      new Array(cx, cy + 1.48),
      labelFn,
      "title",
      { color: init.primary },
    );

    const base = board.create(
      "polygon",
      new Array(
        new Array(cx - 0.7, cy - 1.32),
        new Array(cx + 0.7, cy - 1.32),
        new Array(cx + 0.45, cy - 1.14),
        new Array(cx - 0.45, cy - 1.14),
      ),
      {
        fillColor: init.subtext,
        fillOpacity: 0.75,
        borders: { visible: false },
        vertices: { visible: false },
        highlight: false,
        fixed: true,
      },
    );

    const pillar = board.create(
      "segment",
      new Array(new Array(cx, cy - 1.14), new Array(cx, cy)),
      {
        strokeColor: init.subtext,
        strokeWidth: 3,
        highlight: false,
        fixed: true,
      },
    );

    const getTheta = () => {
      const net = getLeftLoad() - getRightLoad();
      return Math.max(-0.42, Math.min(0.42, net * radPerUnit));
    };

    const leftTip = board.create(
      "point",
      new Array(
        () => cx - halfArm * Math.cos(getTheta()),
        () => cy - halfArm * Math.sin(getTheta()),
      ),
      { visible: false },
    );

    const rightTip = board.create(
      "point",
      new Array(
        () => cx + halfArm * Math.cos(getTheta()),
        () => cy + halfArm * Math.sin(getTheta()),
      ),
      { visible: false },
    );

    const beam = board.create("segment", new Array(leftTip, rightTip), {
      strokeColor: init.primary,
      strokeWidth: 2.5,
      highlight: false,
      fixed: true,
    });

    const pivot = board.create("point", new Array(cx, cy), {
      size: 2.5,
      fillColor: init.primary,
      strokeColor: init.bg,
      withLabel: false,
      highlight: false,
      fixed: true,
      showInfobox: false,
    });

    const leftPan = board.create(
      "point",
      new Array(
        () => leftTip.X(),
        () => leftTip.Y() - hangerLen,
      ),
      { visible: false },
    );

    const rightPan = board.create(
      "point",
      new Array(
        () => rightTip.X(),
        () => rightTip.Y() - hangerLen,
      ),
      { visible: false },
    );

    const leftHanger = board.create("segment", new Array(leftTip, leftPan), {
      strokeColor: init.subtext,
      strokeWidth: 1.2,
      highlight: false,
      fixed: true,
    });

    const rightHanger = board.create("segment", new Array(rightTip, rightPan), {
      strokeColor: init.subtext,
      strokeWidth: 1.2,
      highlight: false,
      fixed: true,
    });

    const leftTray = board.create(
      "segment",
      new Array(
        new Array(
          () => leftPan.X() - panHalfW,
          () => leftPan.Y(),
        ),
        new Array(
          () => leftPan.X() + panHalfW,
          () => leftPan.Y(),
        ),
      ),
      {
        strokeColor: init.primary,
        strokeWidth: 2.2,
        highlight: false,
        fixed: true,
      },
    );

    const rightTray = board.create(
      "segment",
      new Array(
        new Array(
          () => rightPan.X() - panHalfW,
          () => rightPan.Y(),
        ),
        new Array(
          () => rightPan.X() + panHalfW,
          () => rightPan.Y(),
        ),
      ),
      {
        strokeColor: init.primary,
        strokeWidth: 2.2,
        highlight: false,
        fixed: true,
      },
    );

    return {
      leftPan,
      rightPan,
      parts: {
        titleText,
        base,
        pillar,
        beam,
        pivot,
        leftHanger,
        rightHanger,
        leftTray,
        rightTray,
      },
    };
  }

  function createWeightPool(
    panPoint,
    maxCount,
    xOffset,
    ownerKey,
    stageName,
    getCount,
  ) {
    const halfW = 0.16;
    const stepY = 0.24;
    const blocks = new Array();
    const initTheme = getColors(stages.isBefore(stageName));
    const initFill = ownerKey === "A" ? initTheme.a : initTheme.b;

    for (let i = 0; i < maxCount; i++) {
      const poly = board.create(
        "polygon",
        new Array(
          new Array(
            () => panPoint.X() + xOffset - halfW,
            () => panPoint.Y() + i * stepY + 0.03,
          ),
          new Array(
            () => panPoint.X() + xOffset + halfW,
            () => panPoint.Y() + i * stepY + 0.03,
          ),
          new Array(
            () => panPoint.X() + xOffset + halfW,
            () => panPoint.Y() + i * stepY + 0.22,
          ),
          new Array(
            () => panPoint.X() + xOffset - halfW,
            () => panPoint.Y() + i * stepY + 0.22,
          ),
        ),
        {
          fillColor: initFill,
          fillOpacity: 0.92,
          borders: {
            strokeColor: initTheme.primary,
            strokeWidth: 0.75,
            highlight: false,
          },
          vertices: { visible: false },
          visible: false,
          highlight: false,
          layer: 5,
          fixed: true,
        },
      );

      if (poly.rendNode) poly.rendNode.style.pointerEvents = "none";
      blocks.push({ poly, ownerKey, stageName, getCount, index: i });
    }

    return blocks;
  }

  function createPanHitZone(
    stageName,
    panPoint,
    signLabel,
    ownerKey,
    canClick,
    onClick,
  ) {
    const halfW = 0.85;

    const badge = GardenJXG.createText(
      board,
      new Array(
        () => panPoint.X(),
        () => panPoint.Y() + 1.18,
      ),
      signLabel,
      "badge",
      {
        color: PALETTE.active.primary,
        layer: 8,
      },
    );
    if (badge.rendNode) badge.rendNode.style.pointerEvents = "none";

    const zone = board.create(
      "polygon",
      new Array(
        new Array(
          () => panPoint.X() - halfW,
          () => panPoint.Y() - 0.12,
        ),
        new Array(
          () => panPoint.X() + halfW,
          () => panPoint.Y() - 0.12,
        ),
        new Array(
          () => panPoint.X() + halfW,
          () => panPoint.Y() + 1.36,
        ),
        new Array(
          () => panPoint.X() - halfW,
          () => panPoint.Y() + 1.36,
        ),
      ),
      {
        fillColor:
          ownerKey === "A" ? PALETTE.active.blue : PALETTE.active.amber,
        fillOpacity: 0.08,
        highlight: false,
        hasInnerPoints: true,
        borders: { visible: false },
        vertices: { visible: false },
        layer: 9,
        fixed: true,
      },
    );

    if (zone.rendNode) {
      GardenJXG.onTap(zone.rendNode, () => {
        onClick();
        stages.advanceFrom(stageName);
        updateScene();
      });
      zone.rendNode.addEventListener("mouseenter", () => {
        zone.rendNode.style.cursor = canClick() ? "pointer" : "not-allowed";
      });
    }
    return { zone, badge, stageName, ownerKey, canClick };
  }

  const scaleA = createBalanceScale(
    3.6,
    6.1,
    () => "a = " + valA,
    () => Math.max(0, valA),
    () => Math.max(0, -valA),
    0.085,
  );
  const scaleB = createBalanceScale(
    11.0,
    6.1,
    () => "b = " + valB,
    () => Math.max(0, valB),
    () => Math.max(0, -valB),
    0.085,
  );
  const scaleC = createBalanceScale(
    7.3,
    2.45,
    () => "a + b = " + (valA + valB),
    () => Math.max(0, valA) + Math.max(0, valB),
    () => Math.max(0, -valA) + Math.max(0, -valB),
    0.044,
  );

  const allWeights = new Array().concat(
    createWeightPool(scaleA.leftPan, 4, 0, "A", "A_pos", () =>
      Math.max(0, valA),
    ),
    createWeightPool(scaleA.rightPan, 4, 0, "A", "A_neg", () =>
      Math.max(0, -valA),
    ),
    createWeightPool(scaleB.leftPan, 4, 0, "B", "B_pos", () =>
      Math.max(0, valB),
    ),
    createWeightPool(scaleB.rightPan, 4, 0, "B", "B_neg", () =>
      Math.max(0, -valB),
    ),
    createWeightPool(scaleC.leftPan, 4, -0.24, "A", "done", () =>
      Math.max(0, valA),
    ),
    createWeightPool(scaleC.leftPan, 4, 0.24, "B", "done", () =>
      Math.max(0, valB),
    ),
    createWeightPool(scaleC.rightPan, 4, -0.24, "A", "done", () =>
      Math.max(0, -valA),
    ),
    createWeightPool(scaleC.rightPan, 4, 0.24, "B", "done", () =>
      Math.max(0, -valB),
    ),
  );
  const hitZones = new Array(
    createPanHitZone(
      "A_pos",
      scaleA.leftPan,
      "+1",
      "A",
      () => valA < 4,
      () => {
        valA = clamp(valA + 1);
      },
    ),
    createPanHitZone(
      "A_neg",
      scaleA.rightPan,
      "−1",
      "A",
      () => valA > -4,
      () => {
        valA = clamp(valA - 1);
      },
    ),
    createPanHitZone(
      "B_pos",
      scaleB.leftPan,
      "+1",
      "B",
      () => valB < 4,
      () => {
        valB = clamp(valB + 1);
      },
    ),
    createPanHitZone(
      "B_neg",
      scaleB.rightPan,
      "−1",
      "B",
      () => valB > -4,
      () => {
        valB = clamp(valB - 1);
      },
    ),
  );
  function applyScaleStyle(scaleKey, scaleObj) {
    const dimmed = isScaleDimmed(scaleKey);
    const theme = getColors(dimmed);
    const accent =
      scaleKey === "A" ? theme.a : scaleKey === "B" ? theme.b : theme.c;
    const { parts } = scaleObj;
    const negSideDimmed =
      scaleKey === "A"
        ? stages.isBefore("A_neg")
        : scaleKey === "B"
          ? stages.isBefore("B_neg")
          : dimmed;
    const rightSideTheme = getColors(negSideDimmed);
    parts.titleText.setAttribute({ color: accent });
    parts.base.setAttribute({
      fillColor: theme.subtext,
      fillOpacity: dimmed ? 0.45 : 0.75,
    });
    parts.pillar.setAttribute({ strokeColor: theme.subtext });
    parts.beam.setAttribute({ strokeColor: theme.primary });
    parts.pivot.setAttribute({
      fillColor: theme.primary,
      strokeColor: theme.bg,
    });
    parts.leftHanger.setAttribute({ strokeColor: theme.subtext });
    parts.leftTray.setAttribute({ strokeColor: theme.primary });
    parts.rightHanger.setAttribute({ strokeColor: rightSideTheme.subtext });
    parts.rightTray.setAttribute({ strokeColor: rightSideTheme.primary });
  }
  function updateScene() {
    try {
      board.suspendUpdate();
      applyScaleStyle("A", scaleA);
      applyScaleStyle("B", scaleB);
      applyScaleStyle("C", scaleC);
      hitZones.forEach(({ zone, badge, stageName, ownerKey, canClick }) => {
        const dimmed = stages.isBefore(stageName);
        const theme = getColors(dimmed);
        const accent = ownerKey === "A" ? theme.a : theme.b;
        badge.setAttribute({ color: accent });
        zone.setAttribute({
          fillColor: accent,
          fillOpacity: dimmed ? 0.05 : 0.14,
        });
        if (zone.rendNode) {
          zone.rendNode.style.stroke = accent;
          zone.rendNode.style.strokeWidth = "1.75px";
          zone.rendNode.style.strokeLinejoin = "round";
          zone.rendNode.style.cursor = canClick() ? "pointer" : "not-allowed";
          zone.rendNode.classList.toggle(
            "jxg-clickable-basket",
            stages.is(stageName),
          );
        }
      });
      allWeights.forEach(({ poly, ownerKey, stageName, getCount, index }) => {
        const dimmed = stages.isBefore(stageName);
        const theme = getColors(dimmed);
        const fill = ownerKey === "A" ? theme.a : theme.b;
        const show = index < getCount();
        if (poly.rendNode) {
          poly.rendNode.style.fill = fill;
          poly.rendNode.style.stroke = theme.primary;
          poly.rendNode.style.strokeWidth = "0.75px";
        }
        poly.setAttribute({
          visible: show,
          fillColor: fill,
          borders: { strokeColor: theme.primary, strokeWidth: 0.75 },
        });
      });
    } finally {
      board.unsuspendUpdate();
      board.fullUpdate();
    }
  }
  updateScene();
});
