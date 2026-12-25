// The only words on screen: the name of the place you are passing, softly, and a fade for turning round.
const PLACES = [ // name, Urdu, where (x, z): measured on the map
  ['Saddar', 'صدر', -846, 725], ['Marrir Chowk', 'مریڑ چوک', -187, 28], ['Liaquat Bagh', 'لیاقت باغ', 83, -672], ['Committee Chowk', 'کمیٹی چوک', 15, -1440], ['Waris Khan', 'وارث خان', 113, -2301], ['Chandni Chowk', 'چاندنی چوک', 652, -3313],
  ['Rehmanabad', 'رحمان آباد', 921, -3987], ['6th Road', 'سکستھ روڈ', 1201, -4820], ['Shamsabad', 'شمس آباد', 1428, -5575], ['Faizabad', 'فیض آباد', 1900, -6980],
  ['Banni Chowk', 'بنی چوک', -275, -2393, 60],
  ["Rawal Chowk", "راول چوک", 4180, -9840], ["Rawal Lake", "راول جھیل", 4098, -11197], ["Lake View Park", "لیک ویو پارک", 6340, -13400],
];
/** the English name of the place nearest to the bike */
export const nearest = ride => PLACES.reduce((a, p) => { const d = Math.hypot(p[2] - ride.pos.x, p[3] - ride.pos.z); return d < a[1] ? [p[0], d] : a; }, ['Murree Road', 1e9])[0];
export function createHud(ctx, ride) {
  const el = document.getElementById('place'), [b, u] = el.children; let now = null, left = 0, wait = 0, road, said = null; const post = () => window.__game?.post.final.uniforms.fade; let fading = 0, act = null;
  // all names once, unseen, while the game loads: the first look for Urdu letters takes the browser 30 ms
  const all = el.cloneNode(true); all.style.cssText = 'visibility:hidden;transition:none'; PLACES.forEach(p => { const c = [...el.children].map(x => x.cloneNode()); c[0].textContent = p[0]; c[1].textContent = p[1]; all.append(...c); }); document.body.append(all); void all.offsetHeight; setTimeout(() => all.remove(), 3000);
  return {
    update(dt, playing) {
      if (left > 0 && (left -= dt) <= 0) el.classList.remove('on');
      if (fading) { const f = post(); if (f) { fading += dt; if (fading < 0.35) f.value = 1 - fading / 0.35; else { if (act) { act(); act = null; } f.value = Math.min(1, (fading - 0.45) / 0.6); if (f.value >= 1) fading = 0; f.value = Math.max(0, f.value); } } }
      if (!playing || (wait -= dt) > 0) return; wait = 0.3; let best = null, d = 1e9; for (const p of PLACES) { const k = Math.hypot(p[2] - ride.pos.x, p[3] - ride.pos.z); if (k < d && k < (p[4] ?? 1e9)) { d = k; best = p; } }
      // a town street tells its name when the bike is on it; a lane without a name is quiet
      const st = ride.frame.street; if (st !== road) { road = st; if (st?.name && st.name !== said && best?.[4] === undefined) { said = st.name; now = best; b.textContent = st.name; u.textContent = st.urdu; el.classList.add('on'); left = 4.5; return; } if (!st) said = null; } if (st && best && best[4] === undefined) return; // off Murree Road only its own chowks count
      if (d < 170 && best !== now) { now = best; b.textContent = best[0]; u.textContent = best[1]; el.classList.add('on'); left = 4.5; } else if (d > 320) now = null;
    },
    /** a name for as long as it is wanted */
    name(a, c, sec) { b.textContent = a; u.textContent = c; el.classList.add('on'); left = sec; wait = sec; now = null; },
    hide() { el.classList.remove('on'); left = 0; wait = 6; },
    fade(f) { if (fading) return false; act = f; fading = 1e-4; },
  };
}
