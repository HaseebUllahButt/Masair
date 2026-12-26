// short(text): the text of a shader without the parts that its own #if lines leave out, without comments, and without functions and
// names that nobody uses. The shader stays the same: first_shaders.mjs compares what the browser makes of both.
/** set: names that the browser itself defines, such as GL_ANGLE_multi_draw */
export function short(text, set = []) {
  for (const [n] of text.matchAll(/\b(?:GL_|__)\w+/g)) if (!short.known.has(n)) throw Error('Nobody asked the browser about ' + n);
  text = text.replace(/\/\*[^]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, '').replace(/\\\n/g, ' ');
  const macros = new Map(set.map(n => [n, { body: '1' }])), out = [], st = []; const on = () => st.every(s => s.on);
  const value = s => { // the value of an #if line
    s = s.replace(/defined\s*(?:\(\s*(\w+)\s*\)|(\w+))/g, (_, a, b) => macros.has(a ?? b) ? '1' : '0');
    for (let i = 0; i < 20 && /[A-Za-z_]\w*/.test(s); i++) s = s.replace(/[A-Za-z_]\w*/g, w => { const m = macros.get(w); if (m && m.args) throw Error('macro with words in #if ' + w); return m ? (m.body.trim() || '0') : '0'; });
    if (!/^[\d\s()!<>=&|+\-*/%.]*$/.test(s)) throw Error('#if ' + s); return !!Function(`return (${s})`)(); };
  for (const l of text.split('\n')) {
    const m = /^\s*#\s*(\w+)\s*(.*)$/.exec(l); if (!m) { if (on() && l.trim()) out.push(l.trim()); continue; } const [, k, r] = m;
    if (k === 'ifdef' || k === 'ifndef' || k === 'if') { const live = on(), v = live && (k === 'if' ? value(r) : macros.has(r.trim()) === (k === 'ifdef')); st.push({ on: v, done: v || !live }); }
    else if (k === 'elif') { const s = st.at(-1); s.on = false; if (!s.done && value(r)) s.on = s.done = true; }
    else if (k === 'else') { const s = st.at(-1); s.on = !s.done; s.done = true; } else if (k === 'endif') st.pop();
    else if (on()) { if (k === 'define') { const d = /^(\w+)(\(([^)]*)\))?\s*(.*)$/.exec(r); macros.set(d[1], { args: d[2], body: d[4] }); } else if (k === 'undef') macros.delete(r.trim()); out.push(`#${k} ${r.trim()}`); }
  }
  // functions that nobody calls, and macros that nobody uses: again until nothing more goes
  let s = out.join('\n'); const FN = /(?:^|(?<=[;}\n]))\s*((?:highp |mediump |lowp )?\w+)\s+(\w+)\s*\(([^(){};]*)\)\s*\{/g;
  for (let again = true; again;) { again = false; const words = new Map(); for (const [w] of s.matchAll(/[A-Za-z_]\w*/g)) words.set(w, (words.get(w) ?? 0) + 1);
    let r = '', at = 0; FN.lastIndex = 0; for (let m; (m = FN.exec(s));) { if (/^(return|else|if|for|while|struct)$/.test(m[1])) continue; let d = 1, i = FN.lastIndex; for (; d; i++) d += s[i] === '{' ? 1 : s[i] === '}' ? -1 : 0; if (m[2] !== 'main' && words.get(m[2]) === 1) { r += s.slice(at, m.index) + '\n'; at = i; again = true; } FN.lastIndex = i; } s = r + s.slice(at);
    s = s.split('\n').filter(l => { const d = /^#define (\w+)/.exec(l); if (d && words.get(d[1]) === 1) { again = true; return false; } return l.trim(); }).join('\n'); }
  return s + '\n';
}
/** the names that somebody has asked the browser about */
short.known = new Set();
