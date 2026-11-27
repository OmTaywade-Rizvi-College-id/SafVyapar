"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { T, LOCALE } from "@/lib/i18n";
import { calc } from "@/lib/calc";

const ds = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const today = () => ds(new Date());
const money = (n) => "₹" + (Math.round(n * 100) / 100).toLocaleString("en-IN");
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const blank = { date: "", person: "", item: "", qty: "", price: "", cash: "", gpay: "", xName: "", xQty: "", cost: "", xCost: "", ret: "", isPublic: false };

export default function App({ owner, initial }) {
  const [entries, setEntries] = useState(initial);
  const [lang, setLang] = useState("en");
  const [tab, setTab] = useState("cards");
  const [per, setPer] = useState("p7");
  const [flt, setFlt] = useState("all");
  const [openItem, setOpenItem] = useState(null);
  const [sheet, setSheet] = useState(null); // null | {id?, form}
  const [fresh, setFresh] = useState(null);
  const [login, setLogin] = useState(false);
  const root = useRef(null);
  const t = (k) => T[lang][k] || k;
  const loc = LOCALE[lang];
  const dn = (k) => new Date(k + "T00:00:00").toLocaleDateString(loc, { weekday: "long", day: "numeric", month: "short" });
  const wn = (k) => new Date(k + "T00:00:00").toLocaleDateString(loc, { weekday: "short" });

  useEffect(() => { const l = localStorage.getItem("sv_l"); if (l && T[l]) setLang(l); }, []);
  useEffect(() => { document.documentElement.lang = lang; localStorage.setItem("sv_l", lang); }, [lang]);

  // Public viewers: refresh every 30s so new public cards appear
  useEffect(() => {
    if (owner) return;
    const id = setInterval(async () => { try { setEntries(await (await fetch("/api/entries")).json()); } catch {} }, 30000);
    return () => clearInterval(id);
  }, [owner]);

  const inPer = (d) => {
    if (per === "pa") return true;
    if (per === "p0") return d === today();
    if (per === "p7") { const s = new Date(); s.setDate(s.getDate() - 6); return d >= ds(s); }
    return d.slice(0, 7) === today().slice(0, 7);
  };

  const stats = useMemo(() => {
    let gain = 0, items = 0, cash = 0, gpay = 0, pend = 0;
    if (owner) entries.filter((e) => inPer(e.date)).forEach((e) => {
      const k = calc(e); gain += k.gain; items += k.net + (e.xQty || 0); cash += e.cash || 0; gpay += e.gpay || 0; if (k.rem > 0) pend += k.rem;
    });
    return { gain, items, cash, gpay, pend };
  }, [entries, per, owner]);

  const list = useMemo(() => {
    const l = owner && flt !== "all" ? entries.filter((e) => (flt === "pub") === e.isPublic) : entries;
    const g = {};
    l.forEach((e) => (g[e.date] = g[e.date] || []).push(e));
    return Object.keys(g).sort().reverse().map((d) => [d, g[d].sort((a, b) => b.t - a.t)]);
  }, [entries, flt, owner]);

  // ---- GSAP ----
  // 1) hero earnings count-up
  const bigRef = useRef(null), shown = useRef({ v: 0 });
  useEffect(() => {
    if (!owner || !bigRef.current) return;
    if (reduced()) { bigRef.current.textContent = money(stats.gain); return; }
    const tw = gsap.to(shown.current, { v: stats.gain, duration: 0.9, ease: "power2.out", onUpdate: () => { if (bigRef.current) bigRef.current.textContent = money(shown.current.v); } });
    return () => tw.kill();
  }, [stats.gain, owner, tab]);

  // 2) cards stagger in when the list context changes (tab, filter, language, first load)
  useEffect(() => {
    if (reduced() || !root.current) return;
    const ctx = gsap.context(() => {
      gsap.from(".c, .dh", { y: 18, opacity: 0, duration: 0.45, stagger: 0.05, ease: "power2.out", clearProps: "all" });
      gsap.from(".bars i", { scaleY: 0, duration: 0.7, stagger: 0.06, ease: "back.out(1.4)" });
    }, root);
    return () => ctx.revert();
  }, [tab, flt, lang, per]);

  // 3) pop the card that was just saved
  useEffect(() => {
    if (!fresh || reduced()) return;
    const el = root.current?.querySelector(`[data-id="${fresh}"]`);
    if (el) gsap.fromTo(el, { scale: 0.94, boxShadow: "0 0 0 4px rgba(26,127,78,.5)" }, { scale: 1, boxShadow: "0 0 0 0 rgba(26,127,78,0)", duration: 0.7, ease: "elastic.out(1,.5)" });
    setFresh(null);
  }, [fresh, entries]);

  // 4) sheet slide-up
  useEffect(() => {
    if (!sheet || reduced()) return;
    gsap.fromTo(".sh", { yPercent: 100 }, { yPercent: 0, duration: 0.35, ease: "power3.out" });
    gsap.fromTo(".ov", { opacity: 0 }, { opacity: 1, duration: 0.25 });
  }, [!!sheet]);

  const closeSheet = () => {
    if (reduced()) return setSheet(null);
    gsap.to(".ov", { opacity: 0, duration: 0.2 });
    gsap.to(".sh", { yPercent: 100, duration: 0.25, ease: "power2.in", onComplete: () => setSheet(null) });
  };

  const openSheet = (e) => {
    if (e) setSheet({ id: e.id, form: Object.fromEntries(Object.keys(blank).map((k) => [k, e[k] ?? blank[k]])) });
    else setSheet({ form: { ...blank, date: today() } });
  };

  const saved = (row) => {
    setEntries((p) => [row, ...p.filter((x) => x.id !== row.id)]);
    setFresh(row.id);
    closeSheet();
  };

  // ---- render helpers ----
  const remChip = (r) => r > 0 ? <span className="chip bad">{t("rem")} {money(r)}</span>
    : r === 0 ? <span className="chip ok">{t("clear")}</span>
    : <span className="chip ok">{t("over")} {money(-r)}</span>;

  const Card = ({ e }) => {
    const k = owner ? calc(e) : null;
    const rem = owner ? k.rem : e.rem;
    const net = e.qty - (e.ret || 0);
    return (
      <div className={"c" + (owner ? " tap" : "")} data-id={e.id} onClick={owner ? () => openSheet(e) : undefined}>
        <div className="top"><b>{e.person}</b>{remChip(rem)}</div>
        <div className="it">🛍 {e.item} × <b>{net}</b>{e.ret ? <span className="lk"> ({t("returned")} {e.ret})</span> : null}</div>
        <div className="pay"><div>💵 {t("cash")}<br /><b>{money(e.cash || 0)}</b></div><div>📱 {t("gpay")}<br /><b>{money(e.gpay || 0)}</b></div></div>
        {e.xName && e.xQty ? <div className="xt">➕ {t("extra")}: {e.xName} × {e.xQty}</div> : null}
        {owner && <div className="ow"><span>{e.isPublic ? "🌐 " + t("pub") : "🔒 " + t("priv")} · {t("priceL")} {money(e.price)}</span><span className={k.gain < 0 ? "neg" : "pos"}>{t("gain")} {money(k.gain)}</span></div>}
      </div>
    );
  };

  const History = () => {
    const it = {}, pp = {}, byDay = {};
    const add = (n, d, f, v) => { const o = (it[n] = it[n] || { g: 0, r: 0, x: 0, gain: 0, by: {} }); const b = (o.by[d] = o.by[d] || { g: 0, r: 0, x: 0, gain: 0 }); o[f] += v; b[f] += v; };
    entries.forEach((e) => {
      const k = calc(e);
      add(e.item, e.date, "g", e.qty); add(e.item, e.date, "r", e.ret || 0); add(e.item, e.date, "gain", k.gain);
      if (e.xName && e.xQty) add(e.xName, e.date, "x", e.xQty);
      pp[e.person] = (pp[e.person] || 0) + k.rem; byDay[e.date] = (byDay[e.date] || 0) + k.gain;
    });
    const days = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push(ds(d)); }
    const mx = Math.max(1, ...days.map((d) => Math.abs(byDay[d] || 0)));
    return (
      <>
        <div className="c"><b>{t("last7")}</b>
          <div className="bars">{days.map((d) => { const v = byDay[d] || 0; return <div key={d}><span>{v ? Math.round(v) : ""}</span><i className={v < 0 ? "n" : ""} style={{ height: (Math.abs(v) / mx) * 70 + "%" }} />{wn(d)}</div>; })}</div>
        </div>
        <div className="c"><b>{t("byItem")}</b>
          {Object.entries(it).sort((a, b) => b[1].g + b[1].x - (a[1].g + a[1].x)).map(([n, o]) => (
            <div key={n}>
              <div className="hi" onClick={() => setOpenItem(openItem === n ? null : n)}>
                <b>{n}</b><br /><span className="lk">{t("given")} {o.g} · {t("returned")} {o.r} · {t("extra")} {o.x} · </span><b className={o.gain < 0 ? "neg" : "pos"}>{money(o.gain)}</b>
              </div>
              {openItem === n && <div className="bk">{Object.entries(o.by).sort().reverse().map(([d, b]) => (
                <div key={d}>{dn(d)}: {t("given")} {b.g}{b.x ? ` + ${t("extra")} ${b.x}` : ""}{b.r ? ` · ${t("returned")} ${b.r}` : ""} · {t("gain")} {money(b.gain)}</div>
              ))}</div>}
            </div>
          ))}
        </div>
        <div className="c"><b>{t("pendBy")}</b>
          {Object.entries(pp).filter((x) => x[1] !== 0).sort((a, b) => b[1] - a[1]).map(([n, v]) => (
            <div className="hi" key={n}>{n} <b className={v > 0 ? "neg" : "pos"} style={{ float: "right" }}>{money(v)}</b></div>
          ))}
        </div>
      </>
    );
  };

  return (
    <div className="w" ref={root}>
      <header>
        <h1>safVyapar<small>{t("sub")}</small></h1>
        <div style={{ width: 120 }}>
          <select value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Language">
            <option value="en">English</option><option value="mr">मराठी</option><option value="hi">हिन्दी</option>
          </select>
        </div>
      </header>

      {owner ? (
        <>
          <div className="tabs">
            <button className={tab === "cards" ? "on" : ""} onClick={() => setTab("cards")}>{t("cards")}</button>
            <button className={tab === "hist" ? "on" : ""} onClick={() => setTab("hist")}>{t("hist")}</button>
          </div>
          <div className="hero">
            <div className="chips">{["p0", "p7", "p30", "pa"].map((p) => <button key={p} className={per === p ? "on" : ""} onClick={() => setPer(p)}>{t(p)}</button>)}</div>
            <small>{t("earn")}</small>
            <div className="big" ref={bigRef}>{money(stats.gain)}</div>
            <div className="st">
              <div>{t("items")}<b>{stats.items}</b></div><div>{t("recv")}<b>{money(stats.cash + stats.gpay)}</b></div>
              <div>💵 {t("cash")}<b>{money(stats.cash)}</b></div><div>📱 {t("gpay")}<b>{money(stats.gpay)}</b></div>
            </div>
            <div className="st" style={{ marginTop: 6 }}><div style={{ gridColumn: "1/3" }}>{t("pend")}<b>{money(stats.pend)}</b></div></div>
          </div>
        </>
      ) : <div className="note">🌐 {t("pubnote")}</div>}

      {owner && tab === "hist" ? <History /> : (
        <>
          {owner && <div className="chips">{["all", "pub", "priv"].map((f) => <button key={f} className={flt === f ? "on" : ""} onClick={() => setFlt(f)}>{t(f)}</button>)}</div>}
          {list.length === 0 && <div className="note">{t("none")}</div>}
          {list.map(([d, es]) => (
            <div key={d}>
              <div className="dh">{dn(d)}<span>{owner ? t("gain") + " " + money(es.reduce((s, e) => s + calc(e).gain, 0)) : es.length}</span></div>
              {es.map((e) => <Card key={e.id} e={e} />)}
            </div>
          ))}
        </>
      )}

      <div className="foot">
        {owner
          ? <button onClick={async () => { await fetch("/api/logout", { method: "POST" }); location.reload(); }}>{t("logout")}</button>
          : <button onClick={() => setLogin(true)}>{t("login")}</button>}
      </div>

      {owner && <button className="fab" aria-label={t("newE")} onClick={() => openSheet(null)}>＋</button>}
      {sheet && <Sheet sheet={sheet} t={t} onClose={closeSheet} onSaved={saved} />}
      {login && <Login t={t} onClose={() => setLogin(false)} />}
    </div>
  );
}

