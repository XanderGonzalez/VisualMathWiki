document.addEventListener("DOMContentLoaded", () => {
  const container = document.getElementById("decimal-power-10");
  if (!container) return;

  const inputId = "decimal-power-10-input";
  const PALETTE = GardenJXG.getPalette();
  const label = document.createElement("label");
  label.className = "decimal-to-fraction-label";
  label.htmlFor = inputId;
  label.textContent = "Integer n";

  const stepper = GardenJXG.createNumberStepper(PALETTE, {
    initialRaw: "3",
    ariaLabel: "Integer n",
    minValue: -100,
    maxValue: 100,
    stepValue: 1,
    increaseSymbol: "+",
    decreaseSymbol: "−",
    buttonFontSize: 14,
    onValueChange: update,
  });
  const { input } = stepper;
  input.id = inputId;
  input.inputMode = "numeric";
  input.className = "decimal-to-fraction-input";
  input.style.color = PALETTE.active.primary || "#e8e6e3";
  stepper.wrap.classList.add("decimal-power-10-stepper", "is-guided");
  stepper.wrap.style.border = "1px solid var(--decimal-accent)";

  const controls = document.createElement("div");
  controls.className = "decimal-to-fraction-controls";
  controls.append(label, stepper.wrap);

  const feedback = document.createElement("div");
  feedback.id = "decimal-power-10-feedback";
  feedback.className = "decimal-to-fraction-feedback";
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");
  feedback.hidden = true;
  input.setAttribute("aria-describedby", feedback.id);

  const equation = document.createElement("div");
  equation.className = "decimal-to-fraction-equation";
  equation.setAttribute("role", "img");
  equation.setAttribute("aria-live", "polite");

  const power = document.createElement("span");
  power.className = "decimal-power-10-power";
  const base = document.createElement("span");
  base.className = "decimal-to-fraction-base";
  base.textContent = "10";
  const exponent = document.createElement("sup");
  exponent.className = "decimal-power-10-exponent";
  power.append(base, exponent);

  const equals = document.createElement("span");
  equals.className = "decimal-to-fraction-equals";
  equals.textContent = "=";

  const expansion = document.createElement("span");
  expansion.className = "decimal-power-10-expansion";
  equation.append(power, equals, expansion);
  container.replaceChildren(controls, feedback, equation);

  function showError(message) {
    input.setAttribute("aria-invalid", "true");
    stepper.wrap.setAttribute("aria-invalid", "true");
    feedback.hidden = false;
    feedback.textContent = message;
    equation.hidden = true;
  }

  function update() {
    const raw = input.value.trim();
    if (!/^[+-]?\d+$/.test(raw)) {
      setButtonStates(null);
      showError("Enter an integer n from −100 to 100.");
      return;
    }

    const n = Number(raw);
    if (!Number.isSafeInteger(n) || n < -100 || n > 100) {
      setButtonStates(null);
      showError("Enter an integer n from −100 to 100.");
      return;
    }

    setButtonStates(n);
    const value =
      n >= 0
        ? "1" + "0".repeat(n)
        : "0." + "0".repeat(-n - 1) + "1";
    const shownExponent = String(n).replace("-", "−");

    input.removeAttribute("aria-invalid");
    stepper.wrap.removeAttribute("aria-invalid");
    feedback.hidden = true;
    feedback.textContent = "";
    equation.hidden = false;
    exponent.textContent = shownExponent;
    expansion.textContent = value;
    equation.setAttribute(
      "aria-label",
      "10 to the power " + n + " equals " + value,
    );
  }

  function setButtonStates(n) {
    stepper.increaseButton.disabled = n === 100;
    stepper.decreaseButton.disabled = n === -100;
    stepper.increaseButton.style.opacity = n === 100 ? "0.45" : "1";
    stepper.decreaseButton.style.opacity = n === -100 ? "0.45" : "1";
    stepper.increaseButton.style.cursor =
      n === 100 ? "not-allowed" : "pointer";
    stepper.decreaseButton.style.cursor =
      n === -100 ? "not-allowed" : "pointer";
  }

  input.addEventListener("focus", () => {
    stepper.wrap.classList.remove("is-guided");
  });
  input.addEventListener("input", () => {
    stepper.wrap.classList.remove("is-guided");
  });
  stepper.increaseButton.addEventListener("click", () => {
    stepper.wrap.classList.remove("is-guided");
  });
  stepper.decreaseButton.addEventListener("click", () => {
    stepper.wrap.classList.remove("is-guided");
  });
  update();
});