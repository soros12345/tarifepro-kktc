import express from 'express';
import { createHash, timingSafeEqual } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { registerRoutes } from './routes.ts';
import { activeTariffs } from './tariff.ts';

dotenv.config({ path: ['.env.local', '.env'], quiet: true });
const PORT = Number(process.env.PORT || 3000);
const __dirname = import.meta.dirname;
const digest = (value: string) => createHash('sha256').update(value).digest();

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  const accessToken = process.env.AI_ACCESS_TOKEN;
  let recentRequests: number[] = [];
  app.use('/api/ai', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (req.method !== 'POST') return res.status(405).set('Allow', 'POST').json({ error: 'POST isteği gerekli.' });
    if (!accessToken || accessToken.length < 32) {
      return res.status(503).json({ error: 'Yapay zekâ erişimi yapılandırılmamış.' });
    }
    if (!timingSafeEqual(digest(req.get('Authorization') ?? ''), digest('Bearer ' + accessToken))) {
      return res.status(401).json({ error: 'Geçerli bir erişim anahtarı gerekli.' });
    }
    const now = Date.now();
    recentRequests = recentRequests.filter((time) => now - time < 60_000);
    if (recentRequests.length >= 10) {
      res.set('Retry-After', String(Math.ceil((60_000 - now + recentRequests[0]) / 1000)));
      return res.status(429).json({ error: 'Dakikalık yapay zekâ istek sınırına ulaşıldı.' });
    }
    recentRequests.push(now);
    next();
  });
  app.use('/api/ai', express.json({ limit: '24mb' }));
  app.use('/api/ai', (req, res, next) => {
    if (!req.is('application/json') || !req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({ error: 'JSON nesnesi gerekli.' });
    }
    next();
  });
  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (
        err &&
        typeof err === 'object' &&
        'type' in err &&
        (err as { type?: string }).type === 'entity.parse.failed'
      ) {
        res.status(400).json({ error: 'Geçersiz JSON istek gövdesi gönderildi.' });
        return;
      }
      if ((err as { type?: string })?.type === 'entity.too.large') {
        res.status(413).json({ error: 'İstek boyutu sınırı aşıldı.' });
        return;
      }
      next(err);
    }
  );

  registerRoutes(app, {
    ...process.env,
    readTariffs: () => activeTariffs(process.env.TARIFF_DATA_FILE ? fs.readFileSync(process.env.TARIFF_DATA_FILE, 'utf8') : undefined),
  });

  app.use('/api', (_req, res) => res.status(404).json({ error: 'API yolu bulunamadı.' }));

  if (process.env.NODE_ENV !== 'production' && !process.argv.includes('--production')) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const indexPath = path.join(distPath, 'index.html');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(503).send('Uygulama derleme çıktısı bulunamadı (npm run build çalıştırın).');
      }
    });
  }

  const host = process.env.HOST || '127.0.0.1';
  app.listen(PORT, host, () => {
    console.log(`TarifePro KKTC sunucusu http://${host}:${PORT} adresinde çalışıyor.`);
  });
}

startServer();
