document.addEventListener("DOMContentLoaded", function() {
    const board = JXG.JSXGraph.initBoard('box-unit-circle', {
      boundingbox: [-1.5, 1.5, 1.5, -1.5],
      axis: true,
      showCopyright: false
    });

    const p1 = board.create('point', [0, 0], {name: 'O', fixed: true});
    const p2 = board.create('point', [1, 0], {name: 'P'});
    board.create('circle', [p1, p2]);
  });