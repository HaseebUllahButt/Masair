// The measures of the brick arches of Raja Bazaar, plain numbers only: walk.js draws the arches, town/real-raja.js puts the houses behind them.
// s: metres along the street from its south end (Fowara Chowk) to its north end (Dingi Khoi Chowk). A: s 0 in the middle of the street, T: the way north, N: the way east.
// Read from the street pictures of July (fa1, fw1) and August 2026 (n1 to n4, gt3). The arches are the ruler: 3.7 m each, 0.6 of a pixel right in the fit. They stand in groups with an opening of 2 to 4 m between them.
export const A = [-892.2, -1445], T = [.0685, -.99765], N = [.99765, .0685], HALF = 10, DEEP = .9, FROM = 8, TO = 361, HIGH = 5.25, BAY = 3.7;
/** the groups: where one starts, how many arches it has. Seen and measured: west 8 to 142 m and 257 to 361 m, east 8 to 57 m and 313 to 361 m. Between them the pictures show that the row goes on, but nobody can count it:
 *  there the groups are estimated in the same rhythm (4 arches, 2 to 3 m open). They end at the side lanes of the map: west Narankari Bazaar (147 m) and Namak Mandi Bazar (227 m), east Old Sabzi Mandi Road (160 m), a lane at 267 m, Bohar Bazaar (309 m) and Qasai Gali (331 m) */
export const ROWS = {
  west: [[8, 4], [25.2, 4], [42.2, 4], [59.2, 4], [77.4, 4], [96, 4], [113.5, 4], [131, 3], [153, 4], [170.8, 4], [188.6, 4], [206.4, 4], [231.5, 2], [240, 4], [257.3, 4], [274.7, 4], [292.6, 4], [310.5, 4], [328.8, 3], [342.5, 5]],
  east: [[8, 4], [25.3, 4], [42.6, 4], [59.9, 4], [77.2, 4], [94.5, 4], [111.8, 4], [129.1, 4], [146.3, 2], [164.6, 4], [182, 4], [199.4, 4], [216.8, 4], [234.2, 4], [251.5, 3], [270.3, 4], [288, 4], [313.2, 4], [338.8, 6]],
};
/** the arches of one side: [middle, first, last of its group], in metres along the street */
export const bays = side => ROWS[side].flatMap(([a, n]) => Array.from({ length: n }, (_, i) => [a + (i + .5) * BAY, i === 0, i === n - 1]));
/** what is behind each arch, group by group as in ROWS. First letter: the kind of shop, C cloth, S shoes, K crockery, D dry fruit, P spices; a capital is an open shop, a small letter a closed shutter.
 *  Second letter: the colour of the words on the black board over the arch, Y yellow, R red, W white, G green, - no board. SEEN at both gates: almost every arch has such a board, and the colours of the first ones.
 *  ESTIMATED: which arch is open (about half), what it sells, all colours between the gates. The words can be read on one board only (Ham Dam Dawakhana), so the others say just the kind of shop. */
const KINDS = {
  west: 'kR CY KG KW, kY CR PY CW, cG pY CW cY, CW sY CR cW, DR PY PR pW, SY DG SW cY, CG PW PY pG, sW SG kR, CW cR PG pY, CW cG CY KR, kW KG pW pR, PG cY cG CW, pG dW, DY dR cW SY, SW sY C- cY, SW sY SR pW, pR PY CG cY, CW KY kY kR, cW CW cW, SG dW dW CR k-',
  east: 'kY kG dY sR, sW SR cW cY, CR PW kR kW, K- sW DY dW, CY SW SR cY, cW D- cY CW, SY sG CY KW, kR KY sR SY, CW kR, CG cY D- DY, dW SY sW SG, CY c- KG kY, kW CR sG DY, pW P- SW SY, sR c- CY, DW dY C- sG, sR SY kG KY, DW sG SY SR, cW CY kG kW sR sY',
};
export const SELLS = { c: 'cloth', s: 'shoes', k: 'crockery', d: 'dryfruit', p: 'spices' };
/** the shops of one side, in the order of bays(): { kind, open, ink } */
export const shopsOf = side => KINDS[side].match(/[a-z][A-Z-]/gi).map(q => ({ kind: q[0].toLowerCase(), open: q[0] !== q[0].toLowerCase(), ink: q[1] === '-' ? null : q[1] }));
