import {useEffect,useMemo,useRef,useState} from 'react'
import {Anchor,Moon,Search,ShieldCheck,Sun,Upload,Wallet,X} from 'lucide-react'
import type {AppModuleId} from '../types/tariff'
import {clean38} from '../utils/memory38'

interface TopBarProps {
 activeModule:AppModuleId;onSelectModule:(mod:AppModuleId)=>void;onOpenWorkflow:(id:string)=>void;theme:'light'|'dark';onToggleTheme:()=>void;onOpenImport:()=>void;openDossiersCount?:number;overdraftCount?:number
}
export type DomainCategory = 'home' | 'beyan' | 'tarife' | 'mevzuat' | 'tax' | 'lojistik' | 'erp' | 'system';

export interface NavItem {
  id: AppModuleId;
  label: string;
  category: DomainCategory;
  badge?: string;
  badgeColor?: string;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Genel bakış', category: 'home' },
  { id: 'declaration', label: 'Beyanname Hazırla', category: 'beyan' },
  { id: 'multi_declaration', label: 'Toplu Beyan Hazırlama', category: 'beyan' },
  { id: 'preflight', label: 'Beyan Ön Kontrolü', category: 'beyan' },
  { id: 'gbs_portal', label: 'GBS Portalı', category: 'beyan' },
  { id: 'transit_procedures', label: 'Transit (T1/T2) Takip', category: 'lojistik' },
  { id: 'sanctions_screening', label: 'Yaptırım Taraması', category: 'mevzuat' },
  { id: 'rules_of_origin', label: 'Menşe Kuralları', category: 'mevzuat' },
  { id: 'user_profile', label: 'Kullanıcı Profili', category: 'system' },
  { id: 'notification', label: 'Bildirimler', category: 'system' },
  { id: 'payment_gateway', label: 'Ödeme Geçidi', category: 'erp' },
  { id: 'multi_tenant', label: 'Çoklu Vezne / Şirket', category: 'erp' },
  { id: 'document_archive', label: 'Belge Arşivi / OCR', category: 'beyan' },
  { id: 'cost_profitability', label: 'Maliyet & Karlılık', category: 'erp' },
  { id: 'report_center', label: 'Rapor Merkezi', category: 'erp' },
  { id: 'fx_rate_center', label: 'Kur & Döviz Merkezi', category: 'mevzuat' },
  { id: 'alert_center', label: 'Uyarı & Bildirim', category: 'system' },
  { id: 'access_control', label: 'Kullanıcı & Yetki', category: 'system' },
  { id: 'pwa_support', label: 'Mobil / PWA', category: 'system' },
  { id: 'quality_ci', label: 'Test & Kalite', category: 'system' },
  { id: 'api_gateway', label: 'API Entegrasyonu', category: 'erp' },
  { id: 'legislation_archive', label: 'Mevzuat Arşivi', category: 'mevzuat' },
  { id: 'tariff_compare', label: 'Tarife Karşılaştırma', category: 'tarife' },
  { id: 'origin_preference', label: 'Menşe & Tercih', category: 'mevzuat' },
  { id: 'bans_restrictions', label: 'Yasak & Kısıt', category: 'mevzuat' },
  { id: 'tax_base_calculator', label: 'KDV & Vergi Matrahı', category: 'tax' },
  { id: 'document_requirements', label: 'Belge Gereksinimleri', category: 'beyan' },
  { id: 'risk_audit', label: 'Risk & Denetim', category: 'mevzuat' },
  { id: 'tariff_updates', label: 'Güncel Tarife', category: 'tarife' },
  { id: 'legislation_search', label: 'Mevzuat Arama', category: 'mevzuat' },
  { id: 'export_origin', label: 'KTTO Menşe / EUR.1', category: 'beyan' },
  { id: 'tariff', label: 'Tarife Cetveli ve Arama', category: 'tarife' },
  { id: 'gtip360', label: 'GTİP 360°', category: 'tarife' },
  { id: 'expert', label: 'GTİP Uzmanlık Merkezi', category: 'tarife' },
  { id: 'goods_index', label: 'Eşya Fihristi (A–Z)', category: 'tarife' },
  { id: 'comparator', label: 'Çoklu GTİP Kıyasla', category: 'tarife' },
  { id: 'ai', label: 'GTİP Sınıflandırma Asistanı', category: 'tarife' },
  { id: 'btb', label: 'Bağlayıcı Tarife Kararları', category: 'tarife' },
  { id: 'lawdesk', label: 'Mevzuat ve Denetim Merkezi', category: 'mevzuat' },
  { id: 'audit', label: 'Mevzuat Denetimi', category: 'mevzuat' },
  { id: 'permits', label: 'İzin & Kurumlar', category: 'mevzuat' },
  { id: 'legislation', label: 'Mevzuat & Menşe', category: 'mevzuat' },
  { id: 'aeo', label: 'Yetkilendirilmiş Yükümlü (AEO)', category: 'mevzuat' },
  { id: 'petitions', label: 'İtiraz & Dilekçe', category: 'mevzuat' },
  { id: 'calculator', label: 'Vergi Hesapla', category: 'tax' },
  { id: 'valuation', label: 'Emsal Kıymet Riski', category: 'tax' },
  { id: 'optimizer', label: 'Maliyet & Rejim', category: 'tax' },
  { id: 'penalties', label: 'Ceza Hesapla', category: 'tax' },
  { id: 'currency_risk', label: 'Kur Riski', category: 'tax' },
  { id: 'dossiers', label: 'İş Dosyaları', category: 'lojistik' },
  { id: 'manifest', label: 'Gemi & Konteyner Takip', category: 'lojistik' },
  { id: 'warehouse', label: 'Antrepo Takip', category: 'lojistik' },
  { id: 'logistics_fleet', label: 'Ro-Ro & Filo Seferleri', category: 'lojistik' },
  { id: 'demurrage', label: 'Liman Ardiye & Demuraj', category: 'lojistik' },
  { id: 'guarantees', label: 'Gümrük Teminatları', category: 'lojistik' },
  { id: 'customs_lab', label: 'Gümrük Laboratuvarı', category: 'lojistik' },
  { id: 'letter_of_credit', label: 'Akreditif (UCP 600)', category: 'lojistik' },
  { id: 'auto_dealership', label: 'Araç İthalatı ve Galeri', category: 'lojistik' },
  { id: 'office', label: 'Müşteri ve Ofis Yönetimi', category: 'erp' },
  { id: 'ledger', label: 'Müşteri Cari & Avans', category: 'erp' },
  { id: 'voucher', label: 'Masraf Dekontu', category: 'erp' },
  { id: 'accounting_export', label: 'Muhasebe Aktarım (ERP)', category: 'erp' },
  { id: 'system50', label: 'Sistem ve Denetim', category: 'system' },
  { id: 'saved', label: 'Kayıtlılar ve Geçmiş', category: 'system' },
];

