import { aiRequest } from '../utils/aiRequest';
import { useEffect, useState } from 'react';
import { Calculator, HelpCircle, Search, Sparkles } from 'lucide-react';
import { AiCandidate, AiClassifyResponse, TariffItem } from '../types/tariff';
import { formatGtip12, stripGtipDots } from '../utils/searchEngine';
import { formatPct } from '../utils/taxCalculator';

interface AiClassifierModuleProps {
  initialQuery?: string;
  items: TariffItem[];
  onSearchGtipInExplorer: (gtip: string) => void;
  onSendCandidateToCalculator: (item: TariffItem) => void;
}

const EXAMPLE_PROMPTS = [
  {
    label: 'Elektrikli Binek Araç',
    query: 'Sağ direksiyonlu, 150 kW tam elektrikli binek SUV otomobil (sıfır km)',
    material: 'Çelik-alüminyum gövde, lityum-iyon batarya paketi',
    usage: 'KKTC de bireysel/ticari binek taşıt ithalatı',
    specs: '150 kW elektrik motoru, 77 kWh batarya, sağ direksiyon',
  },
  {
    label: 'Otel / Büro Mobilyası',
    query: 'Masif meşe kaplamalı otel odası ve ofis çalışma masası takımı',
    material: 'MDF üzeri doğal ahşap kaplama, elektrostatik boyalı çelik ayak',
    usage: 'KKTC turizm ve ofis tefrişatı',
    specs: 'Demonte paketli, adet bazlı',
  },
  {
    label: 'Fotovoltaik Güneş Paneli',
    query: '550W monokristal PERC çift camlı güneş enerjisi paneli',
    material: 'Silisyum fotovoltaik hücreler, temperli cam, anodize alüminyum çerçeve',
    usage: 'KKTC KIB-TEK uyumlu çatı üstü güneş enerjisi santrali (GES)',
    specs: '550 Wp, 2278x1134 mm',
  },
  {
    label: 'Akıllı Cep Telefonu',
    query: '5G destekli OLED ekranlı akıllı cep telefonu',
    material: 'Alüminyum çerçeve, cam arka kapak, lityum batarya',
    usage: 'KKTC perakende telekomünikasyon satışı (BTHK MCKS kayıtlı)',
    specs: '256 GB, çift SIM/eSIM, 4500 mAh',
  },
  {
    label: 'Elektronik Sigara (Bandrol & FİF)',
    query: 'Şarj edilebilir elektronik sigara ve nikotin buharı cihazı',
    material: 'Alüminyum gövde, lityum batarya, ısıtıcı coil',
    usage: 'KKTC ticari perakende ithalatı (BRTK Bandrol, FİF, GTSF, Stopaj tabi)',
    specs: 'Tekli/kit paket, 800 mAh batarya',
  },
];

