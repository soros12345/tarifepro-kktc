export type DossierStatus =
  | 'order'        // 1. Yeni İş Emri & Evrak Kabul
  | 'permits'      // 2. Ön İzin & Kurum İncelemesi (Tarım, Ticaret, BTHK)
  | 'preflight'    // 3. Pre-Flight & Beyanname Tescil Aşaması
  | 'inspection'   // 4. Vezne Tahakkuk & Gümrük Muayene (Sarı/Kırmızı/Yeşil Hat)
  | 'port_release' // 5. Liman Ardiye, Ordino & Kapı Çıkış
  | 'billing'      // 6. Masraf Dekontu Tanzimi & Avans Mahsubu
  | 'closed';      // 7. Tamamlandı & Dijital Arşiv

export type CustomsRegime =
  | 'ithalat'
  | 'ihracat'
  | 'antrepo'
  | 'transit'
  | 'gecici_kabul';

export type TransportMode = 'deniz' | 'hava' | 'kara';

export type InspectionHat = 'yesil' | 'sari' | 'kirmizi' | 'mavi';

export interface DossierDocument {
  id: string;
  name: string;
  type: 'fatura' | 'konsey' | 'ceki' | 'on_izin' | 'vekalet' | 'atr_eur1' | 'diger';
  uploaded: boolean;
  referenceNo?: string;
  issueDate?: string;
  notes?: string;
}

export interface DossierExpenseItem {
  id: string;
  category: 'vergi' | 'liman' | 'harc' | 'lojistik' | 'komisyon';
  title: string;
  receiptNo: string;
  receiptDate: string;
  amountTry: number;
  paidByBroker: boolean;
}

export interface CustomsDossier {
  id: string;
  dossierNo: string; // e.g. DOS-2026/0418
  clientName: string;
  clientTaxNo: string;
  clientPhone?: string;
  clientEmail?: string;
  regime: CustomsRegime;
  customsOffice: string; // Gazimağusa Liman, Girne Liman, Ercan Havalimanı, vb.
  transportMode: TransportMode;
  vesselName?: string;
  billOfLadingNo?: string;
  containerNos: string[];
  primaryGtip: string;
  goodsDescription: string;
  cifCurrency: 'EUR' | 'USD' | 'GBP' | 'JPY' | 'TRY';
  cifAmount: number;
  exchangeRate: number; // Cur to TRY
  cifTry: number;
  status: DossierStatus;
  inspectionHat: InspectionHat;
  declarationNo?: string;
  registeredDate?: string;
  
  // Financial Tracking
  advanceReceivedTry: number;
  totalTaxesPaidTry: number;
  totalPortFeesPaidTry: number;
  otherExpensesPaidTry: number;
  commissionFeeTry: number;
  commissionVatRate: number;
  
  // Computed balance: advanceReceivedTry - (totalTaxesPaidTry + totalPortFeesPaidTry + otherExpensesPaidTry + commissionFeeTry * (1 + commissionVatRate/100))
  // positive = remaining advance; negative = client owes money to broker
  
  documents: DossierDocument[];
  expenses: DossierExpenseItem[];
  notes: string;
  assignedBroker: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClientLedgerAccount {
  clientId: string;
  companyName: string;
  taxNo: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  creditLimitTry: number;
  currentBalanceTry: number; // >0: Müvekkil Avansı Mevcut (Alacaklı), <0: Müvekkil Borçlu
  totalAdvancesTry: number;
  totalDisbursementsTry: number;
  totalCommissionsTry: number;
  openDossiersCount: number;
  totalDossiersCount: number;
}

export type LedgerTransactionType =
  | 'avans_tahsilati'
  | 'gumruk_vergisi'
  | 'liman_masrafi'
  | 'komisyon_faturasi'
  | 'bakiye_iadesi'
  | 'diger_harc';

export interface LedgerTransaction {
  id: string;
  clientId: string;
  clientName: string;
  dossierId?: string;
  dossierNo?: string;
  date: string;
  type: LedgerTransactionType;
  description: string;
  documentRefNo: string; // Dekont no, Tahsilat no, Vezne makbuz no
  paymentMethod: 'banka_havale' | 'nakit' | 'kredi_karti' | 'cek';
  debitTry: number;  // Borç (Müvekkil adına yapılan masraf / fatura edilen bedel)
  creditTry: number; // Alacak (Müvekkilin ödediği avans / yatırılan tutar)
  balanceAfterTry: number;
}

export type AccountingExportFormat = 'logo' | 'mikro' | 'netsis' | 'standard_csv';

export interface AccountingJournalEntry {
  id: string;
  dossierNo: string;
  date: string;
  accountCode: string;
  accountName: string;
  description: string;
  debitTry: number;
  creditTry: number;
  documentRef: string;
}
