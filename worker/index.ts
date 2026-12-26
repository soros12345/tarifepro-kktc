import {portal32} from './portal32'
import {access,ops,maintenance,lawPDF} from './ops'
import {cases} from './caseStore'
import { tariffImpact } from './tariffImpact';
import { tradeGrowth } from './tradeGrowth';
import { tradeWorkflow } from './tradeWorkflow';
import { tradeInbox, type IntakeEnvironment } from './tradeIntake';
import { vehicleWorkspace, type VehicleBucket } from './vehicleWorkspace';
import { sharedDeclarations, type Database } from './sharedDeclarations.ts';
import { registerRoutes } from '../routes.ts';
import { activeTariffs } from '../tariff.ts';

// The build embeds Vite's assets into the Worker bundle.
declare const assets: Record<string, { type: string; text?: string; gzip?: string }>;
type Env = IntakeEnvironment & { DB?: Database; BUCKET?: VehicleBucket; AI_ACCESS_TOKEN?: string; GEMINI_API_KEY?: string; GEMINI_MODEL?: string; TARIFF_DATA_JSON?: string };
type Handler = Parameters<Parameters<typeof registerRoutes>[0]['get']>[1];

const limits = { bodyBytes: 24 * 1024 * 1024, requests: 10, windowMs: 60_000 };
let recent: number[] = [];
const encoder = new TextEncoder();

async function authorized(header: string | null, token: string) {
  const [received, expected] = await Promise.all([header ?? '', 'Bearer ' + token].map(
    (value) => crypto.subtle.digest('SHA-256', encoder.encode(value)),
  ));
  const left = new Uint8Array(received);
  const right = new Uint8Array(expected);
  let difference = 0;
  for (let i = 0; i < left.length; i++) difference |= left[i] ^ right[i];
  return difference === 0;
}

