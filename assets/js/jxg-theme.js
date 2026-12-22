window.GardenJXG = (() => {
  const pulseTargets = new Map();
  let pulseRafId = null;
  const PULSE_PERIOD = 1800;

  function getEaseInOutPulse(timeMs, offsetMs = 0) {
    const cyclePos = ((timeMs + offsetMs) % PULSE_PERIOD) / PULSE_PERIOD;
    const halfPhase = cyclePos < 0.5 ? cyclePos * 2 : (1 - cyclePos) * 2;
    return halfPhase < 0.5
      ? 4 * halfPhase * halfPhase * halfPhase
      : 1 - Math.pow(-2 * halfPhase + 2, 3) / 2;
  }

  function tickPulse() {
    const now = document.timeline
      ? document.timeline.currentTime
      : performance.now();

    for (const entry of pulseTargets.entries()) {
      const el = entry.at(0);
      const cfg = entry.at(1);
      if (el.rendNode && el.rendNode.isConnected) {
        const wave = getEaseInOutPulse(now, cfg.offset);
        const opacity = cfg.min + wave * (cfg.max - cfg.min);
        el.rendNode.style.fillOpacity = opacity.toFixed(3);
      } else {
        pulseTargets.delete(el);
      }
    }

    if (pulseTargets.size > 0) {
      pulseRafId = requestAnimationFrame(tickPulse);
    } else {
      pulseRafId = null;
    }
  }

  function ensurePulseLoop() {
    if (!pulseRafId) {
      pulseRafId = requestAnimationFrame(tickPulse);
    }
  }

  function setPulseClass(el, active) {
    if (el && el.rendNode) {
      el.rendNode.classList.toggle("jxg-clickable-basket", active);
    }
  }

  return {
    getPulseWave(offsetMs = 0) {
      const now = document.timeline
        ? document.timeline.currentTime
        : performance.now();
      return getEaseInOutPulse(now, offsetMs);
    },

    getPalette() {
      return (
        window.JXG_THEME || {
          active: {
            primary: "#e8e6e3",
            subtext: "#9e9689",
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
        }
      );
    },

    createColorGetter(PALETTE) {
      return (dimmed) => {
        const t = dimmed ? PALETTE.dimmed : PALETTE.active;
        return {
          primary: t.primary || (dimmed ? "#57534e" : "#e8e6e3"),
          subtext: t.subtext || (dimmed ? "#44403c" : "#9e9689"),
          border: t.border || (dimmed ? "#2c2f31" : "#3a3e41"),
          bg: PALETTE.active.bg || "#202324",
          a: t.blue || (dimmed ? "#233852" : "#3391ff"),
          b: t.amber || (dimmed ? "#4d3d22" : "#e5a93c"),
          c: t.leafFill || (dimmed ? "#294d3c" : "#52b788"),
          red: t.appleFill || (dimmed ? "#5c2b2b" : "#e05252"),
          purple: t.purple || (dimmed ? "#3d335c" : "#a78bfa"),
          teal: t.teal || (dimmed ? "#1b4440" : "#2dd4bf"),
          pink: t.pink || (dimmed ? "#542a41" : "#f472b6"),
          coral: t.coral || (dimmed ? "#57341a" : "#fb923c"),
        };
      };
    },

    isStageDimmed(hintStage, key) {
      const stage = String(hintStage).toUpperCase();
      const k = String(key).toUpperCase();
      if (k === "A") return false;
      if (k === "B") return stage === "A";
      if (k === "C") return stage !== "DONE";
      return false;
    },

    createStageTracker(stages) {
      let current = stages.at(0);
      return {
        get current() {
          return current;
        },
        is(stage) {
          return current === stage;
        },
        isBefore(stage) {
          return stages.indexOf(current) < stages.indexOf(stage);
        },
        advanceFrom(stage) {
          if (current === stage) {
            const nextIdx = stages.indexOf(stage) + 1;
            if (nextIdx < stages.length) current = stages.at(nextIdx);
          }
        },
        reset() {
          current = stages.at(0);
        },
      };
    },

    FONT_FAMILY:
      'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',

    FONTS: {
      equation: {
        fontSize: 30,
        cssStyle:
          "font-weight: 700; letter-spacing: 0.02em; font-variant-numeric: tabular-nums;",
      },
      operator: {
        fontSize: 26,
        cssStyle: "font-weight: 700; user-select: none;",
      },
      title: { fontSize: 15, cssStyle: "font-weight: 700;" },
      badge: { fontSize: 12, cssStyle: "font-weight: 700; user-select: none;" },
      control: {
        fontSize: 12,
        cssStyle: "font-weight: 600; user-select: none;",
      },
      caption: {
        fontSize: 13,
        cssStyle: "font-weight: 400; font-variant-numeric: tabular-nums;",
      },
    },

    updateBoard(board, callback) {
      try {
        board.suspendUpdate();
        callback();
      } finally {
        board.unsuspendUpdate();
        board.fullUpdate();
      }
    },

    createBoard(containerId, boundingbox, width, height, extraOptions = {}) {
      if (!document.getElementById("jxg-no-focus-outline")) {
        const styleTag = document.createElement("style");
        styleTag.id = "jxg-no-focus-outline";
        styleTag.textContent =
          ".jxgbox, .jxgbox *, .jxgbox *:focus, .jxgbox *:focus-visible, .jxgbox *:focus-within, .jxgbox *:active {" +
          "  outline: 0 none transparent !important;" +
          "  outline-offset: 0 !important;" +
          "  box-shadow: none !important;" +
          "  -webkit-tap-highlight-color: transparent !important;" +
          "}" +
          ".jxgbox, .jxgbox text, .jxgbox .JXGtext, .jxgbox .JXGtext * {" +
          "  user-select: none !important;" +
          "  -webkit-user-select: none !important;" +
          "  -moz-user-select: none !important;" +
          "}" +
          ".jxgbox ::selection, .jxgbox *::selection {" +
          "  background: transparent !important;" +
          "}";
        document.head.appendChild(styleTag);
      }

      JXG.Options.text.fontFamily = this.FONT_FAMILY;
      JXG.Options.text.useMathJax = false;
      JXG.Options.text.highlight = false;
      JXG.Options.point.fixed = true;

      const container = document.getElementById(containerId);
      if (container && width && height) {
        container.style.width = width + "px";
        container.style.height = height + "px";
        container.style.minWidth = width + "px";
        container.style.minHeight = height + "px";
        container.style.flexShrink = "0";
      }

      const board = JXG.JSXGraph.initBoard(containerId, {
        boundingbox,
        axis: false,
        showNavigation: false,
        showCopyright: false,
        keepAspectRatio: false,
        keyboard: { enabled: false },
        resize: { enabled: false },
        pan: { enabled: false },
        zoom: { enabled: false },
        ...extraOptions,
      });

      if (container) {
        container.removeAttribute("tabindex");
      }
      if (board.renderer && board.renderer.svgRoot) {
        board.renderer.svgRoot.removeAttribute("tabindex");
      }

      if (width && height) {
        board.resizeContainer(width, height);
        board.setBoundingBox(boundingbox, false);

        if (container) {
          const scrollWrapper =
            container.closest(".jxg-scroll-wrapper") || container.parentElement;
          if (scrollWrapper) {
            scrollWrapper.addEventListener(
              "scroll",
              () => {
                board.cPos = null;
              },
              { passive: true },
            );
          }
        }
        const svgRoot = board.renderer && board.renderer.svgRoot;
        if (svgRoot) {
          svgRoot.style.width = width + "px";
          svgRoot.style.height = height + "px";
          svgRoot.setAttribute("viewBox", "0 0 " + width + " " + height);
        }
      }
      return board;
    },

    createShortBoard(
      containerId,
      boundingbox = new Array(0, 4.2, 14.6, 0),
      extraOptions = {},
    ) {
      return this.createBoard(containerId, boundingbox, 520, 150, extraOptions);
    },

    createThinBoard(
      containerId,
      boundingbox = new Array(0, 8.2, 8.4, 0),
      extraOptions = {},
    ) {
      const board = this.createBoard(
        containerId,
        boundingbox,
        300,
        292,
        extraOptions,
      );
      const container = document.getElementById(containerId);
      const wrapper = container && container.closest(".jxg-scroll-wrapper");
      if (wrapper) {
        wrapper.style.width = "fit-content";
        wrapper.style.maxWidth = "100%";
        wrapper.style.marginLeft = "auto";
        wrapper.style.marginRight = "auto";
      }
      return board;
    },

    enableTouch(board, container) {
      board.options.precision.touch = 28;
      board.options.precision.touchMaxDist = 36;
      if (container) container.style.touchAction = "none";
    },

    enableNativeScroll(containerId) {
      const container =
        typeof containerId === "string"
          ? document.getElementById(containerId)
          : containerId;
      if (!container || !container.id) return;

      const styleId = "jxg-native-scroll-" + container.id;
      if (!document.getElementById(styleId)) {
        const styleTag = document.createElement("style");
        styleTag.id = styleId;
        styleTag.textContent =
          "#" +
          container.id +
          ", #" +
          container.id +
          " * {" +
          "  touch-action: pan-x pan-y !important;" +
          "}";
        document.head.appendChild(styleTag);
      }

      const scrollWrapper = container.closest(".jxg-scroll-wrapper");
      if (scrollWrapper) {
        scrollWrapper.style.overflowX = "auto";
        scrollWrapper.style.webkitOverflowScrolling = "touch";
        scrollWrapper.style.scrollbarWidth = "auto";
      }
    },

    createText(board, coords, content, role = "title", overrides = {}) {
      const preset = this.FONTS[role] || {};
      return board.create(
        "text",
        new Array(coords.at(0), coords.at(1), content),
        {
          anchorX: "middle",
          fixed: true,
          highlight: false,
          ...preset,
          ...overrides,
          cssStyle:
            `${preset.cssStyle || ""} ${overrides.cssStyle || ""}`.trim(),
        },
      );
    },

    createModePill(board, PALETTE, opts) {
      const {
        x1,
        x2,
        y1,
        y2,
        padX = 0.06,
        padY = 0.06,
        leftLabel,
        rightLabel,
        isLeftActive,
        onToggle,
      } = opts;

      const midX = (x1 + x2) / 2;
      const midY = (y1 + y2) / 2;
      const activeTabText = "#111315";
      const inactiveTabText = PALETTE.active.primary;

      const pillBg = board.create(
        "polygon",
        new Array(
          new Array(x1, y2),
          new Array(x2, y2),
          new Array(x2, y1),
          new Array(x1, y1),
        ),
        {
          fillColor: PALETTE.active.border || "#3a3e41",
          fillOpacity: 0.45,
          borders: {
            strokeColor: PALETTE.active.border || "#3a3e41",
            strokeWidth: 1,
            highlight: false,
          },
          vertices: { visible: false },
          highlight: false,
          fixed: true,
        },
      );

      const modePill = board.create(
        "polygon",
        new Array(
          new Array(() => (isLeftActive() ? x1 + padX : midX), y2 - padY),
          new Array(() => (isLeftActive() ? midX : x2 - padX), y2 - padY),
          new Array(() => (isLeftActive() ? midX : x2 - padX), y1 + padY),
          new Array(() => (isLeftActive() ? x1 + padX : midX), y1 + padY),
        ),
        {
          fillColor: PALETTE.active.blue,
          fillOpacity: 1,
          borders: { visible: false },
          vertices: { visible: false },
          highlight: false,
          fixed: true,
        },
      );
      if (modePill.rendNode) modePill.rendNode.style.pointerEvents = "none";

      const leftText = this.createText(
        board,
        new Array((x1 + midX) / 2, midY),
        leftLabel,
        "control",
        { color: activeTabText },
      );
      const rightText = this.createText(
        board,
        new Array((midX + x2) / 2, midY),
        rightLabel,
        "control",
        { color: inactiveTabText },
      );
      if (leftText.rendNode) leftText.rendNode.style.pointerEvents = "none";
      if (rightText.rendNode) rightText.rendNode.style.pointerEvents = "none";

      if (pillBg.rendNode && onToggle) {
        pillBg.rendNode.style.cursor = "pointer";
        this.onTap(pillBg.rendNode, onToggle);
      }

      return {
        update() {
          const leftOn = isLeftActive();
          const pillCol = leftOn
            ? PALETTE.active.blue
            : PALETTE.active.leafFill;
          modePill.setAttribute({ fillColor: pillCol, fillOpacity: 1 });
          if (modePill.rendNode) modePill.rendNode.style.fill = pillCol;
          leftText.setAttribute({
            color: leftOn ? activeTabText : inactiveTabText,
          });
          rightText.setAttribute({
            color: !leftOn ? activeTabText : inactiveTabText,
          });
        },
      };
    },

    createResetButton(board, PALETTE, coords, onReset) {
      const btn = this.createText(board, coords, "↺ Reset", "control", {
        anchorX: "right",
        color: PALETTE.active.subtext,
      });
      if (btn.rendNode && onReset) {
        btn.rendNode.style.cursor = "pointer";
        this.onTap(btn.rendNode, onReset);
      }
      return btn;
    },

    createPulseHalo(board, coords, color, layer = 5) {
      const halo = board.create("polygon", coords, {
        fillColor: color,
        fillOpacity: 0,
        hasInnerPoints: false,
        vertices: { visible: false, fixed: true },
        borders: { visible: false },
        visible: false,
        highlight: false,
        fixed: true,
        layer,
      });
      if (halo.rendNode) halo.rendNode.style.pointerEvents = "none";
      return halo;
    },

    createApple(board, coords, theme, options = {}) {
      const {
        bodySize = 9.5,
        bodyStrokeWidth = 1.3,
        leafSize = 2.8,
        leafOffsetX = 0.1,
        leafOffsetY = 0.25,
        bodyLayer,
        leafLayer,
      } = options;
      const bodyOptions = {
        size: bodySize,
        fillColor: theme.appleFill,
        strokeColor: theme.appleStroke,
        strokeWidth: bodyStrokeWidth,
        withLabel: false,
        highlight: false,
        showInfobox: false,
        fixed: true,
        visible: false,
      };
      const leafOptions = {
        size: leafSize,
        fillColor: theme.leafFill,
        strokeColor: theme.leafStroke,
        withLabel: false,
        highlight: false,
        showInfobox: false,
        fixed: true,
        visible: false,
      };
      if (bodyLayer !== undefined) bodyOptions.layer = bodyLayer;
      if (leafLayer !== undefined) leafOptions.layer = leafLayer;

      const x = coords.at(0);
      const y = coords.at(1);
      const body = board.create("point", coords, bodyOptions);
      const leaf = board.create(
        "point",
        new Array(x + leafOffsetX, y + leafOffsetY),
        leafOptions,
      );

      if (body.rendNode) body.rendNode.style.pointerEvents = "none";
      if (leaf.rendNode) leaf.rendNode.style.pointerEvents = "none";
      return { body, leaf };
    },

    setAppleAppearance(apple, theme, visible) {
      [
        [apple.body, theme.appleFill, theme.appleStroke],
        [apple.leaf, theme.leafFill, theme.leafStroke],
      ].forEach(([element, fillColor, strokeColor]) => {
        if (element.rendNode) {
          element.rendNode.style.fill = fillColor;
          element.rendNode.style.stroke = strokeColor;
        }
        element.setAttribute({ visible, fillColor, strokeColor });
      });
    },

    setPolygonStroke(poly, color, width, visible) {
      if (!poly || !poly.borders) return;
      for (let i = 0; i < poly.borders.length; i += 1) {
        const attributes = { strokeColor: color, strokeWidth: width };
        if (visible !== undefined) attributes.visible = visible;
        poly.borders.at(i).setAttribute(attributes);
      }
    },

    createDragHandle(board, container, PALETTE, opts) {
      const {
        type = "point",
        coords,
        size = 6.5,
        haloSize = 22,
        color = PALETTE.active.blue,
        onDrag,
      } = opts;
      const handle = board.create(type, coords, {
        size,
        fillColor: color,
        strokeColor: PALETTE.active.primary,
        strokeWidth: 1.5,
        withLabel: false,
        highlight: false,
        showInfobox: false,
        fixed: false,
        layer: 9,
      });
      const halo = board.create(type, coords, {
        size: haloSize,
        fillColor: color,
        fillOpacity: 0,
        strokeOpacity: 0,
        withLabel: false,
        highlight: false,
        showInfobox: false,
        fixed: false,
        layer: 10,
      });
      const setGrabbing = (active) => {
        this.setGrabbing(active, container, board);
      };
      new Array(handle, halo).forEach((el) => {
        if (!el) return;
        if (el.rendNode) el.rendNode.style.cursor = "grab";
        el.on("over", () => {
          if (!document.documentElement.classList.contains("jxg-is-grabbing")) {
            container.style.cursor = "grab";
          }
        });
        el.on("out", () => {
          if (!document.documentElement.classList.contains("jxg-is-grabbing")) {
            container.style.cursor = "default";
          }
        });
        el.on("down", () => setGrabbing(true));
        el.on("drag", () => setGrabbing(true));
        el.on("up", () => setGrabbing(false));
        if (onDrag) {
          el.on("drag", function () {
            onDrag.call(this);
          });
        }
      });
      if (!board._gardenGrabResetBound) {
        board._gardenGrabResetBound = true;
        board.on("up", () => setGrabbing(false));
        window.addEventListener("pointerup", () => setGrabbing(false));
        window.addEventListener("mouseup", () => setGrabbing(false));
        window.addEventListener("pointercancel", () => setGrabbing(false));
      }
      return {
        handle,
        halo,
        setPos(xy) {
          handle.setPosition(JXG.COORDS_BY_USER, xy);
          halo.setPosition(JXG.COORDS_BY_USER, xy);
        },
        setStyle(attrs) {
          handle.setAttribute(attrs);
        },
        setPulse(active) {
          if (handle.rendNode) {
            handle.rendNode.style.cursor = "grab";
          }
          setPulseClass(handle, active);
          if (halo.rendNode) {
            halo.rendNode.style.cursor = "grab";
          }
        },
      };
    },
    placeOverlay(board, container, el, bx, by) {
      if (getComputedStyle(container).position === "static") {
        container.style.position = "relative";
      }
      const syncPosition = () => {
        const coords = new JXG.Coords(
          JXG.COORDS_BY_USER,
          new Array(bx, by),
          board,
        );
        const px = coords.scrCoords.at(1);
        const py = coords.scrCoords.at(2);
        Object.assign(el.style, {
          position: "absolute",
          left: px + "px",
          top: py + "px",
          transform: "translate(-50%, -50%)",
          zIndex: "20",
          boxSizing: "border-box",
          margin: "0",
        });
      };
      syncPosition();
      board.on("update", syncPosition);
      window.addEventListener("resize", syncPosition);
      if (window.visualViewport) {
        window.visualViewport.addEventListener("resize", syncPosition);
      }
    },
    createNumberStepper(PALETTE, opts) {
      const {
        initialRaw = "0",
        ariaLabel = "Value",
        onValueChange,
        stepValue = 1,
        minValue,
        maxValue,
        increaseSymbol = "▲",
        decreaseSymbol = "▼",
        buttonFontSize = 9,
      } = opts;
      if (!document.getElementById("jxg-hide-native-spinners")) {
        const styleTag = document.createElement("style");
        styleTag.id = "jxg-hide-native-spinners";
        styleTag.textContent =
          '.jxg-number-stepper input[type="number"] { -moz-appearance: textfield; appearance: textfield; }' +
          '.jxg-number-stepper input[type="number"]::-webkit-inner-spin-button,' +
          '.jxg-number-stepper input[type="number"]::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }';
        document.head.appendChild(styleTag);
      }
      const wrap = document.createElement("div");
      wrap.className = "jxg-number-stepper";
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
      input.inputMode = "decimal";
      input.step = opts.stepValue === undefined ? "any" : String(stepValue);
      if (minValue !== undefined) input.min = String(minValue);
      if (maxValue !== undefined) input.max = String(maxValue);
      input.value = initialRaw;
      input.setAttribute("aria-label", ariaLabel);
      Object.assign(input.style, {
        width: "68px",
        height: "100%",
        border: "none",
        outline: "none",
        backgroundColor: "transparent",
        fontFamily: this.FONT_FAMILY || "inherit",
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
      const makeStepBtn = (symbol, delta, label) => {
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
          fontSize: buttonFontSize + "px",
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
          const trimmed = input.value.trim();
          const parsed =
            trimmed === "" ||
            trimmed === "-" ||
            trimmed === "." ||
            trimmed === "-."
              ? 0
              : Number(trimmed);
          const base = Number.isFinite(parsed) ? parsed : 0;
          const stepped =
            Math.round((base + delta * stepValue) * 10000) / 10000;
          const next = Math.min(
            maxValue === undefined ? Infinity : maxValue,
            Math.max(minValue === undefined ? -Infinity : minValue, stepped),
          );
          input.value = String(next);
          if (onValueChange) onValueChange(input.value);
        });
        return btn;
      };
      const upBtn = makeStepBtn(
        increaseSymbol,
        1,
        "Increase " + ariaLabel,
      );
      const downBtn = makeStepBtn(
        decreaseSymbol,
        -1,
        "Decrease " + ariaLabel,
      );
      downBtn.style.borderTop =
        "1px solid " + (PALETTE.active.border || "#3a3e41");
      btnCol.appendChild(upBtn);
      btnCol.appendChild(downBtn);
      wrap.appendChild(input);
      wrap.appendChild(btnCol);
      input.addEventListener("input", () => {
        if (onValueChange) onValueChange(input.value);
      });
      return { wrap, input, increaseButton: upBtn, decreaseButton: downBtn };
    },
    onTap(node, handler) {
      if (!node || !handler) return;
      node.style.cursor = "pointer";
      let startX = 0;
      let startY = 0;
      node.addEventListener("pointerdown", (e) => {
        startX = e.clientX;
        startY = e.clientY;
      });
      node.addEventListener("pointerup", (e) => {
        if (
          Math.abs(e.clientX - startX) < 10 &&
          Math.abs(e.clientY - startY) < 10
        ) {
          handler();
        }
      });
    },
    setGrabbing(active, container, board) {
      if (!document.getElementById("jxg-grabbing-style")) {
        const styleTag = document.createElement("style");
        styleTag.id = "jxg-grabbing-style";
        styleTag.textContent =
          "html.jxg-is-grabbing, html.jxg-is-grabbing * { cursor: grabbing !important; cursor: -webkit-grabbing !important; }";
        document.head.appendChild(styleTag);
      }
      document.documentElement.classList.toggle("jxg-is-grabbing", active);
      const svgRoot = board && board.renderer && board.renderer.svgRoot;
      if (container) {
        container.style.cursor = active ? "grabbing" : "default";
      }
      if (svgRoot) {
        svgRoot.style.cursor = active ? "grabbing" : "default";
      }
    },
    attachScrollbar(container, palette) {
      const scrollWrapper =
        container.closest(".jxg-scroll-wrapper") || container.parentElement;
      if (!scrollWrapper) return null;
      scrollWrapper.style.marginBottom = "0";
      if (
        scrollWrapper.nextElementSibling &&
        scrollWrapper.nextElementSibling.classList.contains(
          "jxg-custom-scrollbar",
        )
      ) {
        return scrollWrapper.nextElementSibling;
      }
      const active = (palette && palette.active) || {};
      scrollWrapper.style.scrollbarWidth = "none";
      const bar = document.createElement("div");
      bar.className = "jxg-custom-scrollbar";
      Object.assign(bar.style, {
        display: "block",
        position: "relative",
        width: "100%",
        maxWidth: "522px",
        height: "20px",
        marginTop: "6px",
        marginBottom: "1.5em",
        marginLeft: "auto",
        marginRight: "auto",
        backgroundColor: active.bg || "#202324",
        border: "1px solid " + (active.border || "#3a3e41"),
        borderRadius: "10px",
        boxSizing: "border-box",
        touchAction: "none",
        userSelect: "none",
        cursor: "pointer",
      });
      const thumb = document.createElement("div");
      thumb.className = "jxg-custom-thumb";
      Object.assign(thumb.style, {
        position: "absolute",
        top: "3px",
        left: "0px",
        height: "12px",
        minWidth: "48px",
        backgroundColor: active.subtext || "#6b7280",
        borderRadius: "6px",
        cursor: "grab",
      });
      bar.appendChild(thumb);
      scrollWrapper.insertAdjacentElement("afterend", bar);
      const sync = () => {
        const wrapperW = scrollWrapper.offsetWidth;
        if (wrapperW > 0) {
          bar.style.width = wrapperW + "px";
        }
        const scrollW = scrollWrapper.scrollWidth;
        const clientW = scrollWrapper.clientWidth;
        const trackW = Math.max(48, bar.clientWidth - 4);
        if (scrollW <= clientW + 1) {
          bar.style.opacity = "0.4";
          bar.style.cursor = "default";
          thumb.style.cursor = "default";
          thumb.style.width = trackW + "px";
          thumb.style.transform = "translateX(2px)";
          return;
        }
        bar.style.opacity = "1";
        bar.style.cursor = "pointer";
        thumb.style.cursor = "grab";
        const thumbW = Math.max(48, (clientW / scrollW) * trackW);
        const maxScroll = scrollW - clientW;
        const maxThumbX = trackW - thumbW;
        const thumbX =
          maxScroll > 0
            ? (scrollWrapper.scrollLeft / maxScroll) * maxThumbX
            : 0;
        thumb.style.width = thumbW + "px";
        thumb.style.transform = "translateX(" + (thumbX + 2) + "px)";
      };
      scrollWrapper.addEventListener("scroll", sync, { passive: true });
      window.addEventListener("resize", sync);
      let dragging = false;
      let startX = 0;
      let startScrollLeft = 0;
      bar.addEventListener("pointerdown", (e) => {
        if (scrollWrapper.scrollWidth <= scrollWrapper.clientWidth + 1) return;
        e.preventDefault();
        dragging = true;
        this.setGrabbing(true);
        bar.setPointerCapture(e.pointerId);
        if (e.target !== thumb) {
          const rect = bar.getBoundingClientRect();
          const clickRatio = Math.max(
            0,
            Math.min(1, (e.clientX - rect.left) / rect.width),
          );
          scrollWrapper.scrollLeft =
            clickRatio *
            (scrollWrapper.scrollWidth - scrollWrapper.clientWidth);
        }
        startX = e.clientX;
        startScrollLeft = scrollWrapper.scrollLeft;
      });
      bar.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        const trackW = bar.clientWidth - 4;
        const thumbW = thumb.offsetWidth;
        const maxThumbX = Math.max(1, trackW - thumbW);
        const maxScroll = scrollWrapper.scrollWidth - scrollWrapper.clientWidth;
        const dx = e.clientX - startX;
        scrollWrapper.scrollLeft =
          startScrollLeft + (dx / maxThumbX) * maxScroll;
      });
      const stopDrag = () => {
        if (!dragging) return;
        dragging = false;
        this.setGrabbing(false);
        const canScroll =
          scrollWrapper.scrollWidth > scrollWrapper.clientWidth + 1;
        bar.style.cursor = canScroll ? "pointer" : "default";
        thumb.style.cursor = canScroll ? "grab" : "default";
      };
      bar.addEventListener("pointerup", stopDrag);
      bar.addEventListener("pointercancel", stopDrag);
      sync();
      requestAnimationFrame(sync);
      setTimeout(sync, 150);
      return bar;
    },
    registerPulse(el, { min = 0.08, max = 0.35, offset = 0 } = {}) {
      if (!el) return;
      pulseTargets.set(el, { min, max, offset });
      ensurePulseLoop();
    },
    setPulseClass,
    setPulse(el, active, color) {
      if (!el) return;
      el.setAttribute({ visible: active, fillColor: color });
      if (el.rendNode) el.rendNode.style.fill = color;
      setPulseClass(el, active);
      if (active) {
        this.registerPulse(el, { min: 0.08, max: 0.36, offset: 0 });
      } else {
        this.unregisterPulse(el);
        if (el.rendNode) el.rendNode.style.fillOpacity = "0";
      }
    },
    unregisterPulse(el) {
      pulseTargets.delete(el);
    },
    syncCSSAnimations(animationName = "jxg-basket-pulse") {
      if (!document.getAnimations) return;
      document.getAnimations().forEach((anim) => {
        if (anim.animationName === animationName) {
          anim.startTime = 0;
        }
      });
    },
  };
})();
