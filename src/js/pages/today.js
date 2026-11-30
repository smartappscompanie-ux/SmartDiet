import { S } from "../state.js";
import { $, shell } from "../components/layout.js";
import { esc, num, fmt, sg } from "../utils/format.js";
import { today, addDays, diff } from "../utils/dates.js";
import { cardioKcal, calcMeta } from "../utils/calculations.js";
import { getDay, getLatestWeight, saveDay } from "../services/dayService.js";

const U = { watts: "watts", bpm: "bpm", kmh: "km/h" };

// ---- cardio (lista editável) ----
function cdHtml() {
  return S.cd.map((c, i) => {
    const t = S.tipos.find((x) => x.id == c.t) || S.tipos[0];
    return `<div class="cr">
      <select onchange="cdSet(${i},'t',this.value)">${S.tipos.map((x) => `<option value="${x.id}" ${x.id == t.id ? "selected" : ""}>${esc(x.nome)}</option>`).join("")}</select>
      <input inputmode="decimal" placeholder="min" value="${c.m ?? ""}" oninput="cdSet(${i},'m',this.value)">
      <input inputmode="decimal" placeholder="${U[t.tipo_intensidade]}" value="${c.i ?? ""}" oninput="cdSet(${i},'i',this.value)">
      <button class="x" onclick="cdDel(${i})" aria-label="Remover">✕</button>
    </div>`;
  }).join("") || '<p class="mut" style="margin:0;font-size:13px">Sem cardio registado neste dia.</p>';
}
export function cdSet(i, k, v) { S.cd[i][k] = k == "t" ? +v : num(v); if (k == "t") $("#cd").innerHTML = cdHtml(); calc(); }
export function cdDel(i) { S.cd.splice(i, 1); $("#cd").innerHTML = cdHtml(); calc(); }
export function cdAdd() { S.cd.push({ t: S.tipos[0].id, m: null, i: null }); $("#cd").innerHTML = cdHtml(); calc(); }

// ---- navegação entre dias ----
export function shiftDay(n) { S.date = addDays(S.date, n); return todayPage(); }
export function setDate(v) { S.date = v || today(); return todayPage(); }

// ---- página ----
export async function todayPage() {
  const dt = S.date, dieta = S.dietas.filter((x) => x.data_inicio <= dt).pop();
  S.dieta = dieta;
  const mn = dieta ? Math.floor(diff(dt, dieta.data_inicio) / 30) + 1 : 0;
  const head = `<div class="header-row">
    <h1>Hoje</h1>
    ${dieta ? `<span class="badge">${dieta.tipo} · M${mn} (${sg(dieta.ajuste_kcal)})</span>` : ""}
  </div>
  <div class="date-nav">
    <button class="sec" onclick="shiftDay(-1)">‹</button>
    <input type="date" value="${dt}" onchange="setDate(this.value)">
    <button class="sec" onclick="shiftDay(1)">›</button>
  </div>`;

  if (!dieta) return shell(head + '<div class="card mut">Este dia é anterior ao início da tua primeira dieta.</div>');

  const [d, lastPeso] = await Promise.all([getDay(S.user.id, dt), getLatestWeight(S.user.id, dt)]);
  S.lastPeso = lastPeso;
  S.cd = (d?.dia_cardio || []).map((c) => ({ t: c.cardio_tipo_id, m: c.minutos, i: c.intensidade }));
  const v = (x) => x ?? "";

  shell(head + `
    <div class="card">
      <div class="card-title">Registo Diário</div>
      <div class="grid-2">
        <div>
          <label>Peso (kg)</label>
          <input id="peso" inputmode="decimal" placeholder="${S.lastPeso ? String(S.lastPeso).replace(".", ",") : "ex.: 70,4"}" value="${d?.peso_kg != null ? String(d.peso_kg).replace(".", ",") : ""}" oninput="calc()">
        </div>
        <div>
          <label>Kcal ingeridas</label>
          <input id="kc" inputmode="numeric" placeholder="ex.: 2450" value="${v(d?.kcal_ingeridas)}" oninput="calc()">
        </div>
        <div>
          <label>Passos</label>
          <input id="ps" inputmode="numeric" placeholder="ex.: 10000" value="${v(d?.passos)}" oninput="calc()">
        </div>
        <div>
          <label>Musculação (min)</label>
          <input id="tr" inputmode="numeric" placeholder="ex.: 60" value="${d?.treino_minutos || ""}" oninput="calc()">
        </div>
      </div>
      <label class="sw">
        <span>Refeição livre neste dia</span>
        <input type="checkbox" id="rl" ${d?.ref_livre ? "checked" : ""}>
      </label>
    </div>

    <div class="card">
      <div class="card-title">Cardio</div>
      <div id="cd">${cdHtml()}</div>
      <button class="sec" onclick="cdAdd()" style="margin-top:10px">+ Adicionar cardio</button>
    </div>

    <div class="card" id="res"></div>
    <button onclick="saveToday()">Guardar dia</button>
    <div class="err" id="e"></div>
  `);
  calc();
}

