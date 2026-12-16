window.GardenJXG = (() => {
  const pulseTargets = new Map();
  let pulseRafId = null;
  const PULSE_PERIOD = 1800; // Matches 1.8s in CSS

  // Matches CSS ease-in-out oscillation (0 -> 1 -> 0 over 1800ms)
  function getEaseInOutPulse(timeMs, offsetMs = 0) {
    const cyclePos = ((timeMs + offsetMs) % PULSE_PERIOD) / PULSE_PERIOD; // 0.0 to 1.0
    // Mirror the cycle so 0..0.5 rises (0->1) and 0.5..1.0 falls (1->0)
    const halfPhase = cyclePos < 0.5 ? cyclePos * 2 : (1 - cyclePos) * 2;
    // Cubic ease-in-out approximation matching CSS ease-in-out
    return halfPhase < 0.5
      ? 4 * halfPhase * halfPhase * halfPhase
      : 1 - Math.pow(-2 * halfPhase + 2, 3) / 2;
  }

  function tickPulse() {
    // Anchor to document.timeline so it matches CSS @keyframes start time
    const now = document.timeline
      ? document.timeline.currentTime
      : performance.now();

    for (const [el, cfg] of pulseTargets.entries()) {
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
          },
        }
      );
    },

    FONT_FAMILY:
      'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',

    // Optional semantic font presets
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

    createBoard(containerId, boundingbox, width, height, extraOptions = {}) {
      JXG.Options.text.fontFamily = this.FONT_FAMILY;
      JXG.Options.text.useMathJax = false;
      JXG.Options.text.highlight = false;

      const board = JXG.JSXGraph.initBoard(containerId, {
        boundingbox,
        axis: false,
        showNavigation: false,
        showCopyright: false,
        pan: { enabled: false },
        zoom: { enabled: false },
        ...extraOptions,
      });

      if (width && height) {
        board.resizeContainer(width, height);
      }
      return board;
    },

    // Helper to create standardized text elements from presets
    createText(board, coords, content, role = "title", overrides = {}) {
      const preset = this.FONTS[role] || {};
      return board.create("text", [coords[0], coords[1], content], {
        anchorX: "middle",
        fixed: true,
        highlight: false,
        ...preset,
        ...overrides,
        cssStyle: `${preset.cssStyle || ""} ${overrides.cssStyle || ""}`.trim(),
      });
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

      // Prevent duplicate scrollbars if called twice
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
        height: "14px",
        marginTop: "6px",
        marginLeft: "auto",
        marginRight: "auto",
        backgroundColor: active.bg || "#202324",
        border: "1px solid " + (active.border || "#3a3e41"),
        borderRadius: "7px",
        boxSizing: "border-box",
        touchAction: "none",
        userSelect: "none",
        cursor: "pointer",
      });

      const thumb = document.createElement("div");
      thumb.className = "jxg-custom-thumb";
      Object.assign(thumb.style, {
        position: "absolute",
        top: "2px",
        left: "0px",
        height: "8px",
        minWidth: "36px",
        backgroundColor: active.subtext || "#6b7280",
        borderRadius: "4px",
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
        const trackW = Math.max(36, bar.clientWidth - 4);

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
        const thumbW = Math.max(36, (clientW / scrollW) * trackW);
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

    /**
     * Syncs a JSXGraph element's fillOpacity with CSS `jxg-basket-pulse 1.8s ease-in-out infinite`.
     */
    registerPulse(el, { min = 0.08, max = 0.35, offset = 0 } = {}) {
      if (!el) return;
      pulseTargets.set(el, { min, max, offset });
      ensurePulseLoop();
    },

    unregisterPulse(el) {
      pulseTargets.delete(el);
    },

    /**
     * Optional helper to snap any dynamically added CSS `.jxg-basket-pulse` elements
     * to the exact same timeline phase.
     */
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
