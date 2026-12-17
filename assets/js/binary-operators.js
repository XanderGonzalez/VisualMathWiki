document.addEventListener("DOMContentLoaded", () => {
  const containerId = "binary-operators";
  const container = document.getElementById(containerId);

  if (!container || typeof JXG === "undefined" || !window.GardenJXG) return;

  const PALETTE = GardenJXG.getPalette(container);
  const X_MIN = 0;
  const X_MAX = 14.6;
  const Y_MIN = 0;
  const Y_MAX = 9.8;

  const board = GardenJXG.createBoard(
    containerId,
    new Array(X_MIN, Y_MAX, X_MAX, Y_MIN),
    520,
    350,
  );

  // Ensure container can host positioned HTML inputs/select cleanly
  if (getComputedStyle(container).position === "static") {
    container.style.position = "relative";
  }

  // Hide native browser number spinners so custom pointer buttons render cleanly in Firefox & WebKit
  if (!document.getElementById("jxg-hide-native-spinners")) {
    const styleTag = document.createElement("style");
    styleTag.id = "jxg-hide-native-spinners";
    styleTag.textContent =
      '#binary-operators input[type="number"] { -moz-appearance: textfield; appearance: textfield; }' +
      '#binary-operators input[type="number"]::-webkit-inner-spin-button,' +
      '#binary-operators input[type="number"]::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }';
    document.head.appendChild(styleTag);
  }

  const getColors = (dimmed) => {
    const t = dimmed ? PALETTE.dimmed : PALETTE.active;
    return {
      primary: t.primary || (dimmed ? "#57534e" : "#e8e6e3"),
      subtext: t.subtext || (dimmed ? "#44403c" : "#9e9689"),
      border: t.border || (dimmed ? "#2c2f31" : "#3a3e41"),
      bg: PALETTE.active.bg || "#202324",
      a: t.blue || (dimmed ? "#1e3a5f" : "#3391ff"),
      b: t.amber || (dimmed ? "#4d3d22" : "#e5a93c"),
      c: t.leafFill || (dimmed ? "#244738" : "#52b788"),
      warn: PALETTE.active.appleFill || "#e05252",
    };
  };

  // State
  let valA = 6;
  let valB = 2;
  let rawA = "6";
  let rawB = "2";
  let op = "+"; // "+" | "-" | "*" | "/"
  let hintStage = "A"; // "A" -> "B" -> "OP" -> "done"

  const OP_SYMBOLS = {
    "+": "+",
    "-": "−",
    "*": "×",
    "/": "÷",
  };

  function isDimmed(part) {
    if (part === "A") return false;
    if (part === "B") return hintStage === "A";
    if (part === "OP") return hintStage === "A" || hintStage === "B";
    if (part === "OUT") return hintStage !== "done";
    return false;
  }

  function parseInput(str) {
    const trimmed = str.trim();
    if (
      trimmed === "" ||
      trimmed === "-" ||
      trimmed === "." ||
      trimmed === "-."
    ) {
      return null;
    }
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : null;
  }

  function formatNumber(n, wrapNeg = false) {
    if (n === null || Number.isNaN(n)) return "?";
    if (Math.abs(n) < 1e-10) return "0";
    const rounded = Math.round(n * 10000) / 10000;
    const neg = rounded < 0;
    const absStr = String(Math.abs(rounded));
    const signed = neg ? "−" + absStr : absStr;
    return neg && wrapNeg ? "(" + signed + ")" : signed;
  }

  function computeResult() {
    if (valA === null || valB === null) {
      return { valid: false, isDivZero: false, text: "?" };
    }
    if (op === "+") {
      const r = valA + valB;
      return { valid: true, isDivZero: false, text: formatNumber(r, false) };
    }
    if (op === "-") {
      const r = valA - valB;
      return { valid: true, isDivZero: false, text: formatNumber(r, false) };
    }
    if (op === "*") {
      const r = valA * valB;
      return { valid: true, isDivZero: false, text: formatNumber(r, false) };
    }
    if (op === "/") {
      if (Math.abs(valB) < 1e-12) {
        return { valid: false, isDivZero: true, text: "undefined" };
      }
      const r = valA / valB;
      return { valid: true, isDivZero: false, text: formatNumber(r, false) };
    }
    return { valid: false, isDivZero: false, text: "?" };
  }

  // Helper to position an HTML control over board coordinates (bx, by)
  function placeOverlayElement(el, bx, by) {
    const leftPct = ((bx - X_MIN) / (X_MAX - X_MIN)) * 100;
    const topPct = ((Y_MAX - by) / (Y_MAX - Y_MIN)) * 100;
    Object.assign(el.style, {
      position: "absolute",
      left: leftPct + "%",
      top: topPct + "%",
      transform: "translate(-50%, -50%)",
      zIndex: "20",
      boxSizing: "border-box",
    });
  }

  // Helper to create a box polygon on the board
  function createNodeBox(cx, cy, w, h, strokeCol, fillCol) {
    const hw = w / 2;
    const hh = h / 2;
    return board.create(
      "polygon",
      new Array(
        new Array(cx - hw, cy + hh),
        new Array(cx + hw, cy + hh),
        new Array(cx + hw, cy - hh),
        new Array(cx - hw, cy - hh),
      ),
      {
        fillColor: fillCol,
        fillOpacity: 0.14,
        borders: {
          strokeColor: strokeCol,
          strokeWidth: 2,
          highlight: false,
        },
        vertices: { visible: false },
        highlight: false,
        fixed: true,
      },
    );
  }

  // 1. Top Color-Coded Equation Readout & Reset Button
  GardenJXG.createText(
    board,
    new Array(7.3, 8.75),
    () => {
      const tA = getColors(isDimmed("A"));
      const tB = getColors(isDimmed("B"));
      const tOp = getColors(isDimmed("OP"));
      const tOut = getColors(isDimmed("OUT"));

      const sA = formatNumber(valA, false);
      const sB = formatNumber(valB, true);
      const res = computeResult();
      const outCol = res.isDivZero ? tOut.warn : tOut.c;

      return (
        '<span style="color:' +
        tA.a +
        '">' +
        sA +
        '</span>  <span style="color:' +
        tOp.primary +
        '">' +
        OP_SYMBOLS[op] +
        '</span>  <span style="color:' +
        tB.b +
        '">' +
        sB +
        '</span>  <span style="color:' +
        tOut.primary +
        '">=</span>  <span style="color:' +
        outCol +
        '">' +
        res.text +
        "</span>"
      );
    },
    "equation",
    { fontSize: 26, color: PALETTE.active.primary },
  );

  const resetBtn = GardenJXG.createText(
    board,
    new Array(14.1, 9.15),
    "↺ Reset",
    "control",
    {
      anchorX: "right",
      color: PALETTE.active.subtext,
    },
  );

  // 2. Machine Diagram Coordinates (boxOp widened to 4.2 for horizontal padding around dropdown)
  const X_IN = 2.35;
  const Y_A = 6.0;
  const Y_B = 2.6;
  const X_OP = 7.3;
  const Y_OP = 4.3;
  const X_OUT = 12.25;
  const Y_OUT = 4.3;

  const initColors = getColors(false);

  // Node Boxes
  const boxA = createNodeBox(X_IN, Y_A, 3.0, 1.65, initColors.a, initColors.a);
  const boxB = createNodeBox(X_IN, Y_B, 3.0, 1.65, initColors.b, initColors.b);
  const boxOp = createNodeBox(
    X_OP,
    Y_OP,
    4.2,
    2.1,
    initColors.primary,
    initColors.border,
  );
  const boxOut = createNodeBox(
    X_OUT,
    Y_OUT,
    3.0,
    1.95,
    initColors.c,
    initColors.c,
  );

  // Node Headers
  const labelA = GardenJXG.createText(
    board,
    new Array(X_IN, Y_A + 1.15),
    "First Input (a)",
    "title",
    {
      fontSize: 12,
      color: initColors.a,
    },
  );

  const labelB = GardenJXG.createText(
    board,
    new Array(X_IN, Y_B + 1.15),
    "Second Input (b)",
    "title",
    {
      fontSize: 12,
      color: initColors.b,
    },
  );

  const labelOp = GardenJXG.createText(
    board,
    new Array(X_OP, Y_OP + 1.38),
    "Binary Operator",
    "title",
    {
      fontSize: 12,
      color: initColors.primary,
    },
  );

  const labelOut = GardenJXG.createText(
    board,
    new Array(X_OUT, Y_OUT + 1.3),
    () => "Output (a " + OP_SYMBOLS[op] + " b)",
    "title",
    {
      fontSize: 12,
      color: initColors.c,
    },
  );

  // Output Value Text inside Output Box
  const outValueText = GardenJXG.createText(
    board,
    new Array(X_OUT, Y_OUT - 0.05),
    () => computeResult().text,
    "equation",
    {
      fontSize: 22,
      color: initColors.c,
    },
  );

  // Connecting Flow Arrows: (a -> Operator), (b -> Operator), (Operator -> Output)
  const arrowA = board.create(
    "arrow",
    new Array(
      new Array(X_IN + 1.56, Y_A - 0.15),
      new Array(X_OP - 2.16, Y_OP + 0.35),
    ),
    {
      strokeColor: initColors.a,
      strokeWidth: 2.6,
      highlight: false,
      fixed: true,
    },
  );

  const arrowB = board.create(
    "arrow",
    new Array(
      new Array(X_IN + 1.56, Y_B + 0.15),
      new Array(X_OP - 2.16, Y_OP - 0.35),
    ),
    {
      strokeColor: initColors.b,
      strokeWidth: 2.6,
      highlight: false,
      fixed: true,
    },
  );

  const arrowOut = board.create(
    "arrow",
    new Array(new Array(X_OP + 2.16, Y_OP), new Array(X_OUT - 1.56, Y_OUT)),
    {
      strokeColor: initColors.c,
      strokeWidth: 2.8,
      highlight: false,
      fixed: true,
    },
  );

  // 3. Overlaid Interactive HTML Number Steppers (Firefox-safe pointer cursors) & Operator Dropdown
  function createNumberStepper(initialRaw, ariaLabel, onValueChange) {
    const wrap = document.createElement("div");
    Object.assign(wrap.style, {
      display: "flex",
      alignItems: "stretch",
      width: "92px",
      height: "36px",
      borderRadius: "6px",
      overflow: "hidden",
      backgroundColor: PALETTE.active.bg || "#202324",
      transition: "border-color 0.15s ease",
    });

    const input = document.createElement("input");
    input.type = "number";
    input.step = "any";
    input.value = initialRaw;
    input.setAttribute("aria-label", ariaLabel);
    Object.assign(input.style, {
      width: "68px",
      height: "100%",
      border: "none",
      outline: "none",
      backgroundColor: "transparent",
      fontFamily: GardenJXG.FONT_FAMILY || "inherit",
      fontVariantNumeric: "tabular-nums",
      fontWeight: "700",
      fontSize: "16px",
      textAlign: "center",
      padding: "0 2px",
      MozAppearance: "textfield",
    });
    const btnCol = document.createElement("div");
    Object.assign(btnCol.style, {
      display: "flex",
      flexDirection: "column",
      width: "24px",
      borderLeft: "1px solid " + (PALETTE.active.border || "#3a3e41"),
    });
    function makeStepBtn(symbol, delta, label) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = symbol;
      btn.setAttribute("aria-label", label);
      Object.assign(btn.style, {
        flex: "1",
        border: "none",
        padding: "0",
        margin: "0",
        backgroundColor: "transparent",
        color: PALETTE.active.subtext || "#9e9689",
        fontSize: "9px",
        lineHeight: "1",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        userSelect: "none",
      });
      btn.addEventListener("pointerenter", () => {
        btn.style.backgroundColor = "rgba(255, 255, 255, 0.08)";
        btn.style.color = PALETTE.active.primary || "#e8e6e3";
      });
      btn.addEventListener("pointerleave", () => {
        btn.style.backgroundColor = "transparent";
        btn.style.color = PALETTE.active.subtext || "#9e9689";
      });
      btn.addEventListener("click", () => {
        const curr = parseInput(input.value);
        const base = curr === null ? 0 : curr;
        const next = Math.round((base + delta) * 10000) / 10000;
        input.value = String(next);
        onValueChange(input.value);
      });
      return btn;
    }
    const upBtn = makeStepBtn("▲", 1, "Increase " + ariaLabel);
    const downBtn = makeStepBtn("▼", -1, "Decrease " + ariaLabel);
    downBtn.style.borderTop =
      "1px solid " + (PALETTE.active.border || "#3a3e41");
    btnCol.appendChild(upBtn);
    btnCol.appendChild(downBtn);
    wrap.appendChild(input);
    wrap.appendChild(btnCol);
    input.addEventListener("input", () => {
      onValueChange(input.value);
    });
    return { wrap, input };
  }
  const stepperA = createNumberStepper(rawA, "First number a", (nextRaw) => {
    rawA = nextRaw;
    valA = parseInput(rawA);
    if (hintStage === "A") {
      hintStage = "B";
    }
    updateScene();
  });
  placeOverlayElement(stepperA.wrap, X_IN, Y_A);
  const stepperB = createNumberStepper(rawB, "Second number b", (nextRaw) => {
    rawB = nextRaw;
    valB = parseInput(rawB);
    if (hintStage === "B" || hintStage === "A") {
      hintStage = "OP";
    }
    updateScene();
  });
  placeOverlayElement(stepperB.wrap, X_IN, Y_B);
  const opSelect = document.createElement("select");
  opSelect.setAttribute("aria-label", "Binary operator");
  const optionsList = new Array(
    { value: "+", label: "+  (Add)" },
    { value: "-", label: "−  (Subtract)" },
    { value: "*", label: "×  (Multiply)" },
    { value: "/", label: "÷  (Divide)" },
  );
  optionsList.forEach((optData) => {
    const opt = document.createElement("option");
    opt.value = optData.value;
    opt.textContent = optData.label;
    opSelect.appendChild(opt);
  });
  opSelect.value = op;
  placeOverlayElement(opSelect, X_OP, Y_OP);
  Object.assign(opSelect.style, {
    fontFamily: GardenJXG.FONT_FAMILY || "inherit",
    fontVariantNumeric: "tabular-nums",
    fontWeight: "700",
    borderRadius: "6px",
    textAlign: "center",
    outline: "none",
    transition: "border-color 0.15s ease, color 0.15s ease",
    width: "122px",
    height: "38px",
    fontSize: "14px",
    cursor: "pointer",
    backgroundColor: PALETTE.active.bg || "#202324",
    padding: "0 6px",
  });
  container.appendChild(stepperA.wrap);
  container.appendChild(stepperB.wrap);
  container.appendChild(opSelect);
  // 4. Event Listeners
  opSelect.addEventListener("change", () => {
    op = opSelect.value;
    hintStage = "done";
    updateScene();
  });
  if (resetBtn.rendNode) {
    resetBtn.rendNode.style.cursor = "pointer";
    GardenJXG.onTap(resetBtn.rendNode, () => {
      valA = 6;
      valB = 2;
      rawA = "6";
      rawB = "2";
      op = "+";
      stepperA.input.value = rawA;
      stepperB.input.value = rawB;
      opSelect.value = op;
      hintStage = "A";
      updateScene();
    });
  }
  // 5. Synchronize Progressive Dimming & Theme Colors
  function styleBox(box, strokeCol, fillCol, dimmed) {
    box.setAttribute({
      fillColor: fillCol,
      fillOpacity: dimmed ? 0.06 : 0.16,
      strokeColor: strokeCol,
    });
    if (box.rendNode) {
      box.rendNode.style.stroke = strokeCol;
      box.rendNode.style.fill = fillCol;
    }
  }
  function updateScene() {
    try {
      board.suspendUpdate();
      const dimA = isDimmed("A");
      const dimB = isDimmed("B");
      const dimOp = isDimmed("OP");
      const dimOut = isDimmed("OUT");
      const tA = getColors(dimA);
      const tB = getColors(dimB);
      const tOp = getColors(dimOp);
      const tOut = getColors(dimOut);
      // Style Input A
      styleBox(boxA, tA.a, tA.a, dimA);
      labelA.setAttribute({ color: tA.a });
      arrowA.setAttribute({ strokeColor: tA.a });
      if (arrowA.rendNode) arrowA.rendNode.style.stroke = tA.a;
      stepperA.wrap.style.border = "1.5px solid " + tA.a;
      stepperA.input.style.color = tA.primary;
      if (boxA.rendNode) {
        boxA.rendNode.classList.toggle(
          "jxg-clickable-basket",
          hintStage === "A",
        );
      }
      // Style Input B
      styleBox(boxB, tB.b, tB.b, dimB);
      labelB.setAttribute({ color: tB.b });
      arrowB.setAttribute({ strokeColor: tB.b });
      if (arrowB.rendNode) arrowB.rendNode.style.stroke = tB.b;
      stepperB.wrap.style.border = "1.5px solid " + tB.b;
      stepperB.input.style.color = tB.primary;
      if (boxB.rendNode) {
        boxB.rendNode.classList.toggle(
          "jxg-clickable-basket",
          hintStage === "B",
        );
      }
      // Style Operator Gate
      const opStroke = dimOp ? tOp.border : tOp.primary;
      styleBox(boxOp, opStroke, tOp.border, dimOp);
      labelOp.setAttribute({ color: tOp.primary });
      opSelect.style.border = "1.5px solid " + opStroke;
      opSelect.style.color = tOp.primary;
      if (boxOp.rendNode) {
        boxOp.rendNode.classList.toggle(
          "jxg-clickable-basket",
          hintStage === "OP",
        );
      }
      // Style Output Node
      const res = computeResult();
      const outColor = res.isDivZero ? tOut.warn : tOut.c;
      styleBox(boxOut, outColor, outColor, dimOut);
      labelOut.setAttribute({ color: outColor });
      outValueText.setAttribute({
        color: outColor,
        fontSize: res.isDivZero ? 17 : 22,
      });
      arrowOut.setAttribute({ strokeColor: outColor });
      if (arrowOut.rendNode) arrowOut.rendNode.style.stroke = outColor;
    } finally {
      board.unsuspendUpdate();
      board.fullUpdate();
    }
  }
  updateScene();
});
