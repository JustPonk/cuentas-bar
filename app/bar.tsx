"use client";

import { useEffect, useRef, useState } from "react";
import {
  CATEGORIES, money, newId, parsePrice, total,
  type Account, type Category, type Method, type Product, type State,
} from "./store";
import { useCloud } from "./cloud";
import { CloudButton, CloudSheet } from "./cloud-sheet";
import { Icon, ProductIcon } from "./icons";

type View = "cuentas" | "cobradas" | "carta";
const METHOD_NAME: Record<Method, string> = { yape: "Yape", tarjeta: "Tarjeta" };

/** Color fijo por cuenta, para reconocer a cada persona de un vistazo. */
const hue = (id: string) => [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
function Avatar({ account }: { account: Account }) {
  const words = account.name.trim().split(/\s+/);
  const text = words.length > 1 ? words[0][0] + words[words.length - 1][0] : words[0].slice(0, 2) || "?";
  return <i className="avatar" style={{ "--hue": hue(account.id) } as React.CSSProperties} aria-hidden="true">{text}</i>;
}

export default function Bar() {
  const cloud = useCloud();
  const { state, setState, saved } = cloud;
  const [view, setView] = useState<View>("cuentas");
  const [sheet, setSheet] = useState(false);

  // Guarda la app para que vuelva a abrir aunque se vaya la señal.
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    (async () => {
      await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const files = performance
        .getEntriesByType("resource")
        .map((r) => r.name)
        .filter((url) => url.startsWith(location.origin + "/_next/static/"));
      const cache = await caches.open("cuentas-bar");
      await Promise.allSettled(["/", ...new Set(files)].map((url) => cache.add(url)));
    })().catch(() => {});
  }, []);

  const open = state.accounts.filter((a) => !a.paidAt);
  const paid = state.accounts.filter((a) => a.paidAt).sort((a, b) => b.paidAt! - a.paidAt!);

  const updateAccount = (id: string, change: (a: Account) => Account) =>
    setState((s) => ({ ...s, accounts: s.accounts.map((a) => (a.id === id ? change(a) : a)) }));

  return (
    <div className="app">
      <header className="top">
      <nav className="tabs" aria-label="Secciones">
        {([["cuentas", "Cuentas", open.length], ["cobradas", "Cobradas", paid.length], ["carta", "Carta", 0]] as const).map(
          ([id, label, count]) => (
            <button key={id} aria-current={view === id ? "page" : undefined} onClick={() => setView(id)}>
              {label}{count > 0 && <span className="count">{count}</span>}
            </button>
          ),
        )}
      </nav>
      <CloudButton status={cloud.status} onClick={() => setSheet(true)} />
      </header>
      {sheet && <CloudSheet cloud={cloud} onClose={() => setSheet(false)} />}
      {!saved && <p className="warning" role="alert">Este navegador no está guardando los datos. No uses modo incógnito.</p>}
      {view === "cuentas" && <Accounts state={state} open={open} setState={setState} updateAccount={updateAccount} />}
      {view === "cobradas" && (
        <Paid
          accounts={paid}
          onReopen={(id) => {
            updateAccount(id, (a) => ({ ...a, paidAt: null }));
            setState((s) => ({ ...s, selected: id }));
            setView("cuentas");
          }}
          onClear={() => setState((s) => ({
            ...s,
            accounts: s.accounts.filter((a) => !a.paidAt),
            counter: s.accounts.some((a) => !a.paidAt) ? s.counter : 0,
          }))}
        />
      )}
      {view === "carta" && <Menu state={state} setState={setState} />}
    </div>
  );
}

type SetState = React.Dispatch<React.SetStateAction<State>>;

