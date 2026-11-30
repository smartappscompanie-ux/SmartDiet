import { S, nav } from "./state.js";
import { getSession, onAuthChange } from "./services/authService.js";
import { getProfile } from "./services/profileService.js";
import { getDiets } from "./services/dietService.js";
import { getCardioTypes } from "./services/dayService.js";
import { loginPage, loginGoogle } from "./pages/login.js";
import { onboardingPage, saveOnboarding, toggleManual } from "./pages/onboarding.js";
import { newDietPage, saveDiet, setAdjust } from "./pages/diet.js";
import { todayPage, shiftDay, setDate, calc, cdSet, cdDel, cdAdd, saveToday } from "./pages/today.js";
import { historyPage, setMonth, toggleRef } from "./pages/history.js";
import { profilePage, saveProfile, logout, exportCsv } from "./pages/profile.js";

// Separadores da barra de navegação
const tabs = { hoje: todayPage, mes: historyPage, perfil: profilePage };

function go(tab) {
  S.tab = tab;
  return tabs[tab]();
}

async function init() {
  const session = await getSession();
  if (!session) return loginPage();
  S.user = session.user;

  const [perfil, tipos, dietas] = await Promise.all([
    getProfile(S.user.id), getCardioTypes(), getDiets(S.user.id)
  ]);
  S.perfil = perfil;
  S.tipos = tipos;
  S.dietas = dietas;

  if (!S.perfil) return onboardingPage();
  if (!S.dietas.length) return newDietPage();
  return go(S.tab);
}

nav.init = init;
nav.go = go;

// O HTML gerado usa onclick="..." — por isso estas funções têm de ser globais.
Object.assign(window, {
  go, loginGoogle, saveOnboarding, toggleManual, newDietPage, saveDiet, setAdjust,
  shiftDay, setDate, calc, cdSet, cdDel, cdAdd, saveToday,
  setMonth, toggleRef, saveProfile, logout, exportCsv
});

onAuthChange((event) => {
  if (event == "SIGNED_IN" && !S.user) init();
});

init();
