document.addEventListener("DOMContentLoaded", () => {
  const containerId = "modulo-blocks";
  const container = document.getElementById(containerId);
  if (!container || !window.GardenJXG) return;

  const PALETTE = GardenJXG.getPalette(container);
  const MAX_A = 100;
  const MAX_B = 20;
  let a = 17;
  let b = 5;

  container.style.setProperty(
    "--modulo-block-fill",
    PALETTE.dimmed.blue || "#233852",
  );
  container.style.setProperty(
    "--modulo-block-border",
    PALETTE.active.blue || "#3391ff",
  );
  container.style.setProperty(
    "--modulo-remainder-fill",
    PALETTE.active.amber || "#e5a93c",
  );
  container.style.setProperty(
    "--modulo-remainder-border",
    PALETTE.active.coral || "#fb923c",
  );
  container.style.setProperty(
    "--modulo-background",
    PALETTE.active.bg || "#202324",
  );
  container.style.setProperty(
    "--modulo-border",
    PALETTE.active.border || "#3a3e41",
  );
  container.style.setProperty(
    "--modulo-text",
    PALETTE.active.primary || "#e8e6e3",
  );
  container.style.setProperty(
    "--modulo-subtext",
    PALETTE.active.subtext || "#9e9689",
  );

  const controlRow = document.createElement("div");
  controlRow.className = "modulo-controls";

  const aStepper = GardenJXG.createNumberStepper(PALETTE, {
    initialRaw: String(a),
    ariaLabel: "a, number of blocks from 0 to 100",
    minValue: 0,
    maxValue: MAX_A,
    onValueChange(raw) {
      updateValue("a", raw);
    },
  });
  aStepper.input.id = "modulo-value-a";
  aStepper.input.min = "0";
  aStepper.input.max = String(MAX_A);
  aStepper.input.step = "1";
  aStepper.input.inputMode = "numeric";
  aStepper.wrap.style.border =
    "1px solid " + (PALETTE.active.border || "#3a3e41");

  const bStepper = GardenJXG.createNumberStepper(PALETTE, {
    initialRaw: String(b),
    ariaLabel: "b, group size from 1 to 20",
    minValue: 1,
    maxValue: MAX_B,
    onValueChange(raw) {
      updateValue("b", raw);
    },
  });
  bStepper.input.id = "modulo-value-b";
  bStepper.input.min = "1";
  bStepper.input.max = String(MAX_B);
  bStepper.input.step = "1";
  bStepper.input.inputMode = "numeric";
  bStepper.wrap.style.border =
    "1px solid " + (PALETTE.active.border || "#3a3e41");

  function addField(labelText, stepper) {
    const field = document.createElement("label");
    field.className = "modulo-field";
    field.htmlFor = stepper.input.id;

    const label = document.createElement("span");
    label.className = "modulo-field-label";
    label.textContent = labelText + " =";

    field.appendChild(label);
    field.appendChild(stepper.wrap);
    controlRow.appendChild(field);
  }

  addField("a", aStepper);
  addField("b", bStepper);

  const guidedSteppers = [
    ["a", aStepper],
    ["b", bStepper],
  ];
  const completedGuidedControls = new Set();

  function updateGuidancePulse() {
    let nextControl = null;
    for (const [name] of guidedSteppers) {
      if (!completedGuidedControls.has(name)) {
        nextControl = name;
        break;
      }
    }

    guidedSteppers.forEach(([name, stepper]) => {
      stepper.wrap.classList.toggle(
        "modulo-guidance-pulse",
        name === nextControl,
      );
    });
  }

  function markGuidedControlPressed(name) {
    completedGuidedControls.add(name);
    updateGuidancePulse();
  }

  guidedSteppers.forEach(([name, stepper]) => {
    stepper.wrap.addEventListener("focusin", () => {
      markGuidedControlPressed(name);
    });
  });

  const feedback = document.createElement("div");
  feedback.className = "modulo-feedback";
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");
  feedback.hidden = true;

  const solution = document.createElement("div");
  solution.className = "modulo-solution";

  const result = document.createElement("div");
  result.className = "modulo-result";
  result.setAttribute("aria-live", "polite");

  const resultRemainder = document.createElement("span");
  resultRemainder.className = "modulo-remainder-value";
  solution.appendChild(result);

  const decomposition = document.createElement("div");
  decomposition.className = "modulo-decomposition";
  const decompositionRemainder = document.createElement("span");
  decompositionRemainder.className = "modulo-remainder-inline";

  const legend = document.createElement("div");
  legend.className = "modulo-legend";
  legend.appendChild(createLegendItem("modulo-group-swatch", "Groups of b"));
  legend.appendChild(createLegendItem("modulo-remainder-swatch", "Remainder"));

  function createLegendItem(swatchClass, labelText) {
    const item = document.createElement("span");
    item.className = "modulo-legend-item";
    const swatch = document.createElement("span");
    swatch.className = swatchClass;
    swatch.setAttribute("aria-hidden", "true");
    item.appendChild(swatch);
    item.appendChild(document.createTextNode(labelText));
    return item;
  }

  const gridScroll = document.createElement("div");
  gridScroll.className = "modulo-grid-scroll";

  const grid = document.createElement("div");
  grid.className = "modulo-block-grid";
  grid.setAttribute("role", "img");
  gridScroll.appendChild(grid);

  const emptyMessage = document.createElement("div");
  emptyMessage.className = "modulo-empty";
  emptyMessage.textContent = "There are no blocks to arrange.";

  container.replaceChildren(
    controlRow,
    feedback,
    solution,
    decomposition,
    legend,
    gridScroll,
    emptyMessage,
  );

  function updateValue(name, raw) {
    markGuidedControlPressed(name);
    updateStepperButtons(name, raw);
    const input = name === "a" ? aStepper.input : bStepper.input;
    const min = name === "a" ? 0 : 1;
    const max = name === "a" ? MAX_A : MAX_B;
    const trimmed = String(raw).trim();
    const value = Number(trimmed);

    if (
      !/^\d+$/.test(trimmed) ||
      !Number.isSafeInteger(value) ||
      value < min ||
      value > max
    ) {
      input.setAttribute("aria-invalid", "true");
      feedback.hidden = false;
      feedback.textContent =
        "Enter a whole number from " + min + " to " + max + " for " + name + ".";
      return;
    }

    input.removeAttribute("aria-invalid");
    feedback.hidden = true;
    feedback.textContent = "";
    if (name === "a") {
      a = value;
    } else {
      b = value;
    }
    updateVisualization();
  }

  function updateStepperButtons(name, raw) {
    const stepper = name === "a" ? aStepper : bStepper;
    const min = name === "a" ? 0 : 1;
    const max = name === "a" ? MAX_A : MAX_B;
    const trimmed = String(raw).trim();
    const value = Number(trimmed);
    const hasNumericValue = trimmed !== "" && Number.isFinite(value);
    const disableDecrease = hasNumericValue && value <= min;
    const disableIncrease = hasNumericValue && value >= max;

    stepper.decreaseButton.disabled = disableDecrease;
    stepper.increaseButton.disabled = disableIncrease;
    stepper.decreaseButton.style.opacity = disableDecrease ? "0.45" : "1";
    stepper.increaseButton.style.opacity = disableIncrease ? "0.45" : "1";
    stepper.decreaseButton.style.cursor = disableDecrease
      ? "not-allowed"
      : "pointer";
    stepper.increaseButton.style.cursor = disableIncrease
      ? "not-allowed"
      : "pointer";
  }

  function updateVisualization() {
    const quotient = Math.floor(a / b);
    const remainder = a % b;
    const columns = Math.max(1, Math.min(a || 1, b));
    const gap = 4;
    const cellSize = Math.max(
      12,
      Math.min(28, Math.floor((480 - gap * (columns - 1)) / columns)),
    );

    result.replaceChildren(
      document.createTextNode(a + " mod " + b + " = "),
      resultRemainder,
    );
    resultRemainder.textContent = String(remainder);
    result.setAttribute(
      "aria-label",
      a + " modulo " + b + " equals " + remainder,
    );

    decomposition.replaceChildren(
      document.createTextNode(a + " = " + quotient + " × " + b + " + "),
      decompositionRemainder,
    );
    decompositionRemainder.textContent = String(remainder);

    grid.replaceChildren();
    grid.style.gridTemplateColumns =
      "repeat(" + columns + ", " + cellSize + "px)";
    grid.style.gridAutoRows = cellSize + "px";
    grid.style.gap = gap + "px";
    grid.setAttribute(
      "aria-label",
      a +
        " blocks arranged in rows of " +
        b +
        "; remainder " +
        remainder +
        (remainder === 1 ? " block." : " blocks."),
    );

    for (let i = 0; i < a; i += 1) {
      const block = document.createElement("span");
      const isRemainder = remainder > 0 && i >= a - remainder;
      block.className = isRemainder
        ? "modulo-block is-remainder"
        : "modulo-block";
      block.setAttribute("aria-hidden", "true");
      grid.appendChild(block);
    }

    gridScroll.hidden = a === 0;
    emptyMessage.hidden = a !== 0;
  }

  updateGuidancePulse();
  updateStepperButtons("a", a);
  updateStepperButtons("b", b);
  updateVisualization();
});