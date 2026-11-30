export const esc = (s) =>
  String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export const num = (v) => {
  const n = parseFloat(String(v).replace(",", "."));
  return isNaN(n) ? null : n;
};

export const fmt = (n) => Math.round(n).toLocaleString("pt-PT");
export const sg = (n) => (n > 0 ? "+" : "") + fmt(n);
export const sg2 = (n) => (n > 0 ? "+" : "") + n.toFixed(1).replace(".", ",");
