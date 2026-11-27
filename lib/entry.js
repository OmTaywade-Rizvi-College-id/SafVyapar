// Validation + the two "views" of an entry. Public view NEVER contains price, cost or earning.
export function parseEntry(b) {
  const n = (v) => Math.max(0, Number(v) || 0);
  const s = (v) => String(v || "").trim().slice(0, 80);
  const d = {
    date: /^\d{4}-\d{2}-\d{2}$/.test(b.date) ? b.date : null,
    person: s(b.person), item: s(b.item),
    qty: n(b.qty), price: n(b.price), cash: n(b.cash), gpay: n(b.gpay),
    xName: s(b.xName), xQty: n(b.xQty), cost: n(b.cost), xCost: n(b.xCost),
    ret: n(b.ret), isPublic: !!b.isPublic,
  };
  if (!d.date || !d.person || !d.item || !(d.qty > 0)) return { error: "Enter date, customer name, item and quantity" };
  d.ret = Math.min(d.ret, d.qty);
  return { data: d };
}

export const ownerView = (e) => ({
  id: e.id, date: e.date, person: e.person, item: e.item, qty: e.qty, price: e.price,
  cash: e.cash, gpay: e.gpay, xName: e.xName, xQty: e.xQty, cost: e.cost, xCost: e.xCost,
  ret: e.ret, isPublic: e.isPublic, t: new Date(e.createdAt).getTime(),
});

export const publicView = (e) => ({
  id: e.id, date: e.date, person: e.person, item: e.item, qty: e.qty, ret: e.ret,
  cash: e.cash, gpay: e.gpay, xName: e.xName, xQty: e.xQty,
  rem: (e.qty - e.ret) * e.price - e.cash - e.gpay, t: new Date(e.createdAt).getTime(),
});
