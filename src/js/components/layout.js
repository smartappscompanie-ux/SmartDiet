import { S } from "../state.js";

export const $ = (s) => document.querySelector(s);

export const ICONS = {
  hoje: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>',
  mes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="3"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
  perfil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>'
};

// Página com barra de navegação em baixo
export function shell(inner) {
  $("#app").innerHTML = `<main>${inner}</main><nav>${[["hoje", "Hoje"], ["mes", "Mês"], ["perfil", "Perfil"]].map(([k, l]) =>
    `<button class="${S.tab == k ? "on" : ""}" onclick="go('${k}')">${ICONS[k]}<span>${l}</span></button>`
  ).join("")}</nav>`;
}

// Página sem navegação (login, onboarding, nova dieta)
export function plain(inner) {
  $("#app").innerHTML = `<main>${inner}</main>`;
}
