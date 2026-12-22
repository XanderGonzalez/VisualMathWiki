document.addEventListener("DOMContentLoaded", () => {
  const container = document.getElementById("decimal-to-fraction");
  if (!container) return;

  const inputId = "decimal-to-fraction-input";
  const inputLabel = document.createElement("label");
  inputLabel.className = "decimal-to-fraction-label";
  inputLabel.htmlFor = inputId;
  inputLabel.textContent = "Decimal number";

  const input = document.createElement("input");
  input.id = inputId;
  input.className = "decimal-to-fraction-input is-guided";
  input.type = "text";
  input.inputMode = "decimal";
  input.autocomplete = "off";
  input.spellcheck = false;
  input.value = "0.375";

  const controls = document.createElement("div");
  controls.className = "decimal-to-fraction-controls";
  controls.append(inputLabel, input);

  const feedback = document.createElement("div");
  feedback.id = "decimal-to-fraction-feedback";
  feedback.className = "decimal-to-fraction-feedback";
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");
  feedback.hidden = true;
  input.setAttribute("aria-describedby", feedback.id);

  const equation = document.createElement("div");
  equation.className = "decimal-to-fraction-equation";
  equation.setAttribute("role", "img");
  equation.setAttribute("aria-live", "polite");

  const decimal = document.createElement("span");
  decimal.className = "decimal-to-fraction-decimal";
  const equals = document.createElement("span");
  equals.className = "decimal-to-fraction-equals";
  equals.textContent = "=";

  const fraction = document.createElement("span");
  fraction.className = "decimal-to-fraction-fraction";
  const numerator = document.createElement("span");
  numerator.className = "decimal-to-fraction-numerator";
  const denominator = document.createElement("span");
  denominator.className = "decimal-to-fraction-denominator";
  const denominatorBase = document.createElement("span");
  denominatorBase.className = "decimal-to-fraction-base";
  denominatorBase.textContent = "10";
  const exponent = document.createElement("sup");
  denominator.append(denominatorBase, exponent);
  fraction.append(numerator, denominator);
  equation.append(decimal, equals, fraction);
  container.replaceChildren(controls, feedback, equation);

  function showError(message) {
    input.setAttribute("aria-invalid", "true");
    feedback.hidden = false;
    feedback.textContent = message;
    equation.hidden = true;
  }

  function update() {
    const raw = input.value.trim();
    const match = /^([+-]?)(\d*)(?:\.(\d*))?$/.exec(raw);
    if (!match || (!match[2] && match[3] === undefined)) {
      showError(
        raw
          ? "Enter a decimal using digits and one optional decimal point."
          : "Enter a decimal number.",
      );
      return;
    }

    const fractionalDigits = match[3] || "";
    const digits = ((match[2] || "0") + fractionalDigits).replace(
      /^0+(?=\d)/,
      "",
    );
    const signedNumerator =
      match[1] === "-" && digits !== "0" ? "−" + digits : digits;

    input.removeAttribute("aria-invalid");
    feedback.hidden = true;
    feedback.textContent = "";
    equation.hidden = false;
    decimal.textContent = raw;
    numerator.textContent = signedNumerator;
    exponent.textContent = String(fractionalDigits.length);
    equation.setAttribute(
      "aria-label",
      raw +
        " equals " +
        signedNumerator +
        " over 10 to the power " +
        fractionalDigits.length,
    );
  }

  input.addEventListener("focus", () => {
    input.classList.remove("is-guided");
  });
  input.addEventListener("input", () => {
    input.classList.remove("is-guided");
    update();
  });
  update();
});