function Field({ id, label, type = "text", value, onChange, disabled = false }) {
  const numeric = type === "number";
  return (
    <div className="field">
      <label htmlFor={"f_" + id}>{label}</label>
      <input
        id={"f_" + id}
        name={id}
        type={type}
        value={value ?? ""}
        onChange={onChange}
        disabled={disabled}
        min={numeric ? 0 : undefined}
        step={numeric ? "any" : undefined}
        inputMode={numeric ? "decimal" : undefined}
        autoComplete="off"
      />
    </div>
  );
}

function Sheet({ sheet, t, onClose, onSaved }) {
  const [f, setF] = useState(() => ({ ...sheet.form }));
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  // IMPORTANT: keep the input elements mounted. The old version declared Fld
  // inside Sheet, which created a new component type after every keystroke and
  // made React unmount/remount the input. That is why focus was lost after one
  // character. Field is now defined outside Sheet.
  const update = (key, value) => setF((prev) => ({ ...prev, [key]: value }));
  const change = (key) => (e) => update(key, e.target.value);
  const n = (v) => Number(v) || 0;
  const k = calc({
    qty: n(f.qty), price: n(f.price), cash: n(f.cash), gpay: n(f.gpay),
    ret: n(f.ret), cost: n(f.cost), xCost: n(f.xCost), xQty: n(f.xQty),
  });

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, busy]);

  const submit = async (e) => {
    e?.preventDefault();
    if (busy) return;
    setBusy(true);
    setErr("");
    try {
      const res = await fetch(sheet.id ? "/api/entries/" + sheet.id : "/api/entries", {
        method: sheet.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(f),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) return setErr(j.error || "Could not save the entry.");
      onSaved(j);
    } catch {
      setErr("Network error. Please check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modalRoot">
      <div className="ov" onMouseDown={onClose} aria-hidden="true" />
      <form className="sh" role="dialog" aria-modal="true" aria-labelledby="entry-title" onSubmit={submit} onMouseDown={(e) => e.stopPropagation()}>
        <div className="sheetHandle" />
        <div className="sheetHead">
          <div>
            <p className="eyebrow">safVyapar</p>
            <h2 id="entry-title">{sheet.id ? t("edit") : t("newE")}</h2>
            <p className="sheetSub">Enter the sale details. Your calculations update instantly.</p>
          </div>
          <button type="button" className="iconBtn" onClick={onClose} aria-label="Close">×</button>
        </div>

        <div className="formSection">
          <div className="sectionTitle"><span>01</span><b>{t("person")}</b></div>
          <div className="fieldGrid">
            <Field id="person" label={t("person")} value={f.person} onChange={change("person")} />
            <Field id="item" label={t("item")} value={f.item} onChange={change("item")} />
          </div>
        </div>

        <div className="formSection">
          <div className="sectionTitle"><span>02</span><b>Sale details</b></div>
          <div className="fieldGrid two">
            <Field id="qty" label={t("qty")} type="number" value={f.qty} onChange={change("qty")} />
            <Field id="price" label={t("price")} type="number" value={f.price} onChange={change("price")} />
          </div>
          <div className="fieldGrid two">
            <Field id="cash" label={"💵 " + t("cash")} type="number" value={f.cash} onChange={change("cash")} />
            <Field id="gpay" label={"📱 " + t("gpay")} type="number" value={f.gpay} onChange={change("gpay")} />
          </div>
        </div>

        <div className="formSection">
          <div className="sectionTitle"><span>03</span><b>{t("extra")}</b></div>
          <div className="fieldGrid two">
            <Field id="xName" label={t("xname")} value={f.xName} onChange={change("xName")} />
            <Field id="xQty" label={t("xqty")} type="number" value={f.xQty} onChange={change("xQty")} />
          </div>
          {sheet.id && <Field id="ret" label={t("ret")} type="number" value={f.ret} onChange={change("ret")} />}
        </div>

        <div className="formSection">
          <div className="sectionTitle"><span>04</span><b>{t("date")} & visibility</b></div>
          <Field id="date" label={t("date")} type="date" value={f.date} onChange={change("date")} />
          <label className="standaloneLabel">{t("vis")}</label>
          <div className="seg">
            <button type="button" className={f.isPublic ? "on" : ""} onClick={() => update("isPublic", true)}>🌐 {t("pub")}</button>
            <button type="button" className={!f.isPublic ? "on" : ""} onClick={() => update("isPublic", false)}>🔒 {t("priv")}</button>
          </div>
        </div>

        <details className="advanced">
          <summary>{t("myc")}</summary>
          <div className="fieldGrid two">
            <Field id="cost" label={t("cost")} type="number" value={f.cost} onChange={change("cost")} />
            <Field id="xCost" label={t("xcost")} type="number" value={f.xCost} onChange={change("xCost")} />
          </div>
        </details>

        <div className="pv">
          <div><span>{t("bill")}</span><b>{money(k.bill)}</b></div>
          <div><span>{t("paid")}</span><b>{money(n(f.cash) + n(f.gpay))}</b></div>
          <div><span>{t("rem")}</span><b className={k.rem > 0 ? "neg" : "pos"}>{money(k.rem)}</b></div>
          <div><span>{t("gain")}</span><b className={k.gain < 0 ? "neg" : "pos"}>{money(k.gain)}</b></div>
        </div>

        {err && <div className="err" role="alert">{err}</div>}
        <div className="acts">
          <button type="button" onClick={onClose} disabled={busy}>{t("cancel")}</button>
          <button className="p" type="submit" disabled={busy}>{busy ? t("saving") : t("save")}</button>
        </div>
      </form>
    </div>
  );
}

function Login({ t, onClose }) {
  const [pin, setPin] = useState(""), [err, setErr] = useState("");
  useEffect(() => { if (!reduced()) gsap.fromTo(".sh", { yPercent: 100 }, { yPercent: 0, duration: 0.3, ease: "power3.out" }); }, []);
  const go = async () => {
    const r = await fetch("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin }) });
    if (r.ok) location.reload(); else setErr((await r.json()).error || "Error");
  };
  return (
    <>
      <div className="ov" onClick={onClose} />
      <div className="sh" role="dialog" aria-modal="true">
        <h2>{t("login")}</h2>
        <label htmlFor="pin">{t("pin")}</label>
        <input id="pin" type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} onKeyDown={(e) => e.key === "Enter" && go()} autoFocus />
        {err && <div className="err">{err}</div>}
        <div className="acts"><button onClick={onClose}>{t("cancel")}</button><button className="p" onClick={go}>{t("enter")}</button></div>
      </div>
    </>
  );
}
