// Long work in small parts beside the ride. The work is a function* that gives way at every `yield`; when the time of
// one turn is used up it goes on after the next picture. Its results are the same as in one go.
/** all parts at once, without a wait */
export function atOnce(work) { for (;;) { const r = work.next(); if (r.done) return r.value; } }
/** spare: how many ms one turn may take, asked again for each turn. Without it all is done at once */
export function parts(spare) {
  let until = spare ? performance.now() + spare() : Infinity;
  const rest = async () => { if (!spare) return; await new Promise(ok => requestAnimationFrame(() => setTimeout(ok, 0))); until = performance.now() + spare(); };
  return {
    rest,
    /** does the work and returns its result */
    async run(work) { for (;;) { const r = work.next(); if (r.done) return r.value; if (performance.now() > until) await rest(); } },
  };
}
