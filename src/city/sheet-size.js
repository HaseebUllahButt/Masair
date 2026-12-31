// The one place that says how large the pictures with the signs are. The page, the workers and the tool that draws them read it here.
// After a change of a number draw the sheets again: node src/city/dev/make_signs.mjs
/** letters: the writing of all signs. The marks are half as large, a phone takes half of both. A card that cannot hold h takes the small ones too */
export const LETTERS = { w: 4096, h: 8192 };
/** the painted adverts, in full colour */
export const BOARDS = { w: 2048, h: 1536 };