// ---- balanço energético (recalcula a cada alteração) ----
export function calc() {
  const peso = num($("#peso").value) || S.lastPeso, el = $("#res");
  S.out = null;
  if (!peso) { el.innerHTML = '<p class="mut" style="margin:0;text-align:center">Insere o peso para calcular a meta calórica.</p>'; return; }
  const r = calcMeta(peso, S.perfil, S.dieta, num($("#ps").value), num($("#tr").value), S.cd, S.tipos);
  const kc = num($("#kc").value) || 0, left = r.meta - kc;
  S.out = { meta: Math.round(r.meta) };
  const pct = r.meta > 0 ? Math.min(100, Math.max(0, (kc / r.meta) * 100)) : 0;
  const barColor = left >= 0 ? "var(--ac-2)" : "var(--r)";

  const L = (a, b) => `<div class="ln"><span class="mut">${a}</span><span style="font-weight:600">${b}</span></div>`;
  el.innerHTML = `<div class="card-title">Balanço Energético</div>`
    + L("Metabolismo Basal", fmt(r.bmr))
    + L("Bónus base", sg(r.bonus))
    + L("Ajuste da fase", sg(r.aj))
    + L("Passos (NEAT)", sg(r.pas))
    + L("Cardio", sg(r.card))
    + L("Musculação", sg(r.tr))
    + `<div class="ln" style="margin-top:4px;padding-top:10px;border-top:1px dashed var(--ln)"><b>Meta do dia</b><b style="color:var(--ac-2)">${fmt(r.meta)} kcal</b></div>
    <div class="hero-stat">
      <div class="mut" style="font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em">${left >= 0 ? "Ainda podes comer" : "Passaste a meta em"}</div>
      <div class="big ${left >= 0 ? "g" : "r"}">${fmt(Math.abs(left))} <span style="font-size:16px;font-weight:600">kcal</span></div>
      ${kc > 0 ? `<div class="pbar"><div class="pbar-fill" style="width:${pct}%;background:${barColor}"></div></div>` : ""}
    </div>`;
}

// ---- guardar ----
export async function saveToday() {
  calc();
  const peso = num($("#peso").value), dieta = S.dieta;
  const row = {
    user_id: S.user.id, dieta_id: dieta.id, data: S.date, peso_kg: peso,
    kcal_ingeridas: num($("#kc").value), passos: num($("#ps").value),
    treino_minutos: num($("#tr").value) || 0, ref_livre: $("#rl").checked,
    meta_kcal: S.out?.meta ?? null
  };
  const w = peso || S.lastPeso;
  const cardioRows = S.cd.filter((c) => c.m > 0 && c.i > 0).map((c) => ({
    cardio_tipo_id: c.t, minutos: Math.round(c.m), intensidade: c.i,
    kcal_estimadas: w ? Math.round(cardioKcal(c, w, S.tipos)) : null
  }));
  const { error } = await saveDay(row, cardioRows);
  if (error) return ($("#e").textContent = error.message);
  $("#e").style.color = "var(--g)";
  $("#e").textContent = "Dia guardado com sucesso ✓";
  setTimeout(() => { const e = $("#e"); if (e) { e.textContent = ""; e.style.color = "var(--r)"; } }, 2200);
}
