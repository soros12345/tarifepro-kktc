import {records} from '../utils/cloud';
import {demo} from '../utils/cloud';
import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  FileCheck,
  FileSpreadsheet,
  FileText,
  HelpCircle,
  Percent,
  Printer,
  Scale,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';

interface AeoQuestion {
  id: string;
  category: 'Mevzuat Uyumu' | 'Mali Yeterlilik' | 'Kayıt & İzlenebilirlik' | 'Emniyet & Güvenlik';
  title: string;
  description: string;
  weight: number;
  isCompliant: boolean;
  requiredProof: string;
}

const INITIAL_AEO_QUESTIONS: AeoQuestion[] = [
  {
    id: 'aeo_01',
    category: 'Mevzuat Uyumu',
    title: 'Son 3 Yılda Ciddi Gümrük ve Vergi Cezası Bulunmaması',
    description: 'Şirket ve yönetim kurulu üyeleri hakkında Fasıl 313 kapsamında kaçakçılık veya vergi ziyaı suçu nedeniyle kesinleşmiş mahkumiyet veya ağır idari para cezası bulunmamalıdır.',
    weight: 15,
    isCompliant: true,
    requiredProof: 'Gümrük ve Rüsumat Dairesi Sicil Temiz Belgesi',
  },
  {
    id: 'aeo_02',
    category: 'Mevzuat Uyumu',
    title: 'Vergi ve Sosyal Güvenlik Prim Borcu Bulunmaması',
    description: 'KKTC Maliye Bakanlığı Gelir ve Vergi Dairesi ile Sosyal Sigortalar Dairesi nezdinde vadesi geçmiş borç bulunmamalı veya tecil/taksitlendirilmiş olmalıdır.',
    weight: 10,
    isCompliant: true,
    requiredProof: 'Güncel Vergi ve Sigorta Borcu Yoktur Yazıları',
  },
  {
    id: 'aeo_03',
    category: 'Mali Yeterlilik',
    title: 'Bağımsız Denetimden Geçmiş Mali Tablolar ve Pozitif Özkaynak',
    description: 'Şirketin son 3 yıla ait bilançoları yetkili bağımsız denetçi tarafından onaylanmış olmalı, net işletme sermayesi ve özkaynakları pozitif seyretmelidir.',
    weight: 15,
    isCompliant: true,
    requiredProof: 'Son 3 Yıllık Bağımsız Denetim Raporu & Bilanço',
  },
  {
    id: 'aeo_04',
    category: 'Mali Yeterlilik',
    title: 'Asgari İthalat / İhracat Hacmi ve Gümrük İşlem Hacmi',
    description: 'Yıllık gümrüklenen mal bedelinin en az $2.000.000 veya yılda en az 50 tescilli gümrük beyannamesi bulunması.',
    weight: 10,
    isCompliant: true,
    requiredProof: 'Gümrük Tescil İstatistik Dökümü',
  },
  {
    id: 'aeo_05',
    category: 'Kayıt & İzlenebilirlik',
    title: 'Tam Entegre ERP ve Dijital Antrepo Stok Yönetim Sistemi',
    description: 'Tüm mal hareketlerini (giriş, çıkış, fire, işleme) gerçek zamanlı loglayan ve geriye dönük denetim izi (audit trail) sunan muhasebe yazılımı.',
    weight: 15,
    isCompliant: true,
    requiredProof: 'Yazılım Sistem Mimarisi & Veri Güvenliği Raporu',
  },
  {
    id: 'aeo_06',
    category: 'Kayıt & İzlenebilirlik',
    title: 'Gümrük Arşivi ve 5 Yıllık Dijital Evrak Saklama Prosedürü',
    description: 'Fatura, B/L, menşe ve tahlil belgelerinin en az 5 yıl boyunca gümrük müfettişlerinin incelemesine hazır saklanması.',
    weight: 10,
    isCompliant: false,
    requiredProof: 'Dijital Doküman Yönetim ve Yedekleme Protokolü',
  },
  {
    id: 'aeo_07',
    category: 'Emniyet & Güvenlik',
    title: 'Tesis Fiziki Güvenliği, Çevre Çitleri ve 7/24 CCTV İzleme',
    description: 'Gümrüklü ambar ve depolama sahalarının yabancı şahısların girişine karşı çit, turnike ve en az 30 gün kayıt tutan CCTV kameralarla korunması.',
    weight: 15,
    isCompliant: true,
    requiredProof: 'Tesis Güvenlik Planı & Kamera Kayıt Sertifikası',
  },
  {
    id: 'aeo_08',
    category: 'Emniyet & Güvenlik',
    title: 'Personel Güvenlik Tahkikatı ve Tedarik Zinciri Güvenlik Protokolü',
    description: 'Hassas pozisyonlardaki depo ve gümrük çalışanlarının sabıka kaydı kontrolleri ve nakliyecilerle imzalanan güvenlik taahhütnameleri.',
    weight: 10,
    isCompliant: false,
    requiredProof: 'İK Güvenlik Prosedürü & Taşımacı Güvenlik Taahhütleri',
  },
];

