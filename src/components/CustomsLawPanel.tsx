import { useState } from 'react';
import { gazette, lawCards, lawChanges, lawReviewedOn, matchLawChange } from '../data/customsLaw';
import type { CustomsDossier } from '../types/dossier';
import { normalizeTr } from '../utils/searchEngine';

export function CustomsLawPanel({ dossiers, selectedGtip }: { dossiers: CustomsDossier[]; selectedGtip?: string }) {
  const [query, setQuery] = useState('');
  const [regime, setRegime] = useState('');
  const [onlyCurrent, setOnlyCurrent] = useState(false);
  const term = normalizeTr(query);
  const gtip = /^[\d.\s]+$/.test(query.trim()) ? query.replace(/\D/g, '') : '';
  const cards = lawCards.filter((card) => (!regime || card.regimes.includes(regime)) &&
    (!term || (gtip ? !card.prefixes.length || card.prefixes.some((prefix) => gtip.startsWith(prefix) || prefix.startsWith(gtip))
      : term.split(' ').every((token) => normalizeTr(Object.values(card).flat().join(' ')).includes(token)))));
  const open = dossiers.filter((dossier) => dossier.status !== 'closed');
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Nicosia' }).format(new Date());

  return <section className="space-y-4 rounded-lg border border-slate-300 p-4 dark:border-slate-700">
    <h2 className="font-semibold">KKTC gümrük mevzuatı kaynakları</h2>
    <p className="text-xs">Kaynak inceleme tarihi {lawReviewedOn}. Hesapta kullanmadan önce uygulanabilir maddeyi ve sonraki değişiklikleri teyit edin.</p>
    <div className="flex flex-wrap gap-3 text-sm">
      <label>Mevzuat ara <input className="rounded border p-1" type="search" value={query}
        placeholder="GTİP, ürün, kurum veya tüzük" onChange={(event) => setQuery(event.target.value)} /></label>
      <label>Rejim / konu <select className="rounded border p-1" value={regime}
        onChange={(event) => setRegime(event.target.value)}>
        <option value="">Tümü</option>{['İthalat', 'İhracat', 'Antrepo', 'Araç'].map((name) => <option key={name}>{name}</option>)}
      </select></label>
      {selectedGtip && <button className="rounded border px-2" type="button" onClick={() => setQuery(selectedGtip)}>Seçili GTİP ile ara</button>}
    </div>
    {!cards.length && <p className="text-sm">Eşleşen mevzuat kartı yok.</p>}
    <div className="grid gap-3 md:grid-cols-2">
      {cards.map((card) => <article key={card.title} className="rounded border p-3 text-sm">
        <h3 className="font-semibold">{card.title}</h3>
        <p>{card.type} · {card.authority}</p>
        <p>{card.reference}</p>
        <p>{card.dates}</p>
        <p className="my-1">{card.summary}</p>
        <a className="underline" href={card.url} target="_blank" rel="noreferrer">Resmî metin</a>
      </article>)}
    </div>
    <h2 className="font-semibold">Değişiklikler ve açık dosya eşleşmeleri</h2>
    <p className="text-xs">İncelenerek eklenen yayımlar. Eşleşmeler dosyanın birincil GTİP ve rejimine göre ön kontrol sağlar.</p>
    <label className="text-xs"><input type="checkbox" checked={onlyCurrent} onChange={(event) => setOnlyCurrent(event.target.checked)} /> Süresi sona eren geçici düzenlemeleri gizle</label>
    {lawChanges.filter((change) => !onlyCurrent || !change.until || change.until >= today).map((change) => {
      const matches = open.filter((dossier) => matchLawChange(change, dossier.primaryGtip, dossier.regime, dossier.registeredDate || today));
      const expired = change.until && change.until < today;
      return <details key={change.id} className="rounded border p-3 text-sm">
        <summary className="cursor-pointer font-semibold">
          {change.title} · {change.id} · {expired ? 'Geçici süre sona erdi' : 'Sonraki değişiklikleri teyit edin'} · {matches.length} dosya
        </summary>
        <p className="mt-2">Yayım {change.published} · Başlangıç {change.from}{change.until && ' · Son gün ' + change.until}</p>
        <p>GTİP kapsamı için inceleme: {change.prefixes.join(', ')}</p>
        <div className="my-2 grid gap-2 sm:grid-cols-2">
          <div className="rounded border p-2"><strong>Önceki uygulama için kontrol</strong><p>{change.before}</p>
            <a className="underline" href={change.previousUrl} target="_blank" rel="noreferrer">Önceki veya birleştirilmiş kaynak</a></div>
          <div className="rounded border p-2"><strong>Yayımlanan değişiklik</strong><p>{change.after}</p>
            <a className="underline" href={change.url} target="_blank" rel="noreferrer">Değişiklik metni</a></div>
        </div>
        {matches.length > 0 && <ul className="list-disc pl-5">{matches.map((dossier) =>
          <li key={dossier.id}>{dossier.dossierNo} · {dossier.primaryGtip} · {dossier.registeredDate || 'Tescil tarihi eksik'}</li>)}</ul>}
      </details>;
    })}
    <p className="text-xs"><a className="underline" href={gazette} target="_blank" rel="noreferrer">Yeni yayımlar için Resmî Gazete’yi aç</a></p>
  </section>;
}
