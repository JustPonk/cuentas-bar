import { exampleMenu, type Account, type Line, type Product, type State } from "./store";

/**
 * Cada cuenta ("a:id") y cada producto ("m:id") es una fila en la nube.
 * `bases` recuerda lo último que se vio de cada fila: lo que difiere de ahí está por subir,
 * y si otro dispositivo también la cambió, se combinan ambos cambios.
 */
type Base = { v: string | null; rev: number };
type Sent = { op: string; v: string | null };
export type Sync = { user: string | null; rev: number; bases: Record<string, Base>; sent: Record<string, Sent[]> };
export type Change = { id: string; base: number; op: string; data: unknown };
export type Row = { id: string; data: unknown; rev: number; op: string };

/** La carta de ejemplo cuenta como ya vista: así un dispositivo nuevo no pisa los precios reales. */
export function emptySync(): Sync {
  const bases: Sync["bases"] = {};
  for (const p of exampleMenu()) bases["m:" + p.id] = { v: pack("m:", p), rev: 0 };
  return { user: null, rev: 0, bases, sent: {} };
}

/** Texto con orden fijo de campos, para poder comparar (la base de datos los reordena). */
function pack(key: string, item: unknown): string {
  if (key.startsWith("a:")) {
    const a = item as Account;
    return JSON.stringify({
      name: a.name,
      lines: a.lines.map((l) => ({ id: l.id, name: l.name, price: l.price, qty: l.qty })),
      method: a.method,
      paidAt: a.paidAt,
    });
  }
  const p = item as Product;
  return JSON.stringify({ name: p.name, price: p.price, category: p.category });
}

function localValues(state: State) {
  const values = new Map<string, string>();
  for (const a of state.accounts) values.set("a:" + a.id, pack("a:", a));
  for (const p of state.menu) values.set("m:" + p.id, pack("m:", p));
  return values;
}

function dirty(state: State): [string, string | null][] {
  const values = localValues(state);
  const keys = new Set([...values.keys(), ...Object.keys(state.sync.bases)]);
  return [...keys]
    .map((key): [string, string | null] => [key, values.get(key) ?? null])
    .filter(([key, v]) => v !== (state.sync.bases[key]?.v ?? null));
}

export const pendingCount = (state: State) => dirty(state).length;

/** Prepara el envío. Los `op` se guardan antes de enviar por si la respuesta se pierde. */
export function prepare(state: State, newOp: () => string): { state: State; changes: Change[] } {
  const sent = { ...state.sync.sent };
  const changes = dirty(state).map(([id, v]) => {
    const op = newOp();
    sent[id] = [...(sent[id] ?? []), { op, v }].slice(-20);
    return { id, base: state.sync.bases[id]?.rev ?? 0, op, data: v === null ? null : JSON.parse(v) };
  });
  return { state: { ...state, sync: { ...state.sync, sent } }, changes };
}

const pick = <T,>(base: T | undefined, mine: T, theirs: T) => (mine === base ? theirs : mine);

function mergeLines(base: Line[], mine: Line[], theirs: Line[]): Line[] {
  const ids = [...new Set([...theirs, ...mine].map((l) => l.id))];
  return ids.flatMap((id) => {
    const [b, m, t] = [base, mine, theirs].map((lines) => lines.find((l) => l.id === id));
    // Se suma lo que agregó o quitó cada dispositivo.
    const qty = (t?.qty ?? 0) + (m?.qty ?? 0) - (b?.qty ?? 0);
    if (qty <= 0) return [];
    const one = m ?? t!;
    const two = t ?? m!;
    return [{ id, name: pick(b?.name, one.name, two.name), price: pick(b?.price, one.price, two.price), qty }];
  });
}

function merge(key: string, base: string | null, mine: string | null, theirs: string | null): string | null {
  if (mine === base) return theirs;
  // Uno borró y el otro modificó: se conserva la cuenta, nunca se pierde un pedido.
  if (mine === null || theirs === null) return mine ?? theirs;
  const [b, m, t] = [base === null ? null : JSON.parse(base), JSON.parse(mine), JSON.parse(theirs)];
  if (key.startsWith("m:")) {
    return pack(key, {
      name: pick(b?.name, m.name, t.name), price: pick(b?.price, m.price, t.price), category: t.category,
    });
  }
  const lines = mergeLines(b?.lines ?? [], m.lines, t.lines);
  let paidAt = pick(b?.paidAt, m.paidAt, t.paidAt);
  // Si se cobró en un dispositivo mientras en otro se agregaba algo, vuelve a abrirse para revisarla.
  if (paidAt && JSON.stringify(lines) !== JSON.stringify((m.paidAt ? m : t).lines)) paidAt = null;
  return pack(key, { name: pick(b?.name, m.name, t.name), lines, method: pick(b?.method, m.method, t.method), paidAt });
}

export function applyRows(state: State, rows: Row[], rev: number): State {
  const values = localValues(state);
  const bases = { ...state.sync.bases };
  for (const row of rows) {
    const theirs = row.data === null ? null : pack(row.id, row.data);
    const own = state.sync.sent[row.id]?.find((s) => s.op === row.op);
    const base = own ? own.v : bases[row.id]?.v ?? null;
    const result = merge(row.id, base, values.get(row.id) ?? null, theirs);
    if (result === null) values.delete(row.id);
    else values.set(row.id, result);
    bases[row.id] = { v: theirs, rev: row.rev };
  }

  const read = <T extends { id: string }>(prefix: string, current: T[]): T[] => {
    const before = new Map(current.map((item) => [item.id, item]));
    const all = [...values].filter(([k]) => k.startsWith(prefix)).map(([k, v]) => {
      const id = k.slice(2);
      const old = before.get(id);
      return old && pack(prefix, old) === v ? old : ({ id, ...JSON.parse(v) } as T);
    });
    // Los que ya estaban mantienen su lugar; los nuevos van al final.
    const place = new Map(current.map((item, i) => [item.id, i]));
    return all.sort((x, y) =>
      (place.get(x.id) ?? Infinity) === (place.get(y.id) ?? Infinity)
        ? (x.id < y.id ? -1 : 1)
        : (place.get(x.id) ?? Infinity) - (place.get(y.id) ?? Infinity));
  };
  const accounts = read<Account>("a:", state.accounts);
  const numbers = accounts.map((a) => Number(/^Persona (\d+)$/.exec(a.name)?.[1] ?? 0));
  return {
    ...state,
    accounts,
    menu: read<Product>("m:", state.menu),
    counter: Math.max(state.counter, ...numbers),
    sync: { ...state.sync, rev: Math.max(state.sync.rev, rev), bases, sent: {} },
  };
}
