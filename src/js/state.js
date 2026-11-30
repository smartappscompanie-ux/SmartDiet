// Estado partilhado da app (um único objeto, como no index original).
import { today } from "./utils/dates.js";

export const S = { tab: "hoje", date: today(), cd: [], dietas: [], tipos: [] };

// Ponte para evitar imports circulares: o main.js preenche nav.init e nav.go.
export const nav = {};
