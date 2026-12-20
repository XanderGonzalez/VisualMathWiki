document.addEventListener("DOMContentLoaded", () => {
  const containerId = "mod10-functions";
  const container = document.getElementById(containerId);
  if (!container || typeof JXG === "undefined" || !window.GardenJXG) return;

  const DARK_THEME = {
    active: {
      primary: "#e8e6e3",
      subtext: "#9e9689",
      border: "#3a3e41",
      bg: "#202324",
      pageBg: "#181a1b",
      amber: "#e5a93c",
      blue: "#3391ff",
      appleFill: "#e05252",
      appleStroke: "#9e2a2b",
      leafFill: "#52b788",
      leafStroke: "#2d6a4f",
      purple: "#a78bfa",
      teal: "#2dd4bf",
      pink: "#f472b6",
      coral: "#fb923c",
    },
    dimmed: {
      primary: "#57534e",
      subtext: "#44403c",
      border: "#2c2f31",
      bg: "#181a1b",
      amber: "#4d3d22",
      blue: "#233852",
      appleFill: "#5c2b2b",
      appleStroke: "#3b1a1a",
      leafFill: "#294d3c",
      leafStroke: "#1b3328",
      purple: "#3d335c",
      teal: "#1b4440",
      pink: "#542a41",
      coral: "#57341a",
    },
  };

  const basePalette = GardenJXG.getPalette();
  const PALETTE = {
    active: { ...DARK_THEME.active, ...(basePalette.active || {}) },
    dimmed: { ...DARK_THEME.dimmed, ...(basePalette.dimmed || {}) },
  };
  const getColors = GardenJXG.createColorGetter(PALETTE);
  const colors = getColors(false);
  const boardBg = PALETTE.active.pageBg || "#181a1b";

  container.style.backgroundColor = boardBg;
  container.style.borderColor = colors.border;

  // 10.66 / 9.825 matches 380 / 350 so the circle stays geometrically round
  const board = GardenJXG.createBoard(
    containerId,
    new Array(-5.33, 5.4, 5.33, -4.425),
    380,
    350,
  );

  const svgRoot = board.renderer && board.renderer.svgRoot;
  if (svgRoot) {
    svgRoot.style.backgroundColor = boardBg;
  }

  GardenJXG.enableNativeScroll(containerId);

  const N = 10;
  const CENTER_Y = -0.82;
  const RADIUS = 2.45;
  const LABEL_RADIUS = 3.12;
  const ANIM_MS = 900;

  const RAINBOW = new Array(
    colors.red,
    colors.coral,
    colors.b,
    "#84cc16",
    colors.c,
    colors.teal,
    colors.a,
    "#818cf8",
    colors.purple,
    colors.pink,
  );

  const identity = new Array(0, 1, 2, 3, 4, 5, 6, 7, 8, 9);
  let statusText = "Choose an operator and integer, then select Apply";
  let statusColor = colors.subtext;
  let appliedKey = null;
  let canApply = true;

  function mod10(value) {
    const r = value % N;
    return r < 0 ? r + N : r;
  }

  function modPow10(base, exp) {
    let result = 1;
    let b = mod10(base);
    let e = exp;
    while (e > 0) {
      if (e % 2 === 1) result = (result * b) % N;
      b = (b * b) % N;
      e = Math.floor(e / 2);
    }
    return result;
  }

  function angleFor(residue) {
    return Math.PI / 2 - (2 * Math.PI * residue) / N;
  }

  function coordsForAngle(theta, radius) {
    return new Array(
      radius * Math.cos(theta),
      CENTER_Y + radius * Math.sin(theta),
    );
  }

  function shortestAngleDelta(fromTheta, toTheta) {
    const twoPi = Math.PI * 2;
    let delta = (toTheta - fromTheta) % twoPi;
    if (delta > Math.PI) delta -= twoPi;
    if (delta < -Math.PI) delta += twoPi;
    return delta;
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function compileMod10Operation(op, rawOperand) {
    const trimmed = String(rawOperand || "").trim();
    if (trimmed === "" || !/^[+-]?\d+$/.test(trimmed)) {
      return {
        ok: false,
        error: "Enter a whole integer operand",
      };
    }

    const k = Number(trimmed);
    if (!Number.isSafeInteger(k)) {
      return {
        ok: false,
        error: "Integer is out of safe range",
      };
    }

    if (op === "^" && k < 0) {
      return {
        ok: false,
        error: "Use a non-negative integer exponent (0 or greater)",
      };
    }

    const outputs = new Array(N);
    for (let i = 0; i < N; i += 1) {
      let result;
      if (op === "+") {
        result = mod10(i + k);
      } else if (op === "*") {
        result = mod10(i * k);
      } else {
        result = modPow10(i, k);
      }
      outputs.splice(i, 1, result);
    }

    const displayOp = op === "*" ? "×" : op;
    const displayOperand = k < 0 ? "(" + k + ")" : String(k);
    const expression =
      op === "^"
        ? "x^" + displayOperand
        : "x " + displayOp + " " + displayOperand;
    const key = op + ":" + String(k);

    return { ok: true, key, expression, outputs };
  }

  const topControls = document.createElement("div");
  topControls.className = "mod10-top-controls";

  const eqPrefix = document.createElement("span");
  eqPrefix.className = "mod10-eq-prefix";
  eqPrefix.textContent = "f(x) = x";
  eqPrefix.style.color = colors.primary;
  eqPrefix.style.fontFamily = GardenJXG.FONT_FAMILY;

  const opSelect = document.createElement("select");
  opSelect.className = "mod10-op-select";
  opSelect.setAttribute("aria-label", "Operator for f(x)");
  opSelect.style.fontFamily = GardenJXG.FONT_FAMILY;
  const opChoices = new Array(
    { value: "+", label: "+" },
    { value: "*", label: "×" },
    { value: "^", label: "^" },
  );
  opChoices.forEach((choice) => {
    const opt = document.createElement("option");
    opt.value = choice.value;
    opt.textContent = choice.label;
    opSelect.appendChild(opt);
  });
  opSelect.value = "+";

  const operandInput = document.createElement("input");
  operandInput.type = "text";
  operandInput.inputMode = "numeric";
  operandInput.className = "mod10-operand-input";
  operandInput.value = "3";
  operandInput.placeholder = "3";
  operandInput.setAttribute("aria-label", "Integer operand for f(x)");
  operandInput.style.fontFamily = GardenJXG.FONT_FAMILY;

  const applyBtn = document.createElement("div");
  applyBtn.className = "mod10-apply-btn";
  applyBtn.setAttribute("role", "button");
  applyBtn.setAttribute("aria-label", "Apply");
  applyBtn.setAttribute("aria-disabled", "false");
  applyBtn.setAttribute("data-disabled", "false");
  applyBtn.style.fontFamily = GardenJXG.FONT_FAMILY;
  applyBtn.textContent = "Apply";

  topControls.appendChild(eqPrefix);
  topControls.appendChild(opSelect);
  topControls.appendChild(operandInput);
  topControls.appendChild(applyBtn);
  container.appendChild(topControls);
  GardenJXG.placeOverlay(board, container, topControls, -1.0, 4.62);

  const statusLabel = GardenJXG.createText(
    board,
    new Array(0, 3.55),
    () => statusText,
    "caption",
    {
      fontSize: 12,
      color: colors.subtext,
    },
  );

  board.create("circle", new Array(new Array(0, CENTER_Y), RADIUS), {
    strokeColor: colors.border,
    strokeWidth: 2,
    fixed: true,
    highlight: false,
  });

  for (let slot = 0; slot < N; slot += 1) {
    const theta = angleFor(slot);
    GardenJXG.createText(
      board,
      coordsForAngle(theta, LABEL_RADIUS),
      String(slot),
      "caption",
      {
        color: colors.subtext,
      },
    );
  }

  const currentAngles = new Array(N);
  const currentRadii = new Array(N);
  const movers = new Array(N);

  for (let i = 0; i < N; i += 1) {
    const theta = angleFor(i);
    currentAngles.splice(i, 1, theta);
    currentRadii.splice(i, 1, RADIUS);

    const pt = board.create("point", coordsForAngle(theta, RADIUS), {
      name: String(i),
      size: 8.5,
      fillColor: RAINBOW.at(i),
      strokeColor: boardBg,
      strokeWidth: 2,
      fixed: true,
      highlight: false,
      showInfobox: false,
      layer: 9,
      label: {
        offset: new Array(0, 0),
        anchorX: "middle",
        anchorY: "middle",
        strokeColor: "#111315",
        fontSize: 11,
        cssStyle: "font-weight: 700; pointer-events: none;",
      },
    });
    movers.splice(i, 1, pt);
  }

  let rafId = null;
  let hoveringApply = false;

  function applyCursor() {
    const cursorVal = canApply ? "pointer" : "not-allowed";
    applyBtn.style.setProperty("cursor", cursorVal, "important");
    if (hoveringApply) {
      container.style.cursor = cursorVal;
      if (svgRoot) svgRoot.style.cursor = cursorVal;
    }
  }

  applyBtn.addEventListener("pointerenter", () => {
    hoveringApply = true;
    applyCursor();
  });
  applyBtn.addEventListener("pointerleave", () => {
    hoveringApply = false;
    container.style.cursor = "default";
    if (svgRoot) svgRoot.style.cursor = "default";
  });

  function setStatus(text, color) {
    statusText = text;
    statusColor = color;
    statusLabel.setAttribute({ color: statusColor });
    board.update();
  }

  function syncApplyState() {
    const compiled = compileMod10Operation(opSelect.value, operandInput.value);
    const alreadyApplied =
      compiled.ok && appliedKey !== null && compiled.key === appliedKey;
    canApply = compiled.ok && !alreadyApplied;

    const disabledStr = canApply ? "false" : "true";
    applyBtn.setAttribute("aria-disabled", disabledStr);
    applyBtn.setAttribute("data-disabled", disabledStr);
    applyBtn.style.setProperty(
      "background-color",
      canApply ? "#3391ff" : "#233852",
      "important",
    );
    applyBtn.style.setProperty(
      "border-color",
      canApply ? "#3391ff" : "#3a3e41",
      "important",
    );
    applyBtn.style.setProperty(
      "color",
      canApply ? "#111315" : "#9e9689",
      "important",
    );
    applyBtn.style.setProperty("opacity", canApply ? "1" : "0.35", "important");
    applyCursor();

    return compiled;
  }

  function animateToResidues(targets, offsetCollisions) {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }

    const startAngles = currentAngles.slice();
    const startRadii = currentRadii.slice();
    const deltas = new Array(N);
    const targetRadii = new Array(N);
    const seenPerSlot = new Array(N).fill(0);

    for (let i = 0; i < N; i += 1) {
      const slot = targets.at(i);
      const rank = seenPerSlot.at(slot);
      seenPerSlot.splice(slot, 1, rank + 1);
      const destTheta = angleFor(slot);
      deltas.splice(i, 1, shortestAngleDelta(startAngles.at(i), destTheta));
      targetRadii.splice(
        i,
        1,
        offsetCollisions && rank > 0 ? RADIUS - rank * 0.48 : RADIUS,
      );
    }
    const startTime = performance.now();
    function step(now) {
      const rawT = Math.min(1, (now - startTime) / ANIM_MS);
      const eased = easeInOutCubic(rawT);
      board.suspendUpdate();
      for (let i = 0; i < N; i += 1) {
        const theta = startAngles.at(i) + deltas.at(i) * eased;
        const r =
          startRadii.at(i) + (targetRadii.at(i) - startRadii.at(i)) * eased;
        currentAngles.splice(i, 1, theta);
        currentRadii.splice(i, 1, r);
        movers.at(i).setPosition(JXG.COORDS_BY_USER, coordsForAngle(theta, r));
      }
      board.unsuspendUpdate();
      if (rawT < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        rafId = null;
      }
    }
    rafId = requestAnimationFrame(step);
  }
  function handleApply() {
    const compiled = syncApplyState();
    if (!compiled.ok) {
      setStatus(compiled.error, colors.red);
      return;
    }
    if (!canApply) {
      return;
    }
    appliedKey = compiled.key;
    syncApplyState();
    setStatus(
      "Applied f(x) = (" + compiled.expression + ") mod 10",
      colors.subtext,
    );
    animateToResidues(compiled.outputs, true);
  }
  GardenJXG.onTap(applyBtn, handleApply);
  function onControlEdited() {
    const compiled = syncApplyState();
    if (!compiled.ok) {
      setStatus(compiled.error, colors.red);
    } else if (!canApply) {
      setStatus(
        "Applied f(x) = (" + compiled.expression + ") mod 10",
        colors.subtext,
      );
    } else {
      setStatus(
        "Ready to apply f(x) = (" + compiled.expression + ") mod 10",
        colors.subtext,
      );
    }
  }
  opSelect.addEventListener("change", onControlEdited);
  operandInput.addEventListener("input", onControlEdited);
  operandInput.addEventListener("keyup", onControlEdited);
  operandInput.addEventListener("change", onControlEdited);
  operandInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && canApply) {
      handleApply();
    }
  });
  GardenJXG.createResetButton(board, PALETTE, new Array(4.9, 4.62), () => {
    appliedKey = null;
    syncApplyState();
    setStatus("Reset to identity positions mod 10", colors.subtext);
    animateToResidues(identity, false);
  });
  syncApplyState();
});