export function AiClassifierModule({
  initialQuery = '',
  items,
  onSearchGtipInExplorer,
  onSendCandidateToCalculator,
}: AiClassifierModuleProps) {
  const [query, setQuery] = useState(initialQuery);
  const [material, setMaterial] = useState('');
  const [usage, setUsage] = useState('');
  const [technicalSpecs, setTechnicalSpecs] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiClassifyResponse | null>(null);

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
    }
  }, [initialQuery]);

  const handleClassify = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!query.trim()) {
      setError('Lütfen sınıflandırılacak ürün veya eşya tanımını girin.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await aiRequest('/api/ai/classify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: query.trim(),
          material: material.trim(),
          usage: usage.trim(),
          technicalSpecs: technicalSpecs.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Sınıflandırma tamamlanamadı.');
      } else {
        setResult(data as AiClassifyResponse);
      }
    } catch {
      setError('Sunucu bağlantısı kurulurken hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setLoading(false);
    }
  };

  const applyPreset = (preset: (typeof EXAMPLE_PROMPTS)[number]) => {
    setQuery(preset.query);
    setMaterial(preset.material);
    setUsage(preset.usage);
    setTechnicalSpecs(preset.specs);
    setError(null);
  };


  return (
    <div className="mx-auto max-w-[1600px] px-4 py-5 sm:px-6 space-y-5">
      <div className="border-b border-slate-200 pb-4 dark:border-slate-800">
        <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
          KKTC Yapay Zeka GTİP Sınıflandırma Asistanı
        </h1>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
          Eşyanın teknik tanımını, hammaddesini ve kullanım alanını girin; KKTC Gümrük ve Rüsumat
          Dairesi mevzuatı ve GİK 1–6 çerçevesinde en olası GTİP adaylarını, tahmini FİF/KDV
          oranlarını ve ön izin gereksinimlerini alın.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
        <form
          onSubmit={handleClassify}
          className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900"
        >
          <div>
            <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              Örnek KKTC İthalat Senaryoları
            </div>
            <div className="flex flex-wrap gap-2">
              {EXAMPLE_PROMPTS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-blue-600 hover:text-blue-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-blue-500 dark:hover:text-blue-400 cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 dark:border-slate-800 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Eşya / Ürün Tanımı (Zorunlu)
              </label>
              <textarea
                rows={3}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Örn: Sağ direksiyonlu hibrit binek araç veya otel odası ahşap mobilyası"
                className="w-full rounded-md border border-slate-300 bg-white p-3 text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Hammadde / Materyal Bileşimi
              </label>
              <input
                type="text"
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                placeholder="Örn: %85 pamuk dokuma, masif meşe, alüminyum..."
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Kullanım Amacı ve Sektör
              </label>
              <input
                type="text"
                value={usage}
                onChange={(e) => setUsage(e.target.value)}
                placeholder="Örn: Otel yatırımı, tarımsal sulama, perakende satış..."
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Teknik Değerler (Güç, Motor Hacmi, Ağırlık)
              </label>
              <input
                type="text"
                value={technicalSpecs}
                onChange={(e) => setTechnicalSpecs(e.target.value)}
                placeholder="Örn: 150 kW, 1598 cm³, 42 kg, 550W..."
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-blue-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            <span>{loading ? 'KKTC Tarife Analizi Yapılıyor...' : 'GTİP Adaylarını Sınıflandır'}</span>
          </button>
        </form>

        <section className="lg:col-span-7 space-y-4">
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="animate-pulse rounded-lg border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="h-5 w-48 rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-4 w-full rounded bg-slate-100 dark:bg-slate-800/70" />
                  <div className="h-4 w-3/4 rounded bg-slate-100 dark:bg-slate-800/70" />
                </div>
              ))}
            </div>
          ) : !result ? (
            <div className="rounded-lg border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
              <Sparkles className="mx-auto h-6 w-6 text-blue-700 dark:text-blue-400" />
              <h2 className="mt-3 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                KKTC Sınıflandırma Sonuçları Burada Görünür
              </h2>
              <p className="mt-1.5 mx-auto max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Sol panelden bir KKTC ithalat senaryosu seçebilir veya kendi ürününüzün teknik
                özelliklerini yazarak en olası GTİP adaylarını ve tahmini FİF/KDV oranlarını
                alabilirsiniz.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Genel Sınıflandırma Değerlendirmesi
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {result.summary}
                </p>
                {result.technicalWarnings?.length > 0 && (
                  <div className="mt-3 border-t border-slate-200 pt-2.5 dark:border-slate-800">
                    <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                      Kritik Teknik Ayrımlar:
                    </div>
                    <ul className="mt-1 list-disc pl-4 space-y-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                      {result.technicalWarnings.map((w, i) => (
                        <li key={i}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {result.candidates?.map((cand, idx) => {
                const formatted = formatGtip12(cand.gtipCode);
                return (
                  <article
                    key={`${formatted}-${idx}`}
                    className="rounded-lg border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono text-base font-bold tabular-nums text-blue-700 dark:text-blue-400">
                            {formatted}
                          </span>
                          <span className="text-slate-400">·</span>
                          <span className="font-medium text-slate-700 dark:text-slate-300">
                            Fasıl {cand.chapter}
                          </span>
                          <span className="text-slate-400">·</span>
                          <span
                            className={`font-semibold ${
                              cand.confidenceLevel === 'Yüksek'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : cand.confidenceLevel === 'Orta'
                                  ? 'text-amber-700 dark:text-amber-400'
                                  : 'text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            Güven: {cand.confidenceLevel}
                          </span>
                          <span className="text-slate-400">·</span>
                          <span className="text-slate-500 dark:text-slate-400">{cand.girRule}</span>
                        </div>
                        <h3 className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {cand.title}
                        </h3>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onSearchGtipInExplorer(formatted.slice(0, 7))}
                          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Search className="h-3 w-3" />
                          <span>Cetvelde Ara</span>
                        </button>
                        <button
                          type="button"
                          disabled={!items.some((item) => item.rawCode === stripGtipDots(formatted))}
                          onClick={() => {
                            const item = items.find((entry) => entry.rawCode === stripGtipDots(formatted));
                            if (item) onSendCandidateToCalculator(item);
                          }}
                          className="inline-flex h-8 items-center gap-1.5 rounded-md bg-blue-700 px-3 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
                        >
                          <Calculator className="h-3 w-3" />
                          <span>Vergi Hesapla</span>
                        </button>
                      </div>
                    </div>

                    <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                      {cand.rationale}
                    </p>

                    {cand.requiredControls?.length > 0 && (
                      <div className="text-[11px] text-slate-600 dark:text-slate-400">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          Olası KKTC Ön İzin / Denetimler:
                        </span>{' '}
                        {cand.requiredControls.join(' · ')}
                      </div>
                    )}

                    {cand.clarifyingQuestions?.length > 0 && (
                      <div className="border-t border-slate-100 pt-2 text-[11px] text-slate-600 dark:border-slate-800 dark:text-slate-400">
                        <div className="flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
                          <HelpCircle className="h-3 w-3" />
                          <span>Kesin Tespit İçin Doğrulama Soruları:</span>
                        </div>
                        <ul className="mt-1 list-disc pl-4 space-y-0.5">
                          {cand.clarifyingQuestions.map((q, qi) => (
                            <li key={qi}>{q}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
