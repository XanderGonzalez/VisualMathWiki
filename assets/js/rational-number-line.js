document.addEventListener("DOMContentLoaded", () => {
  const containerId = "rational-number-line";
  const container = document.getElementById(containerId);
  if (!container || typeof JXG === "undefined" || !window.GardenJXG) return;

  const PALETTE = GardenJXG.getPalette(container);
  const board = GardenJXG.createShortBoard(
    containerId,
    new Array(0, 4.6, 14.6, 0),
  );
  GardenJXG.enableTouch(board, container);
  GardenJXG.attachScrollbar(container, PALETTE);

  const MIN_VALUE = -2;
  const MAX_VALUE = 2;
  const MIN_DENOMINATOR = 1;
  const MAX_DENOMINATOR = 12;
  const ORIGIN_X = 7.3;
  const UNITS_PER_VALUE = 3;
  const LINE_Y = 1.45;
  const CONTROL_X = 4.8;
  const READOUT_X = 9.8;
  const TOP_ROW_Y = 3.5;
  const toBoardX = (value) => ORIGIN_X + value * UNITS_PER_VALUE;
  const getColors = GardenJXG.createColorGetter(PALETTE);
  const activeColors = getColors(false);
  let numerator = 2;
  let denominator = 4;
  let guidanceStage = "denominator";
  let tickObjects = [];
  let tickEntries = [];
  let dragPoint;

  function getValueColor() {
    return numerator > 0
      ? activeColors.c
      : numerator < 0
        ? activeColors.red
        : activeColors.a;
  }

  function formatInteger(value) {
    return value < 0 ? "−" + Math.abs(value) : String(value);
  }

  function formatFraction(value, divisor) {
    return formatInteger(value) + "/" + divisor;
  }

  function formatTick(value) {
    return value % denominator === 0
      ? formatInteger(value / denominator)
      : formatFraction(value, denominator);
  }

  const denominatorField = document.createElement("div");
  denominatorField.className = "rational-number-line-controls";
  Object.assign(denominatorField.style, {
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    gap: "4px",
    padding: "4px",
    borderRadius: "6px",
    backgroundColor: PALETTE.active.bg || "#202324",
  });

  const denominatorRow = document.createElement("div");
  Object.assign(denominatorRow.style, {
    display: "flex",
    alignItems: "center",
    gap: "8px",
  });

  const denominatorInputId = containerId + "-denominator";
  const denominatorLabel = document.createElement("label");
  denominatorLabel.htmlFor = denominatorInputId;
  denominatorLabel.textContent = "b =";
  denominatorLabel.style.color = activeColors.primary;
  denominatorLabel.style.fontWeight = "700";
  denominatorLabel.style.flex = "0 0 auto";
  denominatorLabel.style.whiteSpace = "nowrap";

  const feedback = document.createElement("div");
  feedback.id = containerId + "-denominator-feedback";
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");
  feedback.hidden = true;
  Object.assign(feedback.style, {
    color: activeColors.red,
    fontSize: "11px",
    maxWidth: "140px",
  });

  const denominatorStepper = GardenJXG.createNumberStepper(PALETTE, {
    initialRaw: String(denominator),
    ariaLabel: "b, from 1 to 12",
    minValue: MIN_DENOMINATOR,
    maxValue: MAX_DENOMINATOR,
    stepValue: 1,
    increaseSymbol: "+",
    decreaseSymbol: "−",
    buttonFontSize: 14,
    onValueChange: updateDenominator,
  });
  denominatorStepper.input.id = denominatorInputId;
  denominatorStepper.input.min = String(MIN_DENOMINATOR);
  denominatorStepper.input.max = String(MAX_DENOMINATOR);
  denominatorStepper.input.step = "1";
  denominatorStepper.input.inputMode = "numeric";
  denominatorStepper.input.setAttribute(
    "aria-describedby",
    feedback.id,
  );
  denominatorStepper.wrap.style.border =
    "1px solid " + activeColors.border;
  denominatorStepper.input.style.color = activeColors.primary;

  denominatorRow.append(denominatorLabel, denominatorStepper.wrap);
  denominatorField.append(denominatorRow, feedback);
  container.append(denominatorField);
  GardenJXG.placeOverlay(
    board,
    container,
    denominatorField,
    CONTROL_X,
    TOP_ROW_Y,
  );

  GardenJXG.createText(
    board,
    new Array(READOUT_X, TOP_ROW_Y),
    () =>
      `<span style="color:${getValueColor()}">x = ${formatFraction(numerator, denominator)}</span>`,
    "equation",
    { fontSize: 24, color: activeColors.primary },
  );

  const line = board.create(
    "segment",
    new Array(
      new Array(toBoardX(MIN_VALUE), LINE_Y),
      new Array(toBoardX(MAX_VALUE), LINE_Y),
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

  function renderTicks() {
    tickObjects.forEach((object) => board.removeObject(object));
    tickObjects = [];
    tickEntries = [];

    const midpointSteps = new Set();
    for (let half = MIN_VALUE * 2 + 1; half < MAX_VALUE * 2; half += 2) {
      const scaled = (half / 2) * denominator;
      midpointSteps.add(Math.sign(scaled) * Math.round(Math.abs(scaled)));
    }

    for (
      let step = MIN_VALUE * denominator;
      step <= MAX_VALUE * denominator;
      step += 1
    ) {
      const value = step / denominator;
      const isInteger = step % denominator === 0;
      const showLabel =
        isInteger || denominator <= 4 || midpointSteps.has(step);
      const x = toBoardX(value);
      const tick = board.create(
        "segment",
        new Array(
          new Array(x, LINE_Y + 0.18),
          new Array(x, LINE_Y - 0.18),
        ),
        {
          strokeColor: activeColors.subtext,
          strokeWidth: 1.3,
          highlight: false,
          fixed: true,
          point1: { fixed: true, visible: false },
          point2: { fixed: true, visible: false },
        },
      );
      tickObjects.push(tick);
      let label = null;
      if (showLabel) {
        label = GardenJXG.createText(
          board,
          new Array(x, LINE_Y - 0.62),
          formatTick(step),
          "caption",
          { fontSize: 9, color: activeColors.subtext },
        );
        tickObjects.push(label);
      }
      tickEntries.push({ step, tick, label });
    }
  }

  const span = board.create(
    "segment",
    new Array(
      new Array(ORIGIN_X, LINE_Y),
      new Array(() => toBoardX(numerator / denominator), LINE_Y),
    ),
    {
      strokeColor: getValueColor(),
      strokeWidth: 3.4,
      visible: numerator !== 0,
      highlight: false,
      fixed: true,
      layer: 5,
    },
  );

  dragPoint = GardenJXG.createDragHandle(board, container, PALETTE, {
    type: "glider",
    coords: new Array(toBoardX(numerator / denominator), LINE_Y, line),
    size: 8,
    haloSize: 24,
    color: getValueColor(),
    onDrag() {
      const step = Math.round(
        ((this.X() - ORIGIN_X) / UNITS_PER_VALUE) * denominator,
      );
      const nextNumerator = Math.max(
        MIN_VALUE * denominator,
        Math.min(MAX_VALUE * denominator, step),
      );
      if (nextNumerator === numerator) return;
      numerator = nextNumerator;
      dragPoint.setPos(
        new Array(toBoardX(numerator / denominator), LINE_Y),
      );
      updateScene();
      if (guidanceStage !== "done") {
        guidanceStage = "done";
        updateGuidance();
      }
    },
  });

  renderTicks();
  updateDenominatorButtons(denominator);
  updateScene();
  updateGuidance();

  denominatorStepper.input.addEventListener("focus", advanceGuidance);
  denominatorStepper.increaseButton.addEventListener("click", advanceGuidance);
  denominatorStepper.decreaseButton.addEventListener("click", advanceGuidance);

  function advanceGuidance() {
    if (guidanceStage !== "denominator") return;
    guidanceStage = "point";
    updateGuidance();
  }

  function updateGuidance() {
    denominatorStepper.wrap.classList.toggle(
      "is-guided",
      guidanceStage === "denominator",
    );
    dragPoint.setPulse(guidanceStage === "point");
    GardenJXG.syncCSSAnimations(
      guidanceStage === "point" ? "jxg-basket-pulse" : "decimal-input-guidance",
    );
  }

  function updateScene() {
    const accent = getValueColor();
    span.setAttribute({
      strokeColor: accent,
      visible: numerator !== 0,
    });
    if (span.rendNode) span.rendNode.style.stroke = accent;
    dragPoint.setStyle({
      fillColor: accent,
      strokeColor: activeColors.primary,
    });

    tickEntries.forEach(({ step, tick, label }) => {
      const isCurrent = step === numerator;
      const isZero = step === 0;
      const color = isCurrent
        ? accent
        : isZero
          ? activeColors.primary
          : activeColors.subtext;
      tick.setAttribute({
        strokeColor: color,
        strokeWidth: isCurrent || isZero ? 2.1 : 1.3,
      });
      if (tick.rendNode) tick.rendNode.style.stroke = color;
      if (label) label.setAttribute({ color });
    });
  }

  function updateDenominator(raw) {
    const trimmed = String(raw).trim();
    const nextDenominator = Number(trimmed);
    if (
      !/^\d+$/.test(trimmed) ||
      !Number.isSafeInteger(nextDenominator) ||
      nextDenominator < MIN_DENOMINATOR ||
      nextDenominator > MAX_DENOMINATOR
    ) {
      denominatorStepper.input.setAttribute("aria-invalid", "true");
      feedback.hidden = false;
      feedback.textContent =
        "Enter a whole number from " +
        MIN_DENOMINATOR +
        " to " +
        MAX_DENOMINATOR +
        ".";
      return;
    }

    denominatorStepper.input.removeAttribute("aria-invalid");
    feedback.hidden = true;
    feedback.textContent = "";
    updateDenominatorButtons(nextDenominator);
    advanceGuidance();
    if (nextDenominator === denominator) return;

    const value = numerator / denominator;
    denominator = nextDenominator;
    numerator = Math.max(
      MIN_VALUE * denominator,
      Math.min(MAX_VALUE * denominator, Math.round(value * denominator)),
    );

    GardenJXG.updateBoard(board, () => {
      renderTicks();
      dragPoint.setPos(new Array(toBoardX(numerator / denominator), LINE_Y));
      updateScene();
    });
  }

  function updateDenominatorButtons(value) {
    const atMinimum = value <= MIN_DENOMINATOR;
    const atMaximum = value >= MAX_DENOMINATOR;
    denominatorStepper.decreaseButton.disabled = atMinimum;
    denominatorStepper.increaseButton.disabled = atMaximum;
    denominatorStepper.decreaseButton.style.opacity = atMinimum ? "0.45" : "1";
    denominatorStepper.increaseButton.style.opacity = atMaximum ? "0.45" : "1";
    denominatorStepper.decreaseButton.style.cursor = atMinimum
      ? "not-allowed"
      : "pointer";
    denominatorStepper.increaseButton.style.cursor = atMaximum
      ? "not-allowed"
      : "pointer";
  }
});
