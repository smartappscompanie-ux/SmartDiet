export const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);

// Kcal gastas num cardio. c = { t: tipoId, m: minutos, i: intensidade }
export function cardioKcal(c, peso, tipos) {
  const t = tipos.find((x) => x.id == c.t), m = c.m, v = c.i;
  if (!t || !m || !v) return 0;
  const rest = (peso * m) / 60;
  const k = {
    bike_watts: () => v * m * 0.0598 - rest,
    elliptical_watts: () => v * m * 0.0653 - rest,
    treadmill_walk: () => v * peso * m * 0.00833,
    treadmill_run: () => v * peso * m * 0.01667
  }[t.formula_key];
  return k ? Math.max(0, k()) : 0;
}

export function calcMeta(peso, p, dieta, passos, min, cd, tipos) {
  const bmr = 10 * peso + 6.25 * p.altura_cm - 5 * p.idade + (p.sexo == "M" ? 5 : -161);
  const bonus = (bmr * p.bonus_base_pct) / 100,
    aj = dieta.ajuste_kcal,
    pas = ((passos || 0) * 0.03 * peso) / 70,
    tr = (3.5 * peso * (min || 0)) / 60;
  const card = cd.reduce((s, c) => s + cardioKcal(c, peso, tipos), 0);
  const auto = bmr + bonus + aj + pas + card + tr;
  const meta = p.modo_meta == "manual" && p.meta_manual_kcal ? p.meta_manual_kcal : auto;
  return { bmr, bonus, aj, pas, tr, card, meta };
}
