import { emptySync, type Sync } from "./sync";

export type Method = "yape" | "tarjeta";
export type Category = "Tragos" | "Cervezas" | "Sin alcohol" | "Snacks";
export const CATEGORIES: Category[] = ["Tragos", "Cervezas", "Sin alcohol", "Snacks"];

/** Los precios se guardan en céntimos para no arrastrar errores de decimales. */
export type Product = { id: string; name: string; price: number; category: Category };
export type Line = { id: string; name: string; price: number; qty: number };
export type Account = {
  id: string;
  name: string;
  lines: Line[];
  method: Method | null;
  paidAt: number | null;
};
export type State = {
  menu: Product[];
  accounts: Account[];
  selected: string | null;
  counter: number;
  sync: Sync;
};

const KEY = "cuentas-bar-v1";

const example: [Category, string, number][] = [
  ["Tragos", "Pisco sour", 2200],
  ["Tragos", "Chilcano", 2000],
  ["Tragos", "Mojito", 2200],
  ["Tragos", "Cuba libre", 1800],
  ["Tragos", "Gin tonic", 2500],
  ["Tragos", "Margarita", 2400],
  ["Tragos", "Piña colada", 2200],
  ["Tragos", "Whisky", 2800],
  ["Cervezas", "Pilsen", 1000],
  ["Cervezas", "Cusqueña", 1200],
  ["Cervezas", "Corona", 1400],
  ["Sin alcohol", "Agua", 500],
  ["Sin alcohol", "Gaseosa", 600],
  ["Sin alcohol", "Limonada", 900],
  ["Snacks", "Papas fritas", 1200],
  ["Snacks", "Tequeños", 1800],
  ["Snacks", "Alitas", 2600],
  ["Snacks", "Nachos", 2000],
  ["Snacks", "Canchita", 500],
  ["Snacks", "Piqueo", 3500],
];

export const exampleMenu = (): Product[] =>
  example.map(([category, name, price], i) => ({ id: `p${i + 1}`, name, price, category }));

export function initialState(): State {
  return {
    menu: exampleMenu(),
    accounts: [],
    selected: null,
    counter: 0,
    sync: emptySync(),
  };
}

export function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (Array.isArray(data?.menu) && Array.isArray(data?.accounts)) return { ...data, sync: data.sync ?? emptySync() };
    }
  } catch {
    // Datos ilegibles o almacenamiento bloqueado: se empieza de cero.
  }
  return initialState();
}

/** Devuelve false si el navegador no dejó guardar. */
export function save(state: State): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const total = (a: Account) => a.lines.reduce((sum, l) => sum + l.price * l.qty, 0);
export const money = (cents: number) => `S/ ${(cents / 100).toFixed(2)}`;

export function parsePrice(text: string): number | null {
  const clean = text.trim().replace(",", ".");
  return /^\d+(\.\d{0,2})?$/.test(clean) ? Math.round(parseFloat(clean) * 100) : null;
}
