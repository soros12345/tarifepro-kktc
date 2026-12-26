import { TariffItem } from '../types/tariff';

export interface ComplianceFactor {
  title: string;
  description: string;
  severity: 'kritik' | 'uyari' | 'bilgi';
  deduction: number;
  relatedRegulation?: string;
}

export interface ComplianceAuditResult {
  score: number; // 0 - 100
  riskLevel: 'dusuk' | 'orta' | 'yuksek';
  riskLabel: string;
  colorClass: {
    badge: string;
    text: string;
    border: string;
    bg: string;
    dot: string;
  };
  summary: string;
  inspectionLane: 'Yeşil Hat (Muayenesiz Geçiş)' | 'Sarı Hat (Belge Kontrolü)' | 'Kırmızı Hat (Fiziki Muayene)';
  factors: ComplianceFactor[];
  applicableRegulations: string[];
}

export function computeComplianceScore(item: TariffItem): ComplianceAuditResult {
  let score = 100;
  const factors: ComplianceFactor[] = [];
  const applicableRegulations: string[] = [];

  const chapter = parseInt(item.chapterCode || '0', 10);
  const desc = item.description.toLowerCase();
  const rawCode = item.rawCode || item.gtip.replace(/\./g, '');
  const t = item.taxes;

  // 1. Controls check
  item.controls.forEach((ctrl) => {
    if (ctrl.type === 'Kota / Yasak' || ctrl.severity === 'kritik') {
      const deduction = 20;
      score -= deduction;
      factors.push({
        title: ctrl.type,
        description: ctrl.summary,
        severity: 'kritik',
        deduction,
        relatedRegulation: ctrl.reference,
      });
      applicableRegulations.push(ctrl.type);
    } else if (ctrl.severity === 'uyari') {
      const deduction = 10;
      score -= deduction;
      factors.push({
        title: ctrl.type,
        description: ctrl.summary,
        severity: 'uyari',
        deduction,
        relatedRegulation: ctrl.reference,
      });
      applicableRegulations.push(ctrl.type);
    } else {
      factors.push({
        title: ctrl.type,
        description: ctrl.summary,
        severity: 'bilgi',
        deduction: 0,
        relatedRegulation: ctrl.reference,
      });
    }
  });

  // 2. High FİF (Fiyat İstikrar Fonu) Check (23/1983 Yasası)
  if (t.fif >= 30) {
    const deduction = 15;
    score -= deduction;
    factors.push({
      title: `Yüksek FİF Oranı (%${t.fif})`,
      description: 'Yerli üretimi koruma amacıyla yüksek Fiyat İstikrar Fonu tahsil edilir.',
      severity: 'kritik',
      deduction,
      relatedRegulation: '23/1983 FİF Tüzüğü',
    });
    applicableRegulations.push('FİF Tüzüğü');
  } else if (t.fif > 0) {
    const deduction = 8;
    score -= deduction;
    factors.push({
      title: `FİF Tabi (%${t.fif})`,
      description: 'Eşya CIF kıymeti üzerinden fon kesintisine tabidir.',
      severity: 'uyari',
      deduction,
      relatedRegulation: '23/1983 FİF Tüzüğü',
    });
    applicableRegulations.push('FİF Tüzüğü');
  }

  // 3. Bandrol Check (51/2026 BRTK Bandrol Yasası & Tütün-Alkol Bandrolü)
  if (t.bandrol > 0) {
    const deduction = 8;
    score -= deduction;
    factors.push({
      title: `Bandrol Zorunluluğu (%${t.bandrol})`,
      description: '51/2026 Sayılı Yasa gereği ithalatta bandrol yapıştırma ve ücreti zorunludur.',
      severity: 'uyari',
      deduction,
      relatedRegulation: '51/2026 BRTK Bandrol Tüzüğü',
    });
    applicableRegulations.push('BRTK Bandrol Tüzüğü');
  }

  // 4. GTSF Check (Gelir ve Tüketimi Sınırlama Fonu)
  if (t.gtsf > 0) {
    const deduction = 8;
    score -= deduction;
    factors.push({
      title: `GTSF Ek Tüketim Fonu (%${t.gtsf})`,
      description: 'Lüks ve özel mallarda ek tüketim fonu tahakkuk eder.',
      severity: 'uyari',
      deduction,
      relatedRegulation: 'Gümrük GTSF Tüzüğü',
    });
  }

  // 5. High KDV (%20 Lüks / Özel)
  if (t.kdv >= 20) {
    const deduction = 5;
    score -= deduction;
    factors.push({
      title: 'En Yüksek KDV Dilimi (%20)',
      description: 'Alkol, tütün veya lüks tüketim cetveli kapsamında en üst KDV oranı uygulanır.',
      severity: 'bilgi',
      deduction,
      relatedRegulation: '47/1992 KDV Cetvelleri',
    });
  }

  // 6. Specific Chapter Customs Regulations (from 28 KKTC Tüzükleri)
  if (chapter === 22 || desc.includes('bira') || desc.includes('malt')) {
    const deduction = 15;
    score -= deduction;
    factors.push({
      title: 'Bira & Alkollü İçecek Tüzüğü',
      description: 'Alkol derecesi tespiti, Sağlık Dairesi analizi ve Tekel izni zorunludur.',
      severity: 'kritik',
      deduction,
      relatedRegulation: '1 Nolu Bira Tüzüğü',
    });
    applicableRegulations.push('Bira Tüzüğü');
  }

  if (chapter === 24 || desc.includes('tütün') || desc.includes('sigara')) {
    const deduction = 20;
    score -= deduction;
    factors.push({
      title: 'Tütün İmalatı ve Satışı Tüzüğü',
      description: 'Tekel izni, bandrol kontrolü ve resmi uyarı yazıları denetimi şarttır.',
      severity: 'kritik',
      deduction,
      relatedRegulation: '28 Nolu Tütün Tüzüğü',
    });
    applicableRegulations.push('Tütün Tüzüğü');
  }

  if (chapter === 87) {
    const deduction = 15;
    score -= deduction;
    factors.push({
      title: 'Motorlu Taşıtlar İthalat Yaş ve Direksiyon Tüzüğü',
      description: '5 yaş sınırı ve sağ direksiyon (RHD) uygunluğu aranır.',
      severity: 'kritik',
      deduction,
      relatedRegulation: 'Araç İthalat Tüzüğü',
    });
    applicableRegulations.push('Motorlu Araç Tüzüğü');
  }

  if (chapter === 30 || desc.includes('ilaç') || desc.includes('aşı')) {
    const deduction = 15;
    score -= deduction;
    factors.push({
      title: 'İlaç ve Eczacılık Tüzüğü',
      description: 'İlaç ve Eczacılık Dairesi ithal ruhsatı ve soğuk zincir teyidi zorunludur.',
      severity: 'kritik',
      deduction,
      relatedRegulation: 'İlaç İthalat Tüzüğü',
    });
    applicableRegulations.push('İlaç Tüzüğü');
  }

  if (chapter >= 1 && chapter <= 21 && (desc.includes('et') || desc.includes('süt') || desc.includes('tohum') || desc.includes('bitki'))) {
    const deduction = 10;
    score -= deduction;
    factors.push({
      title: 'Zirai Karantina ve Gıda Numune Tüzüğü',
      description: 'Gıda güvenliği için limanda numune alma ve Devlet Laboratuvarı analizi şarttır.',
      severity: 'uyari',
      deduction,
      relatedRegulation: 'Zirai Karantina Tüzüğü',
    });
    applicableRegulations.push('Zirai Karantina Tüzüğü');
  }

  if (rawCode.startsWith('8517') || desc.includes('telefon') || desc.includes('telsiz')) {
    const deduction = 12;
    score -= deduction;
    factors.push({
      title: 'BTHK Telekomünikasyon Cihazları Tüzüğü',
      description: 'BTHK tip onayı ve MCKS IMEI kayıt sistemine tescil zorunludur.',
      severity: 'uyari',
      deduction,
      relatedRegulation: 'BTHK Tip Onayı Tüzüğü',
    });
    applicableRegulations.push('BTHK Tüzüğü');
  }

  // Bound score between 20 and 100
  const finalScore = Math.max(20, Math.min(100, score));

  // Determine classification
  if (finalScore >= 80) {
    return {
      score: finalScore,
      riskLevel: 'dusuk',
      riskLabel: 'Yüksek Uyumluluk (Kolay Çekim)',
      colorClass: {
        badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
        text: 'text-emerald-600 dark:text-emerald-400',
        border: 'border-emerald-300 dark:border-emerald-800',
        bg: 'bg-emerald-50/50 dark:bg-emerald-950/20',
        dot: 'bg-emerald-500',
      },
      summary: 'Özel kısıtlama veya ağır fon yükü bulunmamaktadır. Standart beyanname tesciliyle hızlı gümrükleme yapılabilir.',
      inspectionLane: 'Yeşil Hat (Muayenesiz Geçiş)',
      factors,
      applicableRegulations: Array.from(new Set(applicableRegulations)),
    };
  }

  if (finalScore >= 55) {
    return {
      score: finalScore,
      riskLevel: 'orta',
      riskLabel: 'Şartlı İthalat (Ön İzin / Fonlu)',
      colorClass: {
        badge: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
        text: 'text-amber-600 dark:text-amber-400',
        border: 'border-amber-300 dark:border-amber-800',
        bg: 'bg-amber-50/50 dark:bg-amber-950/20',
        dot: 'bg-amber-500',
      },
      summary: 'Ticaret Dairesi ön izni, FİF fonu, bandrol veya analiz belgesi gerektirir. Yükleme öncesi izinlerin tamamlanması tavsiye edilir.',
      inspectionLane: 'Sarı Hat (Belge Kontrolü)',
      factors,
      applicableRegulations: Array.from(new Set(applicableRegulations)),
    };
  }

  return {
    score: finalScore,
    riskLevel: 'yuksek',
    riskLabel: 'Kritik Denetim (Sıkı Kontrol / Kısıtlı)',
    colorClass: {
      badge: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300',
      text: 'text-rose-600 dark:text-rose-400',
      border: 'border-rose-300 dark:border-rose-800',
      bg: 'bg-rose-50/50 dark:bg-rose-950/20',
      dot: 'bg-rose-500',
    },
    summary: 'Ağır mevzuat kısıtları, Sağlık/Tarım ruhsatı, kota veya yüksek fon yükü mevcuttur. Limanda fiziki muayene ve laboratuvar testi zorunludur.',
    inspectionLane: 'Kırmızı Hat (Fiziki Muayene)',
    factors,
    applicableRegulations: Array.from(new Set(applicableRegulations)),
  };
}
