// The boards over the brick arches of the walking lane beside the Al Janat Mall, one for each arch, in the order and the colours of the walking film yHsts0tdhkU (November 2026, 01:55 to 03:40).
// Black board, one line of glowing letters: r red, y yellow, g green, w white. 1 = the name can be read in the film (Aylan Baby Secrets and Imran Jewellers only in part). 0 = only the colour is seen, the name is invented (estimated).
// Both lists begin at Commercial Market Road. R is the south side, L the north side, where the last arch joins the mall
export const ARCH = {
  R: [['Galaxy Wear', 'w', 0], ['Rose Boutique', 'r', 0], ['Al Hassan Gift', 'g', 1], ['Style House', 'y', 0], ['Uni Shop', 'w', 0], ['Baby Collection', 'r', 0], ['Mobile Point', 'g', 0], ['Sky Line', 'y', 1], ['Mobile Market', 'w', 1], ['Designers Club', 'r', 1], ['Aylan Baby Secrets', 'g', 1], ['Mens Collection', 'y', 1], ['Pindi Garments', 'y', 0], ['Vogue Shoes', 'w', 0], ['Imran Jewellers', 'g', 1], ['Lace Corner', 'g', 0], ['Dulhan Dresses', 'y', 0], ['Sunny Garments', 'r', 1], ['Khurshid Books', 'g', 1]],
  L: [['Time Zone', 'w', 0], ['Al-Janat Mall', 'r', 1], ['Anmol Fabrics', 'g', 0], ['Kids Corner', 'w', 0], ['City Shoes', 'r', 0], ['Zeenat Cosmetics', 'g', 0], ['Golden Watches', 'y', 0], ['Pearl Bags', 'w', 0], ['Mehran Suits', 'g', 0], ['Libas Point', 'y', 0], ['Star Hosiery', 'w', 0], ['Nayab Cosmetics', 'r', 0], ['Dawn Fashion', 'g', 0], ['Saba Collection', 'g', 0], ['VIP Garments', 'y', 1], ['Smart Tailors', 'w', 0]],
};
export const GLOW = { r: '#ff4030', y: '#ffd23f', g: '#4dff94', w: '#ffffff' };
/** the board of an arch from its seed "arcadest221R1234" (side and tenths of a metre along the lane): its place in the list of its side, or undefined after the last name */
export const archBoard = seed => { const q = /([LR])(\d+)$/.exec(seed); if (!q) return; const i = Math.floor((q[2] / 10 - 1) / 4.4); return i < ARCH[q[1]].length ? q[1] + i : undefined; };
