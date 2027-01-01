/**
 * Locks products until the transaction ends, so their stock cannot change meanwhile.
 * Everything that moves stock uses this, which locks in the same order every time:
 * two requests can then never end up waiting for each other.
 */
export async function lockProducts(db, ids) {
  const [rows] = await db.query('SELECT id, name, price, cost, stock, active FROM products WHERE id IN (?) ORDER BY id FOR UPDATE', [ids]);
  return new Map(rows.map((p) => [p.id, p]));
}
