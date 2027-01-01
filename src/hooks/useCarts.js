import { useRef, useState } from 'react';

// Several open carts per cashier (e.g. one per table or waiting customer).
// Saved in localStorage so a page refresh does not lose a half-finished sale.

const newCart = (n) => ({ id: `cart_${Date.now()}_${n}`, name: `Cart ${n}`, items: [], discount: { type: 'percent', value: 0 } });

function load(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved?.carts?.length) return saved;
  } catch {
    // ignore and start fresh
  }
  const first = newCart(1);
  return { carts: [first], activeId: first.id };
}

export default function useCarts(userId) {
  const key = `swiftpos_carts_v2_${userId}`; // v2: product ids come from the database
  const [state, setRawState] = useState(() => load(key));
  const latest = useRef(state);

  // Work out the new state and save it right away. After a sale the page leaves
  // checkout in the same click, so a React effect or queued update would never
  // get to run and the finished cart would come back.
  const setState = (update) => {
    const next = typeof update === 'function' ? update(latest.current) : update;
    latest.current = next;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // carts only last for this visit
    }
    setRawState(next);
  };

  const active = state.carts.find((c) => c.id === state.activeId) || state.carts[0];

  const updateActive = (fn) => setState((s) => ({
    ...s,
    carts: s.carts.map((c) => (c.id === active.id ? fn(c) : c)),
  }));

  return {
    carts: state.carts,
    active,
    switchCart: (id) => setState((s) => ({ ...s, activeId: id })),
    addCart: () => setState((s) => {
      const used = s.carts.map((c) => Number(c.name.replace('Cart ', '')) || 0);
      const cart = newCart(Math.max(0, ...used) + 1);
      return { carts: [...s.carts, cart], activeId: cart.id };
    }),
    closeCart: (id) => setState((s) => {
      const rest = s.carts.filter((c) => c.id !== id);
      if (!rest.length) {
        const cart = newCart(1);
        return { carts: [cart], activeId: cart.id };
      }
      return { carts: rest, activeId: s.activeId === id ? rest[0].id : s.activeId };
    }),
    renameCart: (id, name) => name.trim() && setState((s) => ({
      ...s,
      carts: s.carts.map((c) => (c.id === id ? { ...c, name: name.trim().slice(0, 20) } : c)),
    })),
    addItem: (product) => updateActive((c) => {
      const existing = c.items.find((i) => i.productId === product.id);
      const items = existing
        ? c.items.map((i) => (i.productId === product.id ? { ...i, qty: i.qty + 1 } : i))
        : [...c.items, { productId: product.id, name: product.name, price: product.price, icon: product.icon, qty: 1 }];
      return { ...c, items };
    }),
    setQty: (productId, qty) => updateActive((c) => ({
      ...c,
      items: qty <= 0 ? c.items.filter((i) => i.productId !== productId) : c.items.map((i) => (i.productId === productId ? { ...i, qty } : i)),
    })),
    /** Gives every cart the current names and prices, and removes products that are no longer sold. */
    syncProducts: (products) => setState((s) => {
      const byId = new Map(products.map((p) => [p.id, p]));
      return {
        ...s,
        carts: s.carts.map((c) => ({
          ...c,
          items: c.items.filter((i) => byId.has(i.productId)).map((i) => {
            const { name, price, icon } = byId.get(i.productId);
            return { ...i, name, price, icon };
          }),
        })),
      };
    }),
    setDiscount: (discount) => updateActive((c) => ({ ...c, discount })),
    clearActive: () => updateActive((c) => ({ ...c, items: [], discount: { type: 'percent', value: 0 } })),
  };
}
