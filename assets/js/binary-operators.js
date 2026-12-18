document.addEventListener("DOMContentLoaded", () => {
  const containerId = "binary-operators";
  const container = document.getElementById(containerId);

  if (!container || typeof JXG === "undefined" || !window.GardenJXG) return;

  const PALETTE = GardenJXG.getPalette(container);
  const board = GardenJXG.createBoard(
    containerId,
    new Array(0, 9.8, 14.6, 0),
    520,
    350,
  );

  const getColors = GardenJXG.createColorGetter(PALETTE);
  const WARN_COLOR = PALETTE.active.appleFill || "#e05252";

  // State
  let valA = 6;
  let valB = 2;
  let rawA = "6";
  let rawB = "2";
  let op = "+"; // "+" | "-" | "*" | "/"
  const stages = GardenJXG.createStageTracker(
    new Array("A", "B", "OP", "done"),
  );

  const OP_SYMBOLS = {
    "+": "+",
    "-": "−",
    "*": "×",
    "/": "÷",
  };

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
      return {
        valid: true,
        isDivZero: false,
        text: formatNumber(valA + valB, false),
      };
    }
    if (op === "-") {
      return {
        valid: true,
        isDivZero: false,
        text: formatNumber(valA - valB, false),
      };
    }
    if (op === "*") {
      return {
        valid: true,
        isDivZero: false,
        text: formatNumber(valA * valB, false),
      };
    }
    if (op === "/") {
      if (Math.abs(valB) < 1e-12) {
        return { valid: false, isDivZero: true, text: "undefined" };
      }
      return {
        valid: true,
        isDivZero: false,
        text: formatNumber(valA / valB, false),
      };
    }
    return { valid: false, isDivZero: false, text: "?" };
  }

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
      const tA = getColors(stages.isBefore("A"));
      const tB = getColors(stages.isBefore("B"));
      const tOp = getColors(stages.isBefore("OP"));
      const tOut = getColors(!stages.is("done"));

      const sA = formatNumber(valA, false);
      const sB = formatNumber(valB, true);
      const res = computeResult();
      const outCol = res.isDivZero ? WARN_COLOR : tOut.c;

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

  GardenJXG.createResetButton(board, PALETTE, new Array(14.1, 9.15), () => {
    valA = 6;
    valB = 2;
    rawA = "6";
    rawB = "2";
    op = "+";
    stepperA.input.value = rawA;
    stepperB.input.value = rawB;
    opSelect.value = op;
    stages.reset();
    updateScene();
  });

  // 2. Machine Diagram Coordinates
  const X_IN = 2.35;
  const Y_A = 6.0;
  const Y_B = 2.6;
  const X_OP = 7.3;
  const Y_OP = 4.3;
  const X_OUT = 12.25;
  const Y_OUT = 4.3;

  const initColors = getColors(false);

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

  const labelA = GardenJXG.createText(
    board,
    new Array(X_IN, Y_A + 1.15),
    "First Input (a)",
    "title",
    { fontSize: 12, color: initColors.a },
  );

  const labelB = GardenJXG.createText(
    board,
    new Array(X_IN, Y_B + 1.15),
    "Second Input (b)",
    "title",
    { fontSize: 12, color: initColors.b },
  );

  const labelOp = GardenJXG.createText(
    board,
    new Array(X_OP, Y_OP + 1.38),
    "Binary Operator",
    "title",
    { fontSize: 12, color: initColors.primary },
  );

  const labelOut = GardenJXG.createText(
    board,
    new Array(X_OUT, Y_OUT + 1.3),
    () => "Output (a " + OP_SYMBOLS[op] + " b)",
    "title",
    { fontSize: 12, color: initColors.c },
  );

  const outValueText = GardenJXG.createText(
    board,
    new Array(X_OUT, Y_OUT - 0.05),
    () => computeResult().text,
    "equation",
    { fontSize: 22, color: initColors.c },
  );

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

  // 3. Overlaid Interactive HTML Number Steppers & Operator Dropdown
  const stepperA = GardenJXG.createNumberStepper(PALETTE, {
    initialRaw: rawA,
    ariaLabel: "First number a",
    onValueChange(nextRaw) {
      rawA = nextRaw;
      valA = parseInput(rawA);
      stages.advanceFrom("A");
      updateScene();
    },
  });
  GardenJXG.placeOverlay(board, container, stepperA.wrap, X_IN, Y_A);

  const stepperB = GardenJXG.createNumberStepper(PALETTE, {
    initialRaw: rawB,
    ariaLabel: "Second number b",
    onValueChange(nextRaw) {
      rawB = nextRaw;
      valB = parseInput(rawB);
      stages.advanceFrom("A");
      stages.advanceFrom("B");
      updateScene();
    },
  });
  GardenJXG.placeOverlay(board, container, stepperB.wrap, X_IN, Y_B);

  const opSelect = document.createElement("select");
  opSelect.setAttribute("aria-label", "Binary operator");
  new Array(
    { value: "+", label: "+  (Add)" },
    { value: "-", label: "−  (Subtract)" },
    { value: "*", label: "×  (Multiply)" },
    { value: "/", label: "÷  (Divide)" },
  ).forEach((optData) => {
    const opt = document.createElement("option");
    opt.value = optData.value;
    opt.textContent = optData.label;
    opSelect.appendChild(opt);
  });
  opSelect.value = op;
  GardenJXG.placeOverlay(board, container, opSelect, X_OP, Y_OP);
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

  opSelect.addEventListener("change", () => {
    op = opSelect.value;
    stages.advanceFrom("A");
    stages.advanceFrom("B");
    stages.advanceFrom("OP");
    updateScene();
  });

  // 4. Synchronize Progressive Dimming & Theme Colors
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
      const dimA = stages.isBefore("A");
      const dimB = stages.isBefore("B");
      const dimOp = stages.isBefore("OP");
      const dimOut = !stages.is("done");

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
        boxA.rendNode.classList.toggle("jxg-clickable-basket", stages.is("A"));
      }

      // Style Input B
      styleBox(boxB, tB.b, tB.b, dimB);
      labelB.setAttribute({ color: tB.b });
      arrowB.setAttribute({ strokeColor: tB.b });
      if (arrowB.rendNode) arrowB.rendNode.style.stroke = tB.b;
      stepperB.wrap.style.border = "1.5px solid " + tB.b;
      stepperB.input.style.color = tB.primary;
      if (boxB.rendNode) {
        boxB.rendNode.classList.toggle("jxg-clickable-basket", stages.is("B"));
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
          stages.is("OP"),
        );
      }
      // Style Output Node
      const res = computeResult();
      const outColor = res.isDivZero ? WARN_COLOR : tOut.c;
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
