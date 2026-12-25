// What the rider chose, kept in the browser. A private window may refuse: then it lasts until the page closes.
const mem = {};
export const get = (k, d) => { try { return localStorage.getItem(k) ?? mem[k] ?? d; } catch { return mem[k] ?? d; } };
export const put = (k, v) => { if (v == null) delete mem[k]; else mem[k] = v; try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* private window */ } };