export function AeoComplianceModule() {
  const [questions, setQuestions] = useState<AeoQuestion[]>(() => {
    try {
      const saved = records.getItem('tarifepro_kktc_aeo_questions_v1');
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_AEO_QUESTIONS;
  });

  const [companyName, setCompanyName] = useState(demo?'Ada Global Lojistik & Dağıtım A.Ş.':'');
  const [taxNo, setTaxNo] = useState(demo?'05-449120-Z':'');

  const saveQuestions = (updated: AeoQuestion[]) => {
    setQuestions(updated);
    try {
      records.setItem('tarifepro_kktc_aeo_questions_v1', JSON.stringify(updated));
    } catch {}
  };

  const handleToggle = (id: string) => {
    const updated = questions.map((q) => (q.id === id ? { ...q, isCompliant: !q.isCompliant } : q));
    saveQuestions(updated);
  };

  // Score Calculation
  const score = useMemo(() => {
    const totalWeight = questions.reduce((sum, q) => sum + q.weight, 0);
    const achievedWeight = questions.filter((q) => q.isCompliant).reduce((sum, q) => sum + q.weight, 0);
    return Math.round((achievedWeight / (totalWeight || 1)) * 100);
  }, [questions]);

  // Readiness Tier
  const tier = useMemo(() => {
    if (score >= 85) {
      return {
        label: 'TAM UYGUN / YEŞİL HAT & AEO SERTİFİKASI ALABİLİR',
        color: 'text-emerald-700 dark:text-emerald-400',
        bg: 'bg-emerald-50 border-emerald-200 dark:bg-emerald-950/50 dark:border-emerald-800',
        badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200',
        icon: ShieldCheck,
        description: 'Şirketiniz KKTC Gümrük ve Rüsumat Dairesi Yetkilendirilmiş Yükümlü (AEO) statüsünü doğrudan almaya hak kazanmış seviyededir. Yerinde gümrükleme ve %100 Yeşil Hat geçişi talep edilebilir.',
      };
    }
    if (score >= 60) {
      return {
        label: 'ADAY SEVİYE / KISMİ EKSİKLİKLER MEVCUT',
        color: 'text-amber-700 dark:text-amber-400',
        bg: 'bg-amber-50 border-amber-200 dark:bg-amber-950/50 dark:border-amber-800',
        badge: 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200',
        icon: AlertTriangle,
        description: 'Temel mevzuat ve mali yeterlilik şartları sağlanmış ancak arşiv veya emniyet/güvenlik kriterlerinde tamamlanması gereken maddeler bulunmaktadır.',
      };
    }
    return {
      label: 'YETERSİZ / HAZIR DEĞİL',
      color: 'text-rose-700 dark:text-rose-400',
      bg: 'bg-rose-50 border-rose-200 dark:bg-rose-950/50 dark:border-rose-800',
      badge: 'bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-200',
      icon: ShieldAlert,
      description: 'Mevcut altyapı ve gümrük kayıtları AEO statüsü için yetersizdir. Gümrük idaresine başvuru öncesi eylem planındaki adımlar tamamlanmalıdır.',
    };
  }, [score]);

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <Award className="h-6 w-6 text-blue-700 dark:text-blue-400" />
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              Yetkilendirilmiş Yükümlü (AEO / OKSB) & Yeşil Hat Uygunluk Denetçisi
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Gümrükte yerinde gümrükleme, fiziki muayenesiz otomatik Yeşil Hat geçişi ve götürü teminat imkanları için
            uluslararası AEO / OKSB standartlarında öz değerlendirme denetim sistemi.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer shadow-xs"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>AEO Karne Raporu Yazdır (PDF)</span>
          </button>
        </div>
      </div>

      {/* Company Identity Inputs & Readiness Score Card */}
      <div className="mb-4 grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 text-xs">
        <div>
          <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">Denetlenen Firma Unvanı</label>
          <input
            type="text"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            className="w-full rounded border border-slate-300 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-medium"
          />
        </div>
        <div>
          <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">Vergi / MKK Sicil No</label>
          <input
            type="text"
            value={taxNo}
            onChange={(e) => setTaxNo(e.target.value)}
            className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono dark:border-slate-700 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      {/* Top Readiness Score Card */}
      <div className={`p-5 rounded-lg border mb-6 ${tier.bg}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <tier.icon className={`h-8 w-8 shrink-0 ${tier.color} mt-1`} />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${tier.badge}`}>
                  {tier.label}
                </span>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {companyName} · <span className="font-mono">{taxNo}</span>
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300 font-medium">
                {tier.description}
              </p>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className="text-xs text-slate-500 block">AEO Uyum Puanı</span>
            <span className="text-3xl font-mono font-black text-slate-900 dark:text-slate-100">
              %{score}
            </span>
            <span className="text-[10px] text-slate-400 block">Hedef: %85+</span>
          </div>
        </div>
      </div>

      {/* Benefits Overview Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-6 text-xs">
        <div className="p-3 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <span className="font-bold text-emerald-700 dark:text-emerald-400 block">Yeşil Hat (Otomatik Geçiş)</span>
          <p className="text-[11px] text-slate-500 mt-0.5">Fiziki muayene ve belge kontrolü olmaksızın anında tescil ve çıkış.</p>
        </div>
        <div className="p-3 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <span className="font-bold text-blue-700 dark:text-blue-400 block">Yerinde Gümrükleme</span>
          <p className="text-[11px] text-slate-500 mt-0.5">Eşyayı limana getirmeden doğrudan fabrika ambarında gümrükleme yetkisi.</p>
        </div>
        <div className="p-3 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <span className="font-bold text-purple-700 dark:text-purple-400 block">Götürü / Kısmi Teminat</span>
          <p className="text-[11px] text-slate-500 mt-0.5">Antrepo ve DİR işlemlerinde %10-%20 indirimli teminat mektubu ayrıcalığı.</p>
        </div>
        <div className="p-3 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <span className="font-bold text-amber-700 dark:text-amber-400 block">Eksik Belgeyle Beyan</span>
          <p className="text-[11px] text-slate-500 mt-0.5">Fatura veya menşe belgesini tescilden sonra ibraz etme kolaylığı.</p>
        </div>
      </div>

      {/* Criteria Audit List */}
      <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 mb-2">
          AEO / YYS 8 Temel Denetim Kriteri & Öz Değerlendirme
        </h3>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {questions.map((q) => (
            <div key={q.id} className="py-3 flex items-start justify-between gap-4 text-xs">
              <div className="space-y-1 flex-1">
                <div className="flex items-center gap-2">
                  <span className="px-1.5 py-0.5 rounded font-mono text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {q.category}
                  </span>
                  <h4 className="font-bold text-slate-900 dark:text-slate-100">{q.title}</h4>
                  <span className="text-[10px] text-slate-400 font-mono">Ağırlık: %{q.weight}</span>
                </div>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">{q.description}</p>
                <p className="text-[11px] text-blue-700 dark:text-blue-400 font-mono">
                  Gereken Kanıt: {q.requiredProof}
                </p>
              </div>

              <div className="shrink-0 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggle(q.id)}
                  className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer transition-all ${
                    q.isCompliant
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'bg-rose-100 text-rose-800 hover:bg-rose-200 dark:bg-rose-950 dark:text-rose-300'
                  }`}
                >
                  {q.isCompliant ? 'Uyumlu (Sağlandı)' : 'Eksik (Uyumsuz)'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
