window.GardenJXG = {
  getPalette() {
    return window.JXG_THEME || {
      active: {
        primary: '#e8e6e3',
        subtext: '#9e9689',
        amber: '#e5a93c',
        blue: '#3391ff',
        appleFill: '#e05252',
        appleStroke: '#9e2a2b',
        leafFill: '#52b788',
        leafStroke: '#2d6a4f'
      },
      dimmed: {
        primary: '#57534e',
        subtext: '#44403c',
        amber: '#4d3d22',
        blue: '#233852',
        appleFill: '#5c2b2b',
        appleStroke: '#3b1a1a',
        leafFill: '#294d3c',
        leafStroke: '#1b3328'
      }
    };
  },

  createBoard(containerId, boundingbox, width = 520, height = 292) {
    const board = JXG.JSXGraph.initBoard(containerId, {
      boundingbox,
      axis: false,
      showCopyright: false,
      showNavigation: false,
      showInfobox: false,
      pan: { enabled: false },
      zoom: { enabled: false },
      selection: { enabled: false },
      drag: { enabled: false }
    });
    board.resizeContainer(width, height);
    return board;
  },

  onTap(node, handler) {
    if (!node || !handler) return;
    node.style.cursor = 'pointer';
    let startX = 0;
    let startY = 0;

    node.addEventListener('pointerdown', (e) => {
      startX = e.clientX;
      startY = e.clientY;
    });

    node.addEventListener('pointerup', (e) => {
      if (Math.abs(e.clientX - startX) < 10 && Math.abs(e.clientY - startY) < 10) {
        handler();
      }
    });
  }
};
