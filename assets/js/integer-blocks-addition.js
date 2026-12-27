document.addEventListener("DOMContentLoaded", () => {
  const containerId = "integer-blocks-addition";
  const container = document.getElementById(containerId);

  if (!container || typeof JXG === "undefined" || !window.GardenJXG) return;

  const PALETTE = GardenJXG.getPalette(container);
  const board = GardenJXG.createBoard(
    containerId,
    new Array(0, 12.3, 16, 0),
    520,
    400,
  );
  GardenJXG.enableNativeScroll(containerId);

  const getColors = GardenJXG.createColorGetter(PALETTE);
  const activeColors = getColors(false);
  const dimmedColors = getColors(true);
  const MIN_VALUE = -5;
  const MAX_VALUE = 5;
  const BLOCK_CENTER_X = 8.4;
  let valueA = 3;
  let valueB = -2;
  let errorA = "";
  let errorB = "";

  function formatInteger(value) {
    return value < 0 ? "−" + Math.abs(value) : String(value);
  }

  function formatEquation() {
    const secondOperand =
      valueB < 0 ? "(" + formatInteger(valueB) + ")" : formatInteger(valueB);
    return (
      formatInteger(valueA) +
      " + " +
      secondOperand +
      " = " +
      formatInteger(valueA + valueB)
    );
  }

  GardenJXG.createText(
    board,
    new Array(BLOCK_CENTER_X, 10.85),
    formatEquation,
    "equation",
    { fontSize: 30, color: activeColors.primary },
  );

  GardenJXG.createText(
    board,
    new Array(4.4, 9.75),
    "Integer A",
    "caption",
    { fontSize: 13, color: activeColors.subtext },
  );
  GardenJXG.createText(
    board,
    new Array(12.4, 9.75),
    "Integer B",
    "caption",
    { fontSize: 13, color: activeColors.subtext },
  );

  function createBlocks(count, y, width, spacing) {
    const blocks = new Array();
    const startX = BLOCK_CENTER_X - ((count - 1) * spacing) / 2;
    const height = 0.88;

    for (let index = 0; index < count; index++) {
      const x = startX + index * spacing;
      let centerX = x;
      const halfWidth = width / 2;
      const halfHeight = height / 2;
      const shape = board.create(
        "polygon",
        new Array(
          new Array(() => centerX - halfWidth, () => y + halfHeight),
          new Array(() => centerX + halfWidth, () => y + halfHeight),
          new Array(() => centerX + halfWidth, () => y - halfHeight),
          new Array(() => centerX - halfWidth, () => y - halfHeight),
        ),
        {
          fillColor: activeColors.bg,
          fillOpacity: 0,
          visible: false,
          hasInnerPoints: true,
          highlight: false,
          fixed: true,
          layer: 5,
          vertices: { visible: false, fixed: true },
          borders: {
            strokeColor: activeColors.bg,
            strokeWidth: 1.5,
            visible: false,
            highlight: false,
            fixed: true,
          },
        },
      );

      let labelText = "";
      const label = GardenJXG.createText(
        board,
        new Array(() => centerX, () => y - 0.02),
        () => labelText,
        "caption",
        {
          fontSize: width < 0.9 ? 11 : 12,
          color: activeColors.bg,
          visible: false,
          layer: 7,
        },
      );

      const slashA = board.create(
        "segment",
        new Array(
          new Array(
            () => centerX - halfWidth * 0.68,
            () => y - halfHeight * 0.68,
          ),
          new Array(
            () => centerX + halfWidth * 0.68,
            () => y + halfHeight * 0.68,
          ),
        ),
        {
          strokeColor: dimmedColors.subtext,
          strokeWidth: 1.6,
          highlight: false,
          fixed: true,
          layer: 8,
          visible: false,
        },
      );
      const slashB = board.create(
        "segment",
        new Array(
          new Array(
            () => centerX - halfWidth * 0.68,
            () => y + halfHeight * 0.68,
          ),
          new Array(
            () => centerX + halfWidth * 0.68,
            () => y - halfHeight * 0.68,
          ),
        ),
        {
          strokeColor: dimmedColors.subtext,
          strokeWidth: 1.6,
          highlight: false,
          fixed: true,
          layer: 8,
          visible: false,
        },
      );

      if (shape.rendNode) shape.rendNode.style.pointerEvents = "none";
      if (label.rendNode) label.rendNode.style.pointerEvents = "none";
      if (slashA.rendNode) slashA.rendNode.style.pointerEvents = "none";
      if (slashB.rendNode) slashB.rendNode.style.pointerEvents = "none";

      blocks.push({
        shape,
        label,
        slashA,
        slashB,
        spacing,
        setCenterX(nextX) {
          centerX = nextX;
        },
        updateLabel(text) {
          labelText = text;
        },
      });
    }

    return blocks;
  }

  const blocksA = createBlocks(5, 7.2, 1, 1.2);
  const blocksB = createBlocks(5, 5.2, 1, 1.2);
  const resultBlocks = createBlocks(10, 1.65, 0.82, 0.94);

  GardenJXG.createText(
    board,
    new Array(1.6, 7.2),
    "A",
    "title",
    { anchorX: "left", color: activeColors.primary },
  );
  GardenJXG.createText(
    board,
    new Array(1.6, 5.2),
    "B",
    "title",
    { anchorX: "left", color: activeColors.primary },
  );
  GardenJXG.createText(
    board,
    new Array(1.6, 1.65),
    "Sum",
    "title",
    { anchorX: "left", color: activeColors.primary },
  );
  GardenJXG.createText(
    board,
    new Array(BLOCK_CENTER_X, 6.2),
    "+",
    "operator",
    { fontSize: 20, color: activeColors.subtext },
  );
  GardenJXG.createText(
    board,
    new Array(BLOCK_CENTER_X, 2.7),
    "=",
    "operator",
    { fontSize: 20, color: activeColors.subtext },
  );

  const status = document.createElement("div");
  status.id = containerId + "-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  Object.assign(status.style, {
    color: activeColors.subtext,
    fontFamily: GardenJXG.FONT_FAMILY,
    fontSize: "13px",
    lineHeight: "1.2",
    pointerEvents: "none",
    textAlign: "center",
    whiteSpace: "nowrap",
  });
  container.appendChild(status);
  GardenJXG.placeOverlay(board, container, status, BLOCK_CENTER_X, 3.65);

  function createStepper(valueName, initialValue, x) {
    const stepper = GardenJXG.createNumberStepper(PALETTE, {
      initialRaw: String(initialValue),
      ariaLabel:
        (valueName === "A" ? "Integer A" : "Integer B") +
        ", from " +
        MIN_VALUE +
        " to " +
        MAX_VALUE,
      minValue: MIN_VALUE,
      maxValue: MAX_VALUE,
      increaseSymbol: "+",
      decreaseSymbol: "−",
      buttonFontSize: 12,
      onValueChange(raw) {
        updateValue(valueName, raw);
      },
    });
    stepper.input.id = containerId + "-value-" + valueName.toLowerCase();
    stepper.input.min = String(MIN_VALUE);
    stepper.input.max = String(MAX_VALUE);
    stepper.input.step = "1";
    stepper.input.setAttribute("aria-describedby", status.id);
    stepper.wrap.style.border =
      "1px solid " + (PALETTE.active.border || "#3a3e41");
    stepper.input.style.color = activeColors.primary;
    GardenJXG.placeOverlay(board, container, stepper.wrap, x, 8.85);
    container.appendChild(stepper.wrap);
    return stepper;
  }

  const stepperA = createStepper("A", valueA, 4.4);
  const stepperB = createStepper("B", valueB, 12.4);
  const guidedSteppers = new Array(
    new Array("A", stepperA),
    new Array("B", stepperB),
  );
  const completedGuidedControls = new Set();

  function updateGuidancePulse() {
    let nextControl = null;
    for (let index = 0; index < guidedSteppers.length; index++) {
      const entry = guidedSteppers.at(index);
      if (!completedGuidedControls.has(entry.at(0))) {
        nextControl = entry.at(0);
        break;
      }
    }

    guidedSteppers.forEach((entry) => {
      entry
        .at(1)
        .wrap.classList.toggle(
          "integer-blocks-guidance-pulse",
          entry.at(0) === nextControl,
        );
    });
  }

  function markGuidedControlCompleted(valueName) {
    completedGuidedControls.add(valueName);
    updateGuidancePulse();
  }

  GardenJXG.createResetButton(
    board,
    PALETTE,
    new Array(15.4, 10.95),
    () => {
      valueA = 3;
      valueB = -2;
      errorA = "";
      errorB = "";
      stepperA.input.value = String(valueA);
      stepperB.input.value = String(valueB);
      stepperA.input.removeAttribute("aria-invalid");
      stepperB.input.removeAttribute("aria-invalid");
      updateStepperButtons(stepperA, valueA);
      updateStepperButtons(stepperB, valueB);
      completedGuidedControls.clear();
      updateGuidancePulse();
      updateScene();
    },
  );

  function updateStepperButtons(stepper, value) {
    const atMinimum = value <= MIN_VALUE;
    const atMaximum = value >= MAX_VALUE;
    stepper.decreaseButton.disabled = atMinimum;
    stepper.decreaseButton.setAttribute("aria-disabled", String(atMinimum));
    stepper.decreaseButton.style.setProperty(
      "opacity",
      atMinimum ? "0.45" : "1",
      "important",
    );
    stepper.decreaseButton.style.setProperty(
      "cursor",
      atMinimum ? "not-allowed" : "pointer",
      "important",
    );
    stepper.increaseButton.disabled = atMaximum;
    stepper.increaseButton.setAttribute("aria-disabled", String(atMaximum));
    stepper.increaseButton.style.setProperty(
      "opacity",
      atMaximum ? "0.45" : "1",
      "important",
    );
    stepper.increaseButton.style.setProperty(
      "cursor",
      atMaximum ? "not-allowed" : "pointer",
      "important",
    );
  }

  function updateValue(valueName, raw) {
    const isA = valueName === "A";
    const stepper = isA ? stepperA : stepperB;
    const trimmed = raw.trim();
    const parsed = Number(trimmed);
    const isValid =
      /^-?\d+$/.test(trimmed) &&
      Number.isSafeInteger(parsed) &&
      parsed >= MIN_VALUE &&
      parsed <= MAX_VALUE;

    if (!isValid) {
      if (isA) {
        errorA =
          "Enter an integer from " + MIN_VALUE + " to " + MAX_VALUE + " for A.";
        stepper.input.setAttribute("aria-invalid", "true");
      } else {
        errorB =
          "Enter an integer from " + MIN_VALUE + " to " + MAX_VALUE + " for B.";
        stepper.input.setAttribute("aria-invalid", "true");
      }
      updateScene();
      return;
    }

    stepper.input.removeAttribute("aria-invalid");
    if (isA) {
      valueA = parsed;
      errorA = "";
    } else {
      valueB = parsed;
      errorB = "";
    }
    markGuidedControlCompleted(valueName);
    updateStepperButtons(stepper, parsed);
    updateScene();
  }

  function setBlockState(block, sign, visible, canceled) {
    const color = sign < 0 ? activeColors.red : activeColors.c;
    const isDimmed = canceled;
    const fillOpacity = isDimmed ? 0.08 : 0.2;
    const strokeColor = isDimmed ? dimmedColors.border : color;
    const labelColor = isDimmed ? dimmedColors.primary : activeColors.primary;

    block.shape.setAttribute({
      visible: false,
      fillColor: color,
      fillOpacity,
    });
    if (block.shape.rendNode) {
      block.shape.rendNode.style.fill = color;
      block.shape.rendNode.style.fillOpacity = String(fillOpacity);
    }
    GardenJXG.setPolygonStroke(block.shape, strokeColor, 1.5, false);

    block.label.setAttribute({
      visible: false,
      color: labelColor,
    });
    block.updateLabel(sign < 0 ? "−1" : "+1");

    const showSlash = visible && canceled;
    block.slashA.setAttribute({
      visible: false,
      strokeColor: dimmedColors.subtext,
    });
    block.slashB.setAttribute({
      visible: false,
      strokeColor: dimmedColors.subtext,
    });

    if (visible) {
      block.shape.setAttribute({ visible: true });
      GardenJXG.setPolygonStroke(block.shape, strokeColor, 1.5, true);
      block.label.setAttribute({ visible: true });
    }
    if (showSlash) {
      block.slashA.setAttribute({ visible: true });
      block.slashB.setAttribute({ visible: true });
    }
  }

  function updateBlocks(blocks, value, canceledCount = 0) {
    const count = Math.abs(value);
    const sign = Math.sign(value);
    const startX = BLOCK_CENTER_X - ((count - 1) * blocks.at(0).spacing) / 2;

    for (let index = 0; index < blocks.length; index++) {
      const block = blocks.at(index);
      const visible = index < count;
      if (visible) {
        block.setCenterX(startX + index * block.spacing);
      }
      setBlockState(block, sign, visible, index < canceledCount);
    }
  }

  function getExplanation(canceledPairs, sum) {
    const remaining = Math.abs(sum);
    if (canceledPairs === 0) {
      if (sum === 0) return "No unit blocks; the sum is 0.";
      const signLabel = sum > 0 ? "positive" : "negative";
      return (
        "No opposite-sign pairs cancel; " +
        remaining +
        " " +
        signLabel +
        " block" +
        (remaining === 1 ? " remains." : "s remain.")
      );
    }

    if (sum === 0) {
      return (
        "All " +
        canceledPairs +
        " opposite-sign pair" +
        (canceledPairs === 1 ? "" : "s") +
        " cancel; the sum is 0."
      );
    }

    const signLabel = sum > 0 ? "positive" : "negative";
    return (
      canceledPairs +
      " opposite-sign pair" +
      (canceledPairs === 1 ? "" : "s") +
      " cancel; " +
      remaining +
      " " +
      signLabel +
      " block" +
      (remaining === 1 ? " remains." : "s remain.")
    );
  }

  function updateScene() {
    GardenJXG.updateBoard(board, () => {
      const sum = valueA + valueB;
      const canceledPairs =
        valueA * valueB < 0
          ? Math.min(Math.abs(valueA), Math.abs(valueB))
          : 0;

      updateBlocks(blocksA, valueA, canceledPairs);
      updateBlocks(blocksB, valueB, canceledPairs);
      updateBlocks(resultBlocks, sum);

      status.textContent =
        errorA || errorB || getExplanation(canceledPairs, sum);
      status.style.color =
        errorA || errorB ? activeColors.coral : activeColors.subtext;
    });
  }

  updateStepperButtons(stepperA, valueA);
  updateStepperButtons(stepperB, valueB);
  updateGuidancePulse();
  updateScene();
});