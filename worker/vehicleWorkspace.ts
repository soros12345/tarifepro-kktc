import { payload, type Database } from './sharedDeclarations';
import { cleanText, emptyDetail, emptyShipment, normalizeDetail, normalizeShipment, validDay } from '../vehicleWorkspace';

type Bucket = {
  put(key: string, content: ArrayBuffer): Promise<unknown>;
  get(key: string): Promise<{ body: ReadableStream } | null>;
  delete(key: string): Promise<void>;
};
export type VehicleBucket = Bucket;

const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const fail = (error: string, status: number) => json({ error }, status);
const transportCategories = ['konşimento', 'ordino', 'taşıma'];
const categories = [...transportCategories, 'koçan', 'fatura', 'menşe', 'izin', 'tahakkuk', 'diğer'];
const mimeSignatures: Record<string, number[]> = {
  'application/pdf': [37, 80, 68, 70, 45], 'image/jpeg': [255, 216, 255],
  'image/png': [137, 80, 78, 71, 13, 10, 26, 10],
};
const maxFileSize = 10 * 1024 * 1024;

type WorkspaceRow = {
  owner_id: string; reviewer_email: string; logistics_email: string | null; detail: string | null;
  shipment: string | null; task_due: string | null; task_done: number | null; revision: number | null;
};
type DocumentRow = { id: string; title: string; category: string; vehicle_id: string; mime: string; size: number; uploaded_at: string };

async function readFile(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > maxFileSize) { await reader.cancel(); return null; }
    chunks.push(value);
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return bytes;
}

