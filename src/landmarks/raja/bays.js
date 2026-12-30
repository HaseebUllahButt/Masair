// The measures of the brick arches of Raja Bazaar, plain numbers only: walk.js draws the arches, town/real-raja.js puts the houses behind them.
// s: metres along the street from its south end (Fowara Chowk) to its north end (Dingi Khoi Chowk). A: s 0 in the middle of the street, T: the way north, N: the way east.
// Read from the street pictures of July (fa1, fw1) and August 2026 (n1 to n4, gt3). The arches are the ruler: 3.7 m each, 0.6 of a pixel right in the fit. They stand in groups with an opening of 2 to 4 m between them.
export const A = [-892.2, -1445], T = [.0685, -.99765], N = [.99765, .0685], HALF = 10, DEEP = .9, FROM = 8, TO = 361, HIGH = 5.25, BAY = 3.7;
/** the groups: where one starts, how many arches it has. West, 153 to 239 m: the red line goes on in both pictures, but nobody can count the arches there, so their number is estimated.
 *  East: the pictures show the arches from 8 to 57 m and from 313 to 361 m. Between them nothing can be told apart, so nothing stands there */
export const ROWS = {
  west: [[8, 4], [25.2, 4], [42.2, 4], [59.2, 4], [77.4, 4], [96, 4], [113.5, 4], [131, 3], [153, 4], [170.8, 4], [188.6, 4], [206.4, 4], [231.5, 2], [240, 4], [257.3, 4], [274.7, 4], [292.6, 4], [310.5, 4], [328.8, 3], [342.5, 5]],
  east: [[8, 4], [25.3, 4], [42.6, 4], [313.2, 4], [338.8, 6]],
};
/** the arches of one side: [middle, first, last of its group], in metres along the street */
export const bays = side => ROWS[side].flatMap(([a, n]) => Array.from({ length: n }, (_, i) => [a + (i + .5) * BAY, i === 0, i === n - 1]));
