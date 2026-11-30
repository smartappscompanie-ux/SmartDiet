import { S } from "../state.js";
import { shell } from "../components/layout.js";
import { fmt, sg, sg2 } from "../utils/format.js";
import { today, addDays, diff } from "../utils/dates.js";
import { avg } from "../utils/calculations.js";
import { getMonthDays } from "../services/historyService.js";

export function setMonth(v) { S.m = +v; return historyPage(); }
export function toggleRef(checked) { S.incRef = checked; return historyPage(); }

export async function historyPage() {
  const d = S.dietas[S.dietas.length - 1], n = Math.floor(diff(today(), d.data_inicio) / 30) + 1;
  S.m = Math.min(Math.max(S.m || n, 1), Math.max(n, 1));
  const a = addDays(d.data_inicio, (S.m - 1) * 30), b = addDays(d.data_inicio, S.m * 30 - 1);
  const all = await getMonthDays(S.user.id, d.id, a, b);
  const ok = all.filter((x) => x.kcal_ingeridas != null && x.meta_kcal != null && (S.incRef || !x.ref_livre));
  const ai = avg(ok.map((x) => x.kcal_ingeridas)), am = avg(ok.map((x) => x.meta_kcal)), df = ai != null ? ai - am : null;
  const cls = df == null ? "" : df <= 50 ? "g" : df <= 100 ? "y" : "r";
  let msg = "";
  if (df != null) {
    msg = df > 100 ? "Acima da meta média." : df > 50 ? "Ligeiramente acima da meta." : df < -200 ? "Muito abaixo da meta: estás a comer menos do que precisas." : "Dentro da meta estipulada.";
  }
  const wk = [0, 1, 2, 3, 4].map((w) => {
    const x = all.filter((y) => y.peso_kg != null && y.data >= addDays(a, w * 7) && y.data <= addDays(a, w * 7 + 6)).map((y) => +y.peso_kg);
    return { w: w + 1, v: avg(x) };
  }).filter((x) => x.v != null);
  const opts = Array.from({ length: n }, (_, i) => `<option value="${i + 1}" ${i + 1 == S.m ? "selected" : ""}>Mês ${i + 1}</option>`).join("");

  shell(`
    <div class="header-row">
      <h1>Resumo</h1>
      <span class="badge">${d.tipo} · ${sg(d.ajuste_kcal)} kcal</span>
    </div>
    <select onchange="setMonth(this.value)" style="margin-bottom:14px">${opts}</select>

    ${df == null
      ? '<div class="card mut" style="text-align:center">Ainda sem dias com ingestão registada neste período.</div>'
      : `<div class="card" style="text-align:center">
          <div class="mut" style="font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em">Média de ingestão</div>
          <div class="big">${fmt(ai)} <span style="font-size:16px;font-weight:600">kcal</span></div>
          <div class="mut" style="font-size:13px">Meta média: ${fmt(am)} kcal</div>
          <div class="hero-stat">
            <div class="mut" style="font-size:12px">Desvio médio diário</div>
            <div class="big ${cls}">${sg(df)} <span style="font-size:16px;font-weight:600">kcal</span></div>
            <div class="${df < -200 ? "b" : cls}" style="font-size:13px;font-weight:600">${msg}</div>
          </div>
        </div>`
    }

    <div class="card">
      <div class="card-title">Métricas de Atividade</div>
      <div class="ln"><span class="mut">Dias contabilizados</span><b>${ok.length}</b></div>
      <div class="ln"><span class="mut">Média de passos</span><b>${ok.length ? fmt(avg(ok.map((x) => x.passos || 0))) : "—"}</b></div>
      <div class="ln"><span class="mut">Média de treino</span><b>${ok.length ? fmt(avg(ok.map((x) => x.treino_minutos || 0))) + " min" : "—"}</b></div>
      <label class="sw">
        <span>Incluir dias de refeição livre</span>
        <input type="checkbox" ${S.incRef ? "checked" : ""} onchange="toggleRef(this.checked)">
      </label>
    </div>

    <div class="card">
      <div class="card-title">Evolução de Peso (Média Semanal)</div>
      ${wk.length ? wk.map((x, i) => `
        <div class="ln">
          <span class="mut">Semana ${x.w}</span>
          <span><b>${x.v.toFixed(1).replace(".", ",")} kg</b> ${i ? `<span class="mut" style="font-size:13px">(${sg2(x.v - wk[i - 1].v)})</span>` : ""}</span>
        </div>`).join("") : '<span class="mut" style="font-size:13px">Sem pesos registados neste mês.</span>'}
    </div>
  `);
}
