// net items, bill, remaining and earning for one owner entry
export const calc = (e) => {
  const net = e.qty - (e.ret || 0);
  const bill = net * e.price;
  const rem = bill - (e.cash || 0) - (e.gpay || 0);
  const gain = bill - (e.cost || 0) * net - (e.xCost || 0);
  return { net, bill, rem, gain };
};
