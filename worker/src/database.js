export function today() {
  return new Date().toISOString().slice(0, 10);
}

export function now() {
  return new Date().toISOString();
}

export function withFlag(row) {
  return row && { ...row, is_active: Boolean(row.is_active) };
}

export function byId(items) {
  return new Map(items.map((item) => [item.id, item]));
}

export function insertInto(db, table, fields) {
  const names = Object.keys(fields);
  return db
    .prepare(`INSERT INTO ${table} (${names.join(", ")}) VALUES (${names.map(() => "?").join(", ")}) RETURNING *`)
    .bind(...Object.values(fields));
}

export function updateRow(db, table, id, fields) {
  const changes = Object.keys(fields).map((name) => `${name} = ?`);
  return db
    .prepare(`UPDATE ${table} SET ${changes.join(", ")} WHERE id = ? RETURNING *`)
    .bind(...Object.values(fields), id);
}

export function findRow(db, table, id) {
  return db.prepare(`SELECT * FROM ${table} WHERE id = ?`).bind(id).first();
}

export function deleteRow(db, table, id) {
  return db.prepare(`DELETE FROM ${table} WHERE id = ?`).bind(id);
}

export function selectPage(db, select, { conditions = [], order, page }) {
  const used = conditions.filter(([, value]) => value !== undefined);
  const where = used.length ? `WHERE ${used.map(([sql]) => sql).join(" AND ")}` : "";
  return db
    .prepare(`${select} ${where} ORDER BY ${order} LIMIT ? OFFSET ?`)
    .bind(...used.map(([, value]) => value), page.limit, page.skip);
}