async function readBody(request: Request): Promise<unknown> {
  if (!request.body) throw new SyntaxError('empty body');
  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0;
  let json = '';
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limits.bodyBytes) {
      await reader.cancel();
      throw new RangeError('body too large');
    }
    json += decoder.decode(value, { stream: true });
  }
  const body: unknown = JSON.parse(json + decoder.decode());
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new SyntaxError('expected object');
  return body;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;
    if(pathname.startsWith('/api/')){
      try{
        if(!env.DB||!env.BUCKET)return Response.json({}, {status:503})
        if(!['GET','HEAD'].includes(request.method)&&request.headers.get('origin')&&request.headers.get('origin')!==url.origin)return Response.json({}, {status:403})
        const user=await access(request,env.DB)
        if(pathname==='/api/client32')return await portal32(request,env.DB,env.BUCKET,user)
        if(pathname==='/api/daily'&&(user.role==='admin'||(!request.headers.get('oai-authenticated-user-id')&&!request.headers.get('origin'))))return await maintenance(request,env.DB,env.BUCKET,user.role==='admin')
        if(!user.role)return Response.json({error:'Ekip erişimi gerekli.'},{status:403})
        if(user.role==='reader'&&!['GET','HEAD'].includes(request.method))return Response.json({error:'Salt okunur erişim.'},{status:403})
        if(pathname==='/api/law-pdf')return await lawPDF(request,env.DB)
        if(pathname==='/api/cases'&&url.searchParams.get('slot')?.match(/^report-law(pdf)?-/)&&request.method!=='GET'&&user.role!=='admin')return Response.json({},{status:403})
        if(pathname==='/api/ops')return await ops(request,env.DB,env.BUCKET,user)
        if(pathname==='/api/cases')return await cases(request,env.DB,env.BUCKET,user.team,user.email)
      }catch{return Response.json({error:'İşlem kaydedilemedi.'},{status:503})}
    }
    if(pathname==='/api/tariff-edition-impact'){
      try{return await tariffImpact(request,env.DB);}
      catch{return Response.json({error:'Cetvel etki taraması tamamlanamadı.'},{status:503,headers:{'Cache-Control':'no-store'}});}
    }
    if(pathname==='/api/declaration-growth'){
      try{return await tradeGrowth(request,env.DB);}
      catch{return Response.json({error:'Ticari kayıt işlemi tamamlanamadı.'},{status:503,headers:{'Cache-Control':'no-store'}});}
    }
    if (pathname === '/api/declaration-review-user') {
      const user = request.headers.get('oai-authenticated-user-id');
      const name = request.headers.get('oai-authenticated-user-email');
      return Response.json(user && name ? { name } : { error: 'Oturum gerekli.' }, {
        status: user && name ? 200 : 401, headers: { 'Cache-Control': 'no-store' },
      });
    }

    if (['/api/trade-workflow/catalog','/api/trade-workflow/summary','/api/trade-workflow/portal','/api/trade-workflow/settings'].includes(pathname)) {
      try { return await tradeWorkflow(request,env); }
      catch { return Response.json({error:'Ticari dosya işlemi tamamlanamadı.'},{status:503,headers:{'Cache-Control':'no-store'}}); }
    }
    if (pathname === '/api/trade-inbox') return tradeInbox(request, env);
    if (pathname === '/api/vehicle-workspace' || pathname === '/api/vehicle-workspace/document') {
      try { return await vehicleWorkspace(request, env.DB, env.BUCKET); }
      catch { return Response.json({ error: 'Araç dosyası işlemi tamamlanamadı.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } }); }
    }
    if (pathname === '/api/shared-declarations') {
      try { return await sharedDeclarations(request, env.DB); }
      catch { return Response.json({ error: 'Ortak dosya veritabanına erişilemedi.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } }); }
    }
    if (!pathname.startsWith('/api/')) {
      if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405 });
      const asset = assets[pathname === '/' ? '/index.html' : pathname];
      if (!asset) return new Response('Sayfa bulunamadı.', { status: 404 });
      const body = request.method === 'HEAD' ? null : asset.gzip
        ? new Blob([Uint8Array.from(atob(asset.gzip), (byte) => byte.charCodeAt(0))]).stream()
          .pipeThrough(new DecompressionStream('gzip'))
        : asset.text;
      return new Response(body, {
        headers: { 'Content-Type': asset.type, 'X-Content-Type-Options': 'nosniff' },
      });
    }

    const headers = new Headers({ 'Cache-Control': 'no-store' });
    const json = (data: unknown, status = 200) => Response.json(data, { status, headers });
    const routes = new Map<string, Handler>();
    registerRoutes({
      get: (path, handler) => routes.set('GET ' + path, handler),
      post: (path, handler) => routes.set('POST ' + path, handler),
    }, { ...env, readTariffs: () => activeTariffs(env.TARIFF_DATA_JSON) });
    const handler = routes.get(request.method + ' ' + pathname);
    if (!handler) return json({ error: 'API yolu bulunamadı.' }, 404);

    let body: unknown;
    if (pathname.startsWith('/api/ai/')) {
      const token = env.AI_ACCESS_TOKEN;
      if (!token || token.length < 32 || !env.GEMINI_API_KEY) return json({ error: 'Yapay zekâ erişimi yapılandırılmamış.' }, 503);
      if (!await authorized(request.headers.get('Authorization'), token)) {
        return json({ error: 'Geçerli bir erişim anahtarı gerekli.' }, 401);
      }
      const now = Date.now();
      recent = recent.filter((time) => now - time < limits.windowMs);
      if (recent.length >= limits.requests) {
        headers.set('Retry-After', String(Math.ceil((recent[0] + limits.windowMs - now) / 1000)));
        return json({ error: 'Dakikalık yapay zekâ istek sınırına ulaşıldı.' }, 429);
      }
      recent.push(now);
      if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type') ?? '')) {
        return json({ error: 'JSON nesnesi gerekli.' }, 400);
      }
      try {
        body = await readBody(request);
      } catch (error) {
        return error instanceof RangeError
          ? json({ error: 'İstek boyutu sınırı aşıldı.' }, 413)
          : json({ error: 'Geçersiz JSON istek gövdesi.' }, 400);
      }
    }

    let status = 200;
    let data: unknown;
    const response = {
      status(code: number) { status = code; return response; },
      json(value: unknown) { data = value; },
    };
    try {
      await handler({ query: Object.fromEntries(url.searchParams), body }, response);
      return json(data, status);
    } catch {
      return json({ error: 'İstek tamamlanamadı.' }, 500);
    }
  },
};
