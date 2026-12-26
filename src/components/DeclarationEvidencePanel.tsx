import { getItemAuthorities } from '../utils/kktcTariffRules';
import { stripGtipDots } from '../utils/searchEngine';
import type { DeclarationLineItem, PermitReview, TariffItem } from '../types/tariff';
import { vehicleDocuments } from '../data/customsLaw';

const permitRules = 'https://mevzuat.gov.ct.tr/Portals/48/ITHALATI%20ve%20IHRACATI%28Duzenleme%20ve%20Denetim%29%20TUZUGU_1.pdf';
const tradeApplications = 'https://ticaret.gov.ct.tr/ONL%C4%B0NE-%C4%B0%C5%9ELEMLER';
const input = 'rounded border bg-transparent px-2 py-1';

export function DeclarationEvidencePanel({ lines, items, context, reviews, onReview }: {
  lines: DeclarationLineItem[];
  items: Map<string, TariffItem>;
  context: string;
  reviews: Record<string, PermitReview>;
  onReview: (key: string, review: PermitReview) => void;
}) {
  const checkedCodes = new Set<string>();
  return <section className="space-y-3 rounded-lg border border-slate-300 p-4 dark:border-slate-700">
    <h2 className="font-semibold">GTİP’e bağlı izin ve belge listesi</h2>
    <p className="text-xs">İthalat ön kontrolü · {context}. Kurum eşleşmeleri inceleme önerisidir. Eşya tanımını ve ön izin kapsamını kaynaktan teyit edin.</p>
    {lines.length === 0 && <p className="text-sm">Cetvelden GTİP seçilen kalemler burada gösterilir.</p>}
    {lines.map((line) => {
      const code = stripGtipDots(line.gtip);
      const item = line.confirmedGtip === line.gtip ? items.get(code) : undefined;
      if (!item) return <p className="text-xs" key={line.id}>Kalem {line.lineNo} · İzin kontrolü için GTİP’i cetvelden seçin.</p>;
      if (checkedCodes.has(code)) return null;
      checkedCodes.add(code);
      const authorities = getItemAuthorities(item);
      return <details className="rounded border p-3 text-sm" key={code}>
        <summary className="cursor-pointer font-semibold">{item.gtip} · {item.description} · {authorities.length} kontrol</summary>
        {authorities.length === 0 && <p>Bu eşya için kayıtlı kurum eşleşmesi yok. Gereklilikleri tüzük listesinden kontrol edin.</p>}
        <ul className="space-y-3">
          {authorities.map((authority) => {
            const vehicle = ['8702', '8703', '8704', '8705', '8711'].includes(item.headingCode) && authority.id === 'ticaret';
            const key = [context, code, authority.id, authority.department].join('|');
            const review = reviews[key] ?? { state: 'missing', reference: '' };
            const plantHealth = authority.department === 'Tarım Dairesi' && /^0[6-9]/.test(code);
            const label = vehicle ? 'Araç ithal izni, fatura ve kayıt / ihracat belgesi'
              : plantHealth ? 'Bitki sağlık sertifikası ve gerekiyorsa ön izin'
              : authority.id === 'veteriner' ? 'Veteriner sağlık belgesi ve gerekiyorsa ön izin'
              : authority.permitStage + ' · Belge kapsamını teyit edin';
            const stage = vehicle ? 'İthalat öncesi izin kontrolü' : authority.permitStage;
            return <li key={key} className="space-y-1 border-t pt-2">
              <strong>{authority.department}</strong>
              <p>{label} · Aşama: {stage}</p>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <label>Belge durumu <select className={input} value={review.state}
                  onChange={(event) => onReview(key, { ...review, state: event.target.value as PermitReview['state'] })}>
                  <option value="missing">Eksik</option><option value="added">Eklendi</option>
                  <option value="verified" disabled={!review.reference.trim()}>Teyit edildi</option>
                  <option value="inapplicable" disabled={!review.reference.trim()}>Kapsam dışı · gerekçeli</option>
                </select></label>
                <label>Belge no / teyit gerekçesi <input className={input} maxLength={160} value={review.reference}
                  onChange={(event) => onReview(key, { reference: event.target.value,
                    state: review.state === 'missing' ? 'missing' : 'added' })} /></label>
                <a className="underline" href={vehicle ? vehicleDocuments : permitRules} target="_blank" rel="noreferrer">Resmî kaynak</a>
                {(vehicle || authority.id === 'ticaret') && <a className="underline" href={tradeApplications} target="_blank" rel="noreferrer">Başvuru</a>}
              </div>
            </li>;
          })}
        </ul>
      </details>;
    })}
    <a className="text-xs underline" href={permitRules} target="_blank" rel="noreferrer">Ön izin tüzüğü ve kurum listeleri</a>
  </section>;
}
