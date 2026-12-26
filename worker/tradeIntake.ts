import { cleanTradeEstimate, type TradeRequest } from '../tradeIntake';
export type IntakeEnvironment = { TRADE_PUBLIC_URL?: string; TRADE_INTAKE_SECRET?: string; TRADE_OPERATOR_EMAIL?: string };
const headers = { 'Cache-Control': 'no-store' };
const json = (body: unknown, status = 200) => Response.json(body, { status, headers });

export async function tradeInbox(request: Request, env: IntakeEnvironment) {
  const user = request.headers.get('oai-authenticated-user-id');
  const email = request.headers.get('oai-authenticated-user-email')?.trim().toLowerCase();
  if (!user || !email || email !== env.TRADE_OPERATOR_EMAIL?.toLowerCase()) return json({ error: 'Bu gelen kutusu işletmeci hesabına açıktır.' }, 403);
  if (request.method !== 'GET') return json({ error: 'Yöntem desteklenmiyor.' }, 405);
  if (!env.TRADE_PUBLIC_URL || !env.TRADE_INTAKE_SECRET) return json({ error: 'Başvuru bağlantısı yapılandırılmamış.' }, 503);
  const url = new URL('/api/operator', env.TRADE_PUBLIC_URL);
  if (url.protocol !== 'https:' || !url.hostname.endsWith('.chatgpt.site')) return json({ error: 'Başvuru adresi geçersiz.' }, 503);
  try {
    const response = await fetch(url, { headers: { Authorization: 'Bearer ' + env.TRADE_INTAKE_SECRET },
      signal: AbortSignal.timeout(8000), redirect: 'error' });
    if (!response.ok) return json({ error: 'Başvuru kutusuna ulaşılamadı.' }, 502);
    const requests = await response.json() as TradeRequest[];
    return json(requests.map((entry) => ({ ...entry, estimate: cleanTradeEstimate(entry.estimate) })));
  } catch {
    return json({ error: 'Başvuru kutusuna ulaşılamadı.' }, 502);
  }
}
