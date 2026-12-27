// The usual tours: legs of a road or street id and from-to in metres
export const TOURS = {
  sixth: 'sixth-n:20-331 7:4-812 217:37-68 6:4-815 sixth-n:356-520',
  circular: 'north:3300-3380 0:4-520',
  saidpur: '0:470-556 1:711-5 2:5-1680 4:5-384 217:63-67 6:5-160', // from Banni Chowk to Sixth Road
  saidpurback: '7:690-811 217:33-35 5:5-378 3:14-1679 1:5-600',
  market: 'chandni-n:380-490 14:4-134 10:35-58 11:5-625 15:225-230 12:5-621 10:3-18 13:4-133 chandni-n:514-620',
  loop: 'sixth-n:220-331 7:4-811 217:33-35 5:5-378 3:14-1027 9:16-832 10:56-59 11:5-625 15:225-230 12:5-621 10:3-18 13:4-133 chandni-n:514-620',
  asghar: 'north:4290-4374 21:3-18 20:723-5 19:1020-500',
  asgharback: '19:500-1020 20:5-723 22:3-17 north:4404-4520',
};

export function parseLegs(tour = 'sixth') {
  return (TOURS[tour] ?? tour).trim().split(/[ ,]+/).map(l => {
    if (!/^[\w-]+:\d+(?:\.\d+)?-\d+(?:\.\d+)?$/.test(l)) throw Error('Unknown tour or bad leg: '+l);
    const [id, range] = l.split(':');
    return [/^\d+$/.test(id) ? +id : id, ...range.split('-').map(Number)];
  });
}