export const DOMAIN_TABS:{id:DomainCategory,label:string,icon:string}[]=[
  {id:'home',label:'Kontrol Merkezi',icon:'⌂'},
  {id:'beyan',label:'Beyanname',icon:'01'},
  {id:'tarife',label:'Tarife ve GTİP',icon:'02'},
  {id:'mevzuat',label:'Mevzuat',icon:'03'},
  {id:'tax',label:'Vergi ve Kıymet',icon:'04'},
  {id:'lojistik',label:'Operasyon',icon:'05'},
  {id:'erp',label:'Müşavirlik ve Finans',icon:'06'},
  {id:'system',label:'Raporlar ve Sistem',icon:'07'},
];


const keywords:Partial<Record<AppModuleId,string>>={declaration:'fatura evrak belge yükleme ithalat OCR beyanname taslak tek tuş',multi_declaration:'on beyan paralel klasör toplu dosya sıra',gbs_portal:'gümrük bilgi sistemi portal gbs',tariff:'hs eşya tarife kod gtip ürün',gtip360:'sınıflandırma gtip emsal',permits:'kurum devlet daire izin yasak sağlık sertifika',lawdesk:'resmi gazete yasa tüzük mevzuat pdf',calculator:'kdv fif stopaj gümrük vergisi hesap',saved:'favori geçmiş kayıt arşiv',dossiers:'dosya müşteri iş takip',system50:'sistem yedekleme denetim ayarlar',ledger:'cari hesap borç avans'}
export const searchModules=(q:string)=>{const terms=clean38(q).split(' ').filter(Boolean);return NAV_ITEMS.filter(n=>terms.every(t=>clean38(n.label+' '+n.id+' '+(DOMAIN_TABS.find(x=>x.id===n.category)?.label||'')+' '+(keywords[n.id]||'')).includes(t)))}
// The four operational groups from the 24 December workspace, with the later modules retained.
export const WORKSPACE_GROUPS:{id:string;label:string;modules:AppModuleId[]}[]=[
 {id:'erp',label:'Gümrük ERP & Cari',modules:['office','gbs_portal','dossiers','ledger','voucher','accounting_export','payment_gateway','multi_tenant','cost_profitability','report_center','api_gateway','user_profile','notification','access_control','alert_center','pwa_support','quality_ci','home','system50']},
 {id:'tarife',label:'Tarife & Beyan',modules:['declaration','tariff','gtip360','expert','goods_index','calculator','multi_declaration','auto_dealership','preflight','comparator','ai','document_archive','tariff_compare','tariff_updates','document_requirements','tax_base_calculator']},
 {id:'mevzuat',label:'Mevzuat & Denetim',modules:['lawdesk','audit','valuation','btb','aeo','permits','legislation','penalties','optimizer','sanctions_screening','rules_of_origin','fx_rate_center','legislation_archive','origin_preference','bans_restrictions','risk_audit','legislation_search']},
 {id:'lojistik',label:'Liman & Lojistik',modules:['logistics_fleet','demurrage','manifest','guarantees','customs_lab','letter_of_credit','warehouse','petitions','export_origin','currency_risk','saved','transit_procedures']},
]
const workspaceIcons=[Wallet,Search,ShieldCheck,Anchor]
export function TopBar({activeModule,onSelectModule,onOpenWorkflow,theme,onToggleTheme,onOpenImport,openDossiersCount=0,overdraftCount=0}:TopBarProps){
 const current=WORKSPACE_GROUPS.find(g=>g.modules.includes(activeModule))||WORKSPACE_GROUPS[1]
 const [query,setQuery]=useState('')
 const searchRef=useRef<HTMLDialogElement>(null),inputRef=useRef<HTMLInputElement>(null),moduleNav=useRef<HTMLElement>(null)
 const results=useMemo(()=>searchModules(query),[query])
 function openSearch(){if(!searchRef.current?.open){setQuery('');searchRef.current?.showModal();requestAnimationFrame(()=>inputRef.current?.focus())}}
 useEffect(()=>{const handler=(e:KeyboardEvent)=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openSearch()}};window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler)},[])
 useEffect(()=>{const el=moduleNav.current;const button=el?.querySelector<HTMLButtonElement>('[aria-current="page"]');if(el&&button){const a=el.getBoundingClientRect(),b=button.getBoundingClientRect();if(b.left<a.left||b.right>a.right)el.scrollLeft+=b.left-a.left}},[activeModule])
 function select(id:AppModuleId){searchRef.current?.close();onSelectModule(id)}
 function workflow(id:string){searchRef.current?.close();onOpenWorkflow(id)}
 return <>
 <header className="tp-header tp-corporate-header no-print">
  <div className="tp-corporate-top">
   <button type="button" className="tp-corporate-brand" onClick={()=>select('home')} aria-label="TarifePro genel bakış"><span className="tp-corporate-logo">TP</span><span><strong>TarifePro</strong><small>KKTC Gümrük ERP</small></span></button>
   <nav className="tp-corporate-domains" aria-label="Ana menü">{WORKSPACE_GROUPS.map((group,i)=>{const Icon=workspaceIcons[i];return <button className={current.id===group.id?'is-current':''} key={group.id} type="button" aria-current={current.id===group.id?'true':undefined} onClick={()=>{if(current.id!==group.id)select(group.modules[0])}}><Icon size={16}/><span>{group.label}</span>{group.id==='erp'&&overdraftCount>0&&<span className="tp-domain-count">{overdraftCount}</span>}</button>})}</nav>
   <div className="tp-corporate-actions"><button type="button" className="tp-corporate-action" aria-label="Modül ara" title="Tüm modüllerde ara (Ctrl+K)" onClick={openSearch}><Search size={17}/><span>Ara</span><kbd>Ctrl K</kbd></button><button type="button" className="tp-corporate-action" aria-label={theme==='dark'?'Aydınlık temaya geç':'Koyu temaya geç'} onClick={onToggleTheme}>{theme==='dark'?<Sun size={17}/>:<Moon size={17}/>}</button><button className="tp-corporate-action tp-corporate-import" onClick={onOpenImport} aria-label="Tarife cetveli yükle"><Upload size={17}/><span>Veri yükle</span></button></div>
  </div>
  <div className="tp-corporate-sub"><div className="tp-corporate-sub-inner">
   <nav className="tp-corporate-modules" ref={moduleNav} aria-label="Alt modül menüsü">{current.modules.map(id=>{const n=NAV_ITEMS.find(n=>n.id===id)!;return <button key={id} type="button" className={activeModule===id?'is-active':''} aria-current={activeModule===id?'page':undefined} onClick={()=>select(id)}>{n.label}{id==='dossiers'&&openDossiersCount>0&&<span className="tp-domain-count">{openDossiersCount}</span>}</button>})}{current.id==='tarife'&&<button onClick={()=>workflow('gbs64')}>GBS veri ve belge aktarımı</button>}</nav>
   <label className="tp-corporate-select"><span>Tüm modüller</span><select aria-label="Modüle git" value={activeModule} onChange={e=>select(e.target.value as AppModuleId)}>{NAV_ITEMS.map(n=><option key={n.id} value={n.id}>{n.label}</option>)}</select></label>
  </div></div>
 </header>
 <dialog ref={searchRef} className="tp-search-dialog no-print" aria-label="Modül arama" onClick={e=>{if(e.target===searchRef.current)searchRef.current.close()}}>
 <div className="tp-search-field"><Search size={22}/><input ref={inputRef} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Modül, işlem veya konu ara…" aria-label="Modül ara" onKeyDown={e=>{if(e.key==='Enter'&&results.length){e.preventDefault();select(results[0].id)}}}/><button className="tp-icon-button" aria-label="Aramayı kapat" onClick={()=>searchRef.current?.close()}><X size={20}/></button></div>
 <div className="tp-search-results">{!query.trim()&&<div className="tp-search-shortcuts"><p>Hızlı işlemler</p><button onClick={()=>select('declaration')}>Beyanname hazırla</button><button onClick={()=>workflow('guide66')}>Rehberli beyan</button><button onClick={()=>workflow('gbs64')}>GBS veri ve belge aktarımı</button><button onClick={()=>select('multi_declaration')}>Toplu beyan</button></div>}{results.length===0?<p className="tp-search-empty">Sonuç bulunamadı. Farklı bir terim deneyin.</p>:WORKSPACE_GROUPS.map((g,i)=>{const filtered=g.modules.map(id=>results.find(n=>n.id===id)).filter((n):n is NavItem=>!!n),Icon=workspaceIcons[i];return filtered.length>0&&<div key={g.id}><p className="tp-search-category">{g.label}</p>{filtered.map(n=><button key={n.id} onClick={()=>select(n.id)} className="tp-result"><Icon size={18}/><span>{n.label}</span></button>)}</div>})}</div>
 </dialog></>
}
