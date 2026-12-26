type Statement = {
  bind(...params: (string | number)[]): Statement;
  all<T>(): Promise<{ results: T[] }>;
  first<T>(): Promise<T | null>;
  run(): Promise<{ meta: { changes: number } }>;
};
export type Database = { prepare(sql: string): Statement };
const headers = { 'Cache-Control': 'no-store' };
const json = (value: unknown, status = 200) => Response.json(value, { status, headers });
const error = (message: string, status: number) => json({ error: message }, status);

export async function payload(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error();
  const decoder = new TextDecoder();
  let size = 0;
  let raw = '';
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 512 * 1024) { await reader.cancel(); throw new RangeError(); }
    raw += decoder.decode(value, { stream: true });
  }
  const data = JSON.parse(raw + decoder.decode());
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error();
  return data as Record<string, unknown>;
}

export async function sharedDeclarations(request: Request, db?: Database) {
  const user = request.headers.get('oai-authenticated-user-id');
  const email = request.headers.get('oai-authenticated-user-email')?.trim().toLowerCase() ?? '';
  if (!user) return error('ChatGPT oturumunuzla giriş yapın.', 401);
  if (!db) return error('Ortak dosya veritabanı bağlı değil.', 503);

  const url = new URL(request.url);
  const id = url.searchParams.get('id');
  const access = '(owner_id = ? OR (reviewer_email <> \'\' AND reviewer_email = ?))';
  const projection = 'id, company, reference, reviewer_email, review_note, revision, updated_at, owner_id = ? AS editable';
  if (request.method === 'GET') {
    if (id) {
      const row = await db.prepare('SELECT ' + projection + ', snapshot FROM shared_declarations WHERE id = ? AND ' + access)
        .bind(user, id, user, email).first<{ snapshot: string }>();
      return row ? json({ ...row, snapshot: JSON.parse(row.snapshot) }) : error('Dosya bulunamadı.', 404);
    }
    const rows = await db.prepare('SELECT ' + projection + ' FROM shared_declarations WHERE ' + access + ' ORDER BY updated_at DESC LIMIT 100')
      .bind(user, user, email).all();
    return json(rows.results);
  }
  if (!['POST', 'PUT', 'PATCH'].includes(request.method)) return error('İşlem desteklenmiyor.', 405);
  if (request.headers.get('Origin') !== url.origin || !/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type') || '')) {
    return error('Geçersiz istek kaynağı veya içerik türü.', 403);
  }
  let data: Record<string, unknown>;
  try { data = await payload(request); }
  catch (failure) { return error('Geçersiz veya çok büyük dosya verisi.', failure instanceof RangeError ? 413 : 400); }
  const now = new Date().toISOString();
  if (request.method === 'PATCH') {
    if (!id || !Number.isSafeInteger(data.revision) || typeof data.note !== 'string' || data.note.length > 2000) {
      return error('Geçerli güncelleme gerekli.', 400);
    }
    const result = await db.prepare('UPDATE shared_declarations SET review_note = ?, revision = revision + 1, updated_at = ? WHERE id = ? AND revision = ? AND ' + access)
      .bind(data.note, now, id, data.revision as number, user, email).run();
    return result.meta.changes ? json({ id }) : error('Dosya değişmiş veya erişim kapatılmış. Listeyi yenileyin.', 409);
  }

  const { snapshot, reviewer } = data;
  if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot) || typeof reviewer !== 'string') {
    return error('Dosya verisi geçersiz.', 400);
  }
  const value = snapshot as Record<string, unknown>;
  const reviewerEmail = reviewer.trim().toLowerCase();
  if (reviewerEmail && (reviewerEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reviewerEmail))) {
    return error('Geçerli bir inceleyici e-postası girin.', 400);
  }
  const { company, reference, header, lines, documents } = value;
  if (typeof company !== 'string' || !company.trim() || company.length > 150 ||
      typeof reference !== 'string' || !reference.trim() || reference.length > 100 ||
      !header || typeof header !== 'object' || Array.isArray(header) ||
      !Array.isArray(lines) || lines.length > 500 ||
      !Array.isArray(documents) || !documents.every((doc) => typeof doc === 'string')) {
    return error('Firma adı ve dosya referansı gerekli.', 400);
  }
  const saved = JSON.stringify(snapshot);
  if (request.method === 'POST') {
    const newId = crypto.randomUUID();
    await db.prepare('INSERT INTO shared_declarations (id, owner_id, reviewer_email, company, reference, snapshot, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(newId, user, reviewerEmail, company, reference, saved, now).run();
    return json({ id: newId }, 201);
  }
  if (!id || !Number.isSafeInteger(data.revision)) return error('Dosya sürümü gerekli.', 400);
  const result = await db.prepare('UPDATE shared_declarations SET reviewer_email = ?, company = ?, reference = ?, snapshot = ?, revision = revision + 1, updated_at = ? WHERE id = ? AND revision = ? AND owner_id = ?')
    .bind(reviewerEmail, company, reference, saved, now, id, data.revision as number, user).run();
  return result.meta.changes ? json({ id }) : error('Dosya değişmiş veya düzenleme yetkisi yok. Listeyi yenileyin.', 409);
}