export async function vehicleWorkspace(request: Request, db?: Database, bucket?: Bucket) {
  const user = request.headers.get('oai-authenticated-user-id');
  const email = request.headers.get('oai-authenticated-user-email')?.trim().toLowerCase() ?? '';
  if (!user) return fail('ChatGPT oturumu gerekli.', 401);
  if (!db) return fail('Ortak dosya veritabanı bağlı değil.', 503);
  const url = new URL(request.url);
  if (request.method !== 'GET' && request.headers.get('Origin') !== url.origin) return fail('İstek kaynağı geçersiz.', 403);

  const id = url.searchParams.get('id');
  if (request.method === 'GET' && !id && url.pathname === '/api/vehicle-workspace') {
    const list = await db.prepare(`
      SELECT d.id, d.company, d.reference, w.task_due,
        CASE WHEN w.logistics_email = ? AND d.owner_id <> ? AND d.reviewer_email <> ? THEN 'logistics' ELSE 'reviewer' END AS kind
      FROM vehicle_workspaces w JOIN shared_declarations d ON d.id = w.dossier_id
      WHERE ? <> '' AND ((d.reviewer_email = ? AND w.task_done = 0 AND w.task_due <> '') OR w.logistics_email = ?)
      ORDER BY w.task_due LIMIT 100
    `).bind(email, user, email, email, email, email).all();
    return json(list.results);
  }
  if (!id) return fail('Dosya kimliği gerekli.', 400);
  const row = await db.prepare(`
    SELECT d.owner_id, d.reviewer_email, w.logistics_email, w.detail, w.shipment, w.task_due, w.task_done, w.revision
    FROM shared_declarations d LEFT JOIN vehicle_workspaces w ON w.dossier_id = d.id WHERE d.id = ?
  `).bind(id).first<WorkspaceRow>();
  const role = row?.owner_id === user ? 'owner' :
    email && row?.reviewer_email === email ? 'reviewer' :
    email && row?.logistics_email === email ? 'logistics' : null;
  if (!row || !role) return fail('Dosya bulunamadı.', 404);

  if (url.pathname === '/api/vehicle-workspace/document') {
    if (!bucket) return fail('Belge deposu bağlı değil.', 503);
    if (request.method === 'GET') {
      const documentId = url.searchParams.get('doc') ?? '';
      const doc = await db.prepare('SELECT id, title, category, vehicle_id, mime, size, uploaded_at FROM vehicle_documents WHERE id = ? AND dossier_id = ?')
        .bind(documentId, id).first<DocumentRow>();
      if (!doc || (role === 'logistics' && !transportCategories.includes(doc.category))) return fail('Belge bulunamadı.', 404);
      const file = await bucket.get(id + '/' + doc.id);
      if (!file) return fail('Belge bulunamadı.', 404);
      return new Response(file.body, { headers: {
        'Content-Disposition': "attachment; filename*=UTF-8''" + encodeURIComponent(doc.title).replace(/['()]/g, (value) => '%' + value.charCodeAt(0).toString(16)),
        'Content-Type': doc.mime, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
      } });
    }
    if (request.method !== 'POST') return fail('Yöntem desteklenmiyor.', 405);
    const mime = request.headers.get('Content-Type') ?? '';
    const category = url.searchParams.get('category') ?? '';
    const vehicleId = cleanText(url.searchParams.get('vehicle'), 64);
    if (vehicleId && (role === 'logistics' || !JSON.parse(row.detail ?? '{}').vehicles?.some((vehicle: { id: string }) => vehicle.id === vehicleId))) {
      return fail('Belge için geçerli ve kayıtlı bir araç seçin.', 400);
    }
    const title = cleanText(url.searchParams.get('title'), 130).replace(/[\r\n]/g, '');
    const signature = Object.hasOwn(mimeSignatures, mime) ? mimeSignatures[mime] : undefined;
    if (!title || !signature || !categories.includes(category) || (role === 'logistics' && !transportCategories.includes(category))) {
      return fail('Belge türü veya dosya biçimi desteklenmiyor.', 400);
    }
    const bytes = await readFile(request);
    if (!bytes || bytes.length < signature.length || !signature.every((byte, index) => bytes[index] === byte)) {
      return fail('Dosya en fazla 10 MB ve geçerli PDF, PNG veya JPG olmalı.', 400);
    }
    const doc = crypto.randomUUID();
    const key = id + '/' + doc;
    await bucket.put(key, bytes.buffer as ArrayBuffer);
    try {
      const result = await db.prepare(`
        INSERT INTO vehicle_documents (id, dossier_id, title, category, vehicle_id, mime, size, uploaded_at)
        SELECT ?, d.id, ?, ?, ?, ?, ?, ? FROM shared_declarations d LEFT JOIN vehicle_workspaces w ON w.dossier_id = d.id
        WHERE d.id = ? AND (d.owner_id = ? OR (? <> '' AND (d.reviewer_email = ? OR (? = 1 AND w.logistics_email = ?))))
      `).bind(doc, title, category, vehicleId, mime, bytes.length, new Date().toISOString(),
        id, user, email, email, +transportCategories.includes(category), email).run();
      if (!result.meta.changes) {
        await bucket.delete(key);
        return fail('Dosya erişimi değişti.', 409);
      }
    } catch (failure) {
      await bucket.delete(key);
      throw failure;
    }
    return json({ id: doc }, 201);
  }

  if (request.method === 'GET') {
    const docs = await db.prepare('SELECT id, title, category, vehicle_id, mime, size, uploaded_at FROM vehicle_documents WHERE dossier_id = ? ORDER BY uploaded_at DESC')
      .bind(id).all<DocumentRow>();
    return json({
      role, revision: row.revision ?? 0,
      shipment: row.shipment ? JSON.parse(row.shipment) : emptyShipment,
      documents: role === 'logistics' ? docs.results.filter((doc) => transportCategories.includes(doc.category)).map(({ vehicle_id, ...doc }) => doc) : docs.results,
      ...(role === 'logistics' ? {} : {
        detail: row.detail ? JSON.parse(row.detail) : emptyDetail,
        logisticsEmail: row.logistics_email ?? '', taskDue: row.task_due ?? '', taskDone: Boolean(row.task_done),
      }),
    });
  }
  if (request.method !== 'PUT') return fail('Yöntem desteklenmiyor.', 405);
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type') ?? '')) return fail('JSON verisi gerekli.', 400);
  let data: Record<string, unknown>;
  try { data = await payload(request); } catch { return fail('Geçersiz veya büyük dosya verisi.', 400); }
  if ((row.revision ?? 0) !== data.revision) return fail('Dosya güncellendi. Yenileyip tekrar deneyin.', 409);

  let result;
  if (role === 'reviewer') {
    if (!row.task_due || row.task_done) return fail('Bekleyen inceleme görevi bulunamadı.', 409);
    const note = cleanText(data.reviewNote, 2000);
    if (!note) return fail('İnceleme sonucunu yazın.', 400);
    const detail = { ...JSON.parse(row.detail ?? '{}'), reviewNote: note };
    result = await db.prepare(`
      UPDATE vehicle_workspaces SET detail = ?, task_done = 1, revision = revision+1
      WHERE dossier_id = ? AND revision = ? AND task_done = 0
        AND EXISTS (SELECT 1 FROM shared_declarations WHERE id = ? AND reviewer_email = ?)
    `).bind(JSON.stringify(detail), id, row.revision!, id, email).run();
  } else {
    let shipment;
    try { shipment = normalizeShipment((data.shipment ?? {}) as Record<string, unknown>); }
    catch (error) { return fail((error as Error).message, 400); }
    if (role === 'logistics') {
      result = await db.prepare('UPDATE vehicle_workspaces SET shipment = ?, revision = revision+1 WHERE dossier_id = ? AND revision = ? AND logistics_email = ?')
        .bind(JSON.stringify(shipment), id, row.revision!, email).run();
    } else {
      let detail;
      try { detail = normalizeDetail((data.detail ?? {}) as Record<string, unknown>); }
      catch (error) { return fail((error as Error).message, 400); }
      const logisticsEmail = cleanText(data.logisticsEmail, 254).toLowerCase();
      const due = cleanText(data.taskDue, 10);
      if (logisticsEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(logisticsEmail)) return fail('Lojistik e-postası geçersiz.', 400);
      if (due && (!validDay(due) || !detail.task || !row.reviewer_email)) return fail('Görev için son tarih, açıklama ve inceleyici e-postası gerekli.', 400);
      const old = JSON.parse(row.detail ?? '{}');
      const sameTask = due === row.task_due && detail.task === old.task && data.reopenTask !== true;
      detail.reviewNote = sameTask ? (old.reviewNote ?? '') : '';
      if (row.revision === null) {
        result = await db.prepare(`
          INSERT OR IGNORE INTO vehicle_workspaces (dossier_id, logistics_email, detail, shipment, task_due)
          SELECT id, ?, ?, ?, ? FROM shared_declarations WHERE id = ? AND owner_id = ?
        `).bind(logisticsEmail, JSON.stringify(detail), JSON.stringify(shipment), due, id, user).run();
      } else {
        result = await db.prepare(`
          UPDATE vehicle_workspaces SET logistics_email = ?, detail = ?, shipment = ?, task_due = ?, task_done = ?, revision = revision+1
          WHERE dossier_id = ? AND revision = ? AND EXISTS (SELECT 1 FROM shared_declarations WHERE id = ? AND owner_id = ?)
        `).bind(logisticsEmail, JSON.stringify(detail), JSON.stringify(shipment), due, sameTask ? row.task_done ?? 0 : 0,
          id, row.revision, id, user).run();
      }
    }
  }
  return result.meta.changes ? json({ id }) : fail('Yetki veya dosya sürümü değişti.', 409);
}