function Accounts({ state, open, setState, updateAccount }: {
  state: State;
  open: Account[];
  setState: SetState;
  updateAccount: (id: string, change: (a: Account) => Account) => void;
}) {
  const [detail, setDetail] = useState(false);
  const strip = useRef<HTMLDivElement>(null);
  const current = open.find((a) => a.id === state.selected) ?? open[0];
  const currentId = current?.id;

  useEffect(() => {
    strip.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [currentId]);

  const addPerson = () => {
    const id = newId();
    setDetail(false);
    setState((s) => ({
      ...s,
      counter: s.counter + 1,
      selected: id,
      accounts: [...s.accounts, { id, name: `Persona ${s.counter + 1}`, lines: [], method: null, paidAt: null }],
    }));
  };

  const add = (p: { id: string; name: string; price: number }) =>
    updateAccount(current.id, (a) => ({
      ...a,
      lines: a.lines.some((l) => l.id === p.id)
        ? a.lines.map((l) => (l.id === p.id ? { ...l, qty: l.qty + 1 } : l))
        : [...a.lines, { id: p.id, name: p.name, price: p.price, qty: 1 }],
    }));

  const remove = (productId: string) =>
    updateAccount(current.id, (a) => ({
      ...a,
      lines: a.lines.map((l) => (l.id === productId ? { ...l, qty: l.qty - 1 } : l)).filter((l) => l.qty > 0),
    }));

  if (!current) {
    return (
      <main className="empty">
        <Toast />
        <h1>No hay cuentas abiertas</h1>
        <p>Agrega una persona y toca lo que va pidiendo.</p>
        <button className="primary" onClick={addPerson}>Agregar persona</button>
      </main>
    );
  }

  const sum = total(current);
  return (
    <>
      <div className="people">
        <button className="add-person" onClick={addPerson} aria-label="Agregar persona"><Icon name="plus" /></button>
        <div className="strip" ref={strip}>
          {open.map((a) => (
            <button
              key={a.id}
              className="person"
              aria-pressed={a.id === current.id}
              onClick={() => { setDetail(false); setState((s) => ({ ...s, selected: a.id })); }}
            >
              <Avatar account={a} />
              <span>{a.name || "Sin nombre"}<b>{money(total(a))}</b></span>
            </button>
          ))}
        </div>
      </div>

      <main className="scroll">
        <div className="who">
          <label>
          <input
            key={current.id}
            aria-label="Nombre de la persona"
            value={current.name}
            maxLength={30}
            autoComplete="off"
            enterKeyHint="done"
            onFocus={(e) => e.target.select()}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            onChange={(e) => updateAccount(current.id, (a) => ({ ...a, name: e.target.value }))}
          />
          <Icon name="pencil" />
          </label>
          <button
            className="round"
            aria-label="Borrar esta cuenta"
            onClick={() => {
              if (sum > 0 && !confirm(`¿Borrar la cuenta de ${current.name || "esta persona"} (${money(sum)})?`)) return;
              setState((s) => ({ ...s, accounts: s.accounts.filter((a) => a.id !== current.id) }));
            }}
          >
            <Icon name="trash" />
          </button>
        </div>
        <div className="jump">
          {CATEGORIES.filter((c) => state.menu.some((p) => p.category === c)).map((c) => (
            <button key={c} onClick={() => document.getElementById(c)?.scrollIntoView({ block: "start" })}>{c}</button>
          ))}
        </div>
        {CATEGORIES.map((category) => {
          const products = state.menu.filter((p) => p.category === category && p.name.trim());
          return products.length > 0 && (
            <section key={category} id={category}>
              <h2>{category}</h2>
              <div className="grid">
                {products.map((p) => {
                  const qty = current.lines.find((l) => l.id === p.id)?.qty ?? 0;
                  return (
                    <div key={p.id} className={qty ? "product has" : "product"}>
                      <button className="add" onClick={() => add(p)} aria-label={`Agregar ${p.name}, ${money(p.price)}`}>
                        <ProductIcon name={p.name} category={p.category} />
                        <span>{p.name}</span>
                        <small>{money(p.price)}</small>
                      </button>
                      {qty > 0 && (
                        <button className="minus" onClick={() => remove(p.id)} aria-label={`Quitar un ${p.name}`}>
                          <Icon name="minus" /><b key={qty}>{qty}</b>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </main>

      <footer className="pay">
        {detail && current.lines.length > 0 && (
          <ul className="detail">
            {current.lines.map((l) => (
              <li key={l.id}>
                <span>{l.qty} × {l.name}</span>
                <b>{money(l.price * l.qty)}</b>
                <button onClick={() => remove(l.id)} aria-label={`Quitar un ${l.name}`}><Icon name="minus" /></button>
              </li>
            ))}
          </ul>
        )}
        <div className="pay-row">
          <button className="total" onClick={() => setDetail(!detail)} aria-expanded={detail} disabled={!current.lines.length}>
            <small>{detail ? "Ocultar detalle" : "Ver detalle"}<Icon name="chevron" /></small>
            <b>{money(sum)}</b>
          </button>
          {(["yape", "tarjeta"] as const).map((m) => (
            <button
              key={m}
              className={`method ${m}`}
              aria-pressed={current.method === m}
              onClick={() => updateAccount(current.id, (a) => ({ ...a, method: a.method === m ? null : m }))}
            >
              {current.method === m && <Icon name="check" />}{METHOD_NAME[m]}
            </button>
          ))}
        </div>
        <button
          className="primary"
          disabled={!current.method || !current.lines.length}
          onClick={() => {
            setDetail(false);
            updateAccount(current.id, (a) => ({ ...a, paidAt: Date.now() }));
          }}
        >
          {!current.lines.length ? "Toca un producto para agregarlo"
            : current.method ? `Marcar como cobrado con ${METHOD_NAME[current.method]}`
            : "Elige Yape o tarjeta"}
        </button>
      </footer>
    </>
  );
}

function Toast() {
  return (
    <div className="toast">
      <ProductIcon name="Mojito" category="Tragos" />
      <ProductIcon name="Pisco sour" category="Tragos" />
      <ProductIcon name="Whisky" category="Tragos" />
    </div>
  );
}

function Paid({ accounts, onReopen, onClear }: {
  accounts: Account[];
  onReopen: (id: string) => void;
  onClear: () => void;
}) {
  const by = (m: Method) => accounts.filter((a) => a.method === m).reduce((s, a) => s + total(a), 0);
  if (!accounts.length) {
    return (
      <main className="empty">
        <Toast />
        <h1>Todavía no cobras ninguna cuenta</h1>
        <p>Aquí verás cuánto entró por Yape y cuánto con tarjeta.</p>
      </main>
    );
  }
  return (
    <main className="scroll">
      <dl className="summary">
        <div className="all"><dt>Total cobrado</dt><dd>{money(by("yape") + by("tarjeta"))}</dd></div>
        <div className="split" aria-hidden="true">
          {by("yape") > 0 && <i className="yape" style={{ flexGrow: by("yape") }} />}
          {by("tarjeta") > 0 && <i className="tarjeta" style={{ flexGrow: by("tarjeta") }} />}
        </div>
        <div><dt className="dot yape">Yape</dt><dd>{money(by("yape"))}</dd></div>
        <div><dt className="dot tarjeta">Tarjeta</dt><dd>{money(by("tarjeta"))}</dd></div>
      </dl>
      {accounts.map((a) => (
        <details key={a.id} className="paid">
          <summary>
            <Avatar account={a} />
            <span>{a.name || "Sin nombre"}<em className={`dot ${a.method}`}>{METHOD_NAME[a.method!]}</em></span>
            <b>{money(total(a))}</b>
          </summary>
          <ul>
            {a.lines.map((l) => <li key={l.id}><span>{l.qty} × {l.name}</span><b>{money(l.price * l.qty)}</b></li>)}
          </ul>
          <button className="text-button" onClick={() => onReopen(a.id)}>Volver a abrir la cuenta</button>
        </details>
      ))}
      <button
        className="text-button clear"
        onClick={() => confirm("¿Borrar todas las cuentas cobradas? No se pueden recuperar.") && onClear()}
      >
        Borrar cobradas y empezar otro día
      </button>
    </main>
  );
}

function Menu({ state, setState }: { state: State; setState: SetState }) {
  // Un cambio en la carta también corrige las cuentas abiertas; las cobradas no se tocan.
  const edit = (id: string, change: Partial<Pick<Product, "name" | "price">>) =>
    setState((s) => ({
      ...s,
      menu: s.menu.map((p) => (p.id === id ? { ...p, ...change } : p)),
      accounts: s.accounts.map((a) =>
        a.paidAt ? a : { ...a, lines: a.lines.map((l) => (l.id === id ? { ...l, ...change } : l)) }),
    }));

  return (
    <main className="scroll">
      <p className="hint">Cambia nombres y precios. Se guarda solo.</p>
      {CATEGORIES.map((category) => (
        <section key={category}>
          <h2>{category}</h2>
          {state.menu.filter((p) => p.category === category).map((p) => (
            <div className="edit" key={p.id}>
              <ProductIcon name={p.name} category={p.category} />
              <input key={p.name} aria-label="Nombre del producto" defaultValue={p.name} maxLength={30} autoComplete="off"
                onBlur={(e) => {
                  const name = e.target.value.trim();
                  if (name) edit(p.id, { name });
                  else e.target.value = p.name;
                }} />
              <PriceInput key={p.price} label={`Precio de ${p.name}`} value={p.price} onSave={(price) => edit(p.id, { price })} />
              <button aria-label={`Eliminar ${p.name}`}
                onClick={() => confirm(`¿Quitar ${p.name} de la carta?`) &&
                  setState((s) => ({ ...s, menu: s.menu.filter((x) => x.id !== p.id) }))}><Icon name="trash" /></button>
            </div>
          ))}
          <NewProduct category={category}
            onAdd={(name, price) => setState((s) => ({ ...s, menu: [...s.menu, { id: newId(), name, price, category }] }))} />
        </section>
      ))}
    </main>
  );
}

function PriceInput({ label, value, onSave }: { label: string; value: number; onSave: (cents: number) => void }) {
  return (
    <input className="price" aria-label={label} inputMode="decimal" defaultValue={(value / 100).toFixed(2)}
      onFocus={(e) => e.target.select()}
      onBlur={(e) => {
        const price = parsePrice(e.target.value);
        if (price !== null) onSave(price);
        e.target.value = ((price ?? value) / 100).toFixed(2);
      }} />
  );
}

function NewProduct({ category, onAdd }: { category: Category; onAdd: (name: string, price: number) => void }) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const cents = parsePrice(price);
  return (
    <form className="edit new" onSubmit={(e) => {
      e.preventDefault();
      if (!name.trim() || cents === null) return;
      onAdd(name.trim(), cents);
      setName("");
      setPrice("");
    }}>
      <input aria-label={`Nuevo producto en ${category}`} placeholder="Nuevo producto" value={name} maxLength={30}
        autoComplete="off" onChange={(e) => setName(e.target.value)} />
      <input className="price" aria-label="Precio del nuevo producto" placeholder="0.00" inputMode="decimal"
        value={price} onChange={(e) => setPrice(e.target.value)} />
      <button aria-label="Agregar a la carta" disabled={!name.trim() || cents === null}><Icon name="plus" /></button>
    </form>
  );
}
