import {FundReview671} from './components/FundReview671'
import {Hub50} from './Hub50'
import {Gtip35} from './Gtip35'
import {Office32} from './Office32'
import {Law31} from './Law31'
import {Expert29} from './Expert29'
import {records} from './utils/cloud';
import {Control,fx} from './Control';import {demo} from './utils/cloud';
import { TariffWorkbookPanel } from './components/TariffWorkbookPanel';
import { TariffPlanPanel } from './components/TariffPlanPanel';
import type { TariffPlan } from './utils/tariffPlan';
import { TariffEditionPanel } from './components/TariffEditionPanel';
import { readArchive } from './utils/tariffArchiveStorage';
import type { Edition } from './utils/tariffEdition';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AeoComplianceModule } from './components/AeoComplianceModule';
import { AutoDealershipImportModule } from './components/AutoDealershipImportModule';
import { AiClassifierModule } from './components/AiClassifierModule';
import { BindingTariffLibraryModule } from './components/BindingTariffLibraryModule';
import { BondedWarehouseModule } from './components/BondedWarehouseModule';
import { BrokerExpenseVoucherModule } from './components/BrokerExpenseVoucherModule';
import { ClientLedgerModule } from './components/ClientLedgerModule';
import { CurrencyRiskSimulatorModule } from './components/CurrencyRiskSimulatorModule';
import { CustomsGuaranteesModule } from './components/CustomsGuaranteesModule';
import { CustomsLabModule } from './components/CustomsLabModule';
import { DeclarationModule } from './components/DeclarationModule';
import { GoodsIndexModule } from './components/GoodsIndexModule';

import { DisputePetitionModule } from './components/DisputePetitionModule';
import { DossierWorkflowModule } from './components/DossierWorkflowModule';
import { DutyOptimizerModule } from './components/DutyOptimizerModule';
import { GeneralLedgerExportModule } from './components/GeneralLedgerExportModule';
import { GbsIntegrationModule } from './components/GbsIntegrationModule';
import { ImportModal } from './components/ImportModal';
import { LegislationAuditPanel } from './components/LegislationAuditPanel';
import { LegislationModule, LegislationSubTab } from './components/LegislationModule';
import { LetterOfCreditCheckerModule } from './components/LetterOfCreditCheckerModule';
import { LogisticsFleetModule } from './components/LogisticsFleetModule';
import { OriginCertificateModule } from './components/OriginCertificateModule';
import { PenaltiesCalculatorModule } from './components/PenaltiesCalculatorModule';
import { PermitsModule } from './components/PermitsModule';
import { PortDemurrageModule } from './components/PortDemurrageModule';
import { PreflightValidatorModule } from './components/PreflightValidatorModule';
import { SavedWorkspaceModule } from './components/SavedWorkspaceModule';
import { TariffComparatorModule } from './components/TariffComparatorModule';
import { TariffExplorer } from './components/TariffExplorer';
import { TaxCalculatorModule } from './components/TaxCalculatorModule';
import { TopBar } from './components/TopBar';
import { ValuationRiskModule } from './components/ValuationRiskModule';
import { VesselManifestBoardModule } from './components/VesselManifestBoardModule';
import { UserProfileModule } from './components/UserProfileModule';
import { NotificationModule } from './components/NotificationModule';
import { PaymentGatewayModule } from './components/PaymentGatewayModule';
import { TransitProceduresModule } from './components/TransitProceduresModule';
import { SanctionsScreeningModule } from './components/SanctionsScreeningModule';
import { RulesOfOriginModule } from './components/RulesOfOriginModule';
import { MultiTenantModule } from './components/MultiTenantModule';
import { DocumentArchiveModule } from './components/DocumentArchiveModule';
import { CostProfitabilityModule } from './components/CostProfitabilityModule';
import { ReportCenterModule } from './components/ReportCenterModule';
import { FxRateCenterModule } from './components/FxRateCenterModule';
import { AlertCenterModule } from './components/AlertCenterModule';
import { AccessControlModule } from './components/AccessControlModule';
import { PwaSupportModule } from './components/PwaSupportModule';
import { QualityCiModule } from './components/QualityCiModule';
import { ApiGatewayModule } from './components/ApiGatewayModule';
import { LegislationArchiveModule } from './components/LegislationArchiveModule';
import { TariffCompareModule } from './components/TariffCompareModule';
import { OriginPreferenceModule } from './components/OriginPreferenceModule';
import { BansRestrictionsModule } from './components/BansRestrictionsModule';
import { TaxBaseCalculatorModule } from './components/TaxBaseCalculatorModule';
import { DocumentRequirementsModule } from './components/DocumentRequirementsModule';
import { RiskAuditModule } from './components/RiskAuditModule';
import { TariffUpdatesModule } from './components/TariffUpdatesModule';
import { LegislationSearchModule } from './components/LegislationSearchModule';
import { INITIAL_CLIENTS, INITIAL_DOSSIERS, INITIAL_TRANSACTIONS } from './data/mockDossiers';
import { TGTC_BUILTIN_ITEMS } from './data/tgtcItems';
import { ClientLedgerAccount, CustomsDossier, LedgerTransaction } from './types/dossier';
import {
  AppModuleId,
  CalculationHistoryEntry,
  FavoriteGtip,
  SearchHistoryEntry,
  TariffItem,
  TaxCalculationInput,
} from './types/tariff';
import { loadOfficialTgtcCatalog } from './utils/catalogLoader';
import {
  loadCalcHistory,
  loadDeclarationDrafts,
  loadFavorites,
  loadImportedItems,
  loadSearchHistory,
  loadTheme,
  saveCalcHistory,
  saveFavorites,
  saveImportedItems,
  saveSearchHistory,
  saveTheme,
} from './utils/storage';

export default function App() {
  const [revision,refresh]=useState(0);
  const [review36,setReview36]=useState("")
  const [activeModule, setActiveModule] = useState<AppModuleId>(() => 'declaration');
  const [tariffPlans,setTariffPlans]=useState<TariffPlan[]>([]);
  useEffect(()=>{
    let active=true;
    readArchive('plans').then(plans=>{if(active)setTariffPlans(plans);}).catch(()=>{});
    return ()=>{active=false;};
  },[]);
  const addTariffPlan=(plan:TariffPlan)=>setTariffPlans(previous=>[plan,...previous.filter(row=>row.id!==plan.id)]);
  const [tariffEditions,setTariffEditions]=useState<Edition[]>([]);
  useEffect(()=>{
    let active=true;
    readArchive('editions').then(editions=>{if(active)setTariffEditions(editions);}).catch(()=>{});
    return ()=>{active=false;};
  },[]);
  const addTariffEdition=(edition:Edition)=>setTariffEditions(previous=>[edition,...previous.filter(row=>row.id!==edition.id)]);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());
  const [officialItems, setOfficialItems] = useState<TariffItem[]>([]);
  const [catalogLoading, setCatalogLoading] = useState<boolean>(true);
  const [catalogError,setCatalogError]=useState(false);
  const [importedItems, setImportedItems] = useState<TariffItem[]>(() => loadImportedItems());
  const [favorites, setFavorites] = useState<FavoriteGtip[]>(() => loadFavorites());
  const [calcHistory, setCalcHistory] = useState<CalculationHistoryEntry[]>(() => loadCalcHistory());
  const [searchHistory, setSearchHistory] = useState<SearchHistoryEntry[]>(() =>
    loadSearchHistory()
  );

  // Commercial Dossier & Ledger States
  const [dossiers, setDossiers] = useState<CustomsDossier[]>(() => {
    try {
      const stored = records.getItem('tarifepro_kktc_dossiers_v2');
      return stored ? JSON.parse(stored) : (demo?INITIAL_DOSSIERS:[]);
    } catch {
      return (demo?INITIAL_DOSSIERS:[]);
    }
  });

  const [clients, setClients] = useState<ClientLedgerAccount[]>(() => {
    try {
      const stored = records.getItem('tarifepro_kktc_clients_v2');
      return stored ? JSON.parse(stored) : (demo?INITIAL_CLIENTS:[]);
    } catch {
      return (demo?INITIAL_CLIENTS:[]);
    }
  });

  const [transactions, setTransactions] = useState<LedgerTransaction[]>(() => {
    try {
      const stored = records.getItem('tarifepro_kktc_transactions_v2');
      return stored ? JSON.parse(stored) : (demo?INITIAL_TRANSACTIONS:[]);
    } catch {
      return (demo?INITIAL_TRANSACTIONS:[]);
    }
  });

  const [selectedLedgerTaxNo, setSelectedLedgerTaxNo] = useState<string>('');
  const [voucherDossier, setVoucherDossier] = useState<CustomsDossier | null>(null);
  const [preflightDossier, setPreflightDossier] = useState<CustomsDossier | null>(null);

  useEffect(() => {
    let active = true;
    loadOfficialTgtcCatalog()
      .then((loaded) => {
        if (active) {
          setOfficialItems(loaded);
        }
      })
      .catch(() => {
        if(active)setCatalogError(true); // Keep the limited fallback visible, never imply full coverage.
      })
      .finally(() => {
        if (active) {
          setCatalogLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const allItems = useMemo(() => {
    const map = new Map<string, TariffItem>();
    for (let i = 0; i < officialItems.length; i++) {
      map.set(officialItems[i].gtip, officialItems[i]);
    }
    for (let i = 0; i < TGTC_BUILTIN_ITEMS.length; i++) {
      map.set(TGTC_BUILTIN_ITEMS[i].gtip, TGTC_BUILTIN_ITEMS[i]);
    }
    for (let i = 0; i < importedItems.length; i++) {
      map.set(importedItems[i].gtip, importedItems[i]);
    }
    return Array.from(map.values());
  }, [officialItems, importedItems]);

  const [selectedItem, setSelectedItem] = useState<TariffItem | null>(
    () => TGTC_BUILTIN_ITEMS.find((i) => i.gtip === '8507.60.00.00.00') ?? TGTC_BUILTIN_ITEMS[0]
  );
  const [calcActiveItem, setCalcActiveItem] = useState<TariffItem | null>(selectedItem);
  const [loadedCalcInput, setLoadedCalcInput] = useState<TaxCalculationInput | null>(null);
  const [explorerInitialQuery, setExplorerInitialQuery] = useState<string>('');
  const [aiInitialQuery, setAiInitialQuery] = useState<string>('');
  const [permitsInitialQuery, setPermitsInitialQuery] = useState<string>('');
  const [permitsFilterNonce, setPermitsFilterNonce] = useState<number>(0);
  const [legislationSubTab, setLegislationSubTab] = useState<LegislationSubTab>('exemptions');
  const [legislationSubTabNonce, setLegislationSubTabNonce] = useState<number>(0);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [disputeGtip, setDisputeGtip] = useState<string>('8703.22.90.00.00');
  const [disputeDifferenceTry, setDisputeDifferenceTry] = useState<number>(45000);

  // Sync dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const isFavorite = useCallback(
    (gtip: string) => favorites.some((f) => f.gtip === gtip),
    [favorites]
  );

  const handleToggleFavorite = (item: TariffItem) => {
    setFavorites((prev) => {
      const exists = prev.some((f) => f.gtip === item.gtip);
      const next = exists
        ? prev.filter((f) => f.gtip !== item.gtip)
        : [
            {
              gtip: item.gtip,
              description: item.description,
              chapterCode: item.chapterCode,
              folder: 'Genel',
              note: '',
              addedAt: new Date().toISOString(),
            },
            ...prev,
          ];
      saveFavorites(next);
      return next;
    });
  };

  const handleUpdateFavorite = (
    gtip: string,
    patch: Partial<Pick<FavoriteGtip, 'folder' | 'note'>>
  ) => {
    setFavorites((prev) => {
      const next = prev.map((f) => (f.gtip === gtip ? { ...f, ...patch } : f));
      saveFavorites(next);
      return next;
    });
  };

  const handleRemoveFavorite = (gtip: string) => {
    setFavorites((prev) => {
      const next = prev.filter((f) => f.gtip !== gtip);
      saveFavorites(next);
      return next;
    });
  };

  const handleRecordSearch = useCallback((query: string, resultCount: number) => {
    setSearchHistory((prev) => {
      const filtered = prev.filter((s) => s.query.toLowerCase() !== query.toLowerCase());
      const next = [
        { query, resultCount, timestamp: new Date().toISOString() },
        ...filtered,
      ].slice(0, 30);
      saveSearchHistory(next);
      return next;
    });
  }, []);

  const handleSaveCalculation = (entry: CalculationHistoryEntry) => {
    setCalcHistory((prev) => {
      const next = [entry, ...prev].slice(0, 50);
      saveCalcHistory(next);
      return next;
    });
  };

  const handleDeleteCalculation = (id: string) => {
    setCalcHistory((prev) => {
      const next = prev.filter((c) => c.id !== id);
      saveCalcHistory(next);
      return next;
    });
  };

  const handleImportItems = (newItems: TariffItem[]) => {
    setImportedItems((prev) => {
      const map = new Map<string, TariffItem>();
      prev.forEach((it) => map.set(it.gtip, it));
      newItems.forEach((it) => map.set(it.gtip, it));
      const merged = Array.from(map.values());
      saveImportedItems(merged);
      return merged;
    });
    if (newItems.length > 0) {
      setSelectedItem(newItems[0]);
      setActiveModule('tariff');
    }
  };

  const handleClearImportedItems = () => {
    setImportedItems([]);
    saveImportedItems([]);
  };

  const handleSendToCalculator = (item: TariffItem) => {
    setCalcActiveItem(item);
    setLoadedCalcInput(null);
    setActiveModule('calculator');
  };

  const handleSendToLegislation = (item: TariffItem) => {
    setSelectedItem(item);
    setLegislationSubTab('gtip');
    setLegislationSubTabNonce((n) => n + 1);
    setActiveModule('legislation');
  };

  const handleSendToAudit = (item: TariffItem) => {
    setSelectedItem(item);
    setActiveModule('audit');
  };

  const handleSendToAiWithQuery = (query: string) => {
    setAiInitialQuery(query);
    setActiveModule('ai');
  };

  const handleOpenInExplorer = (queryOrGtip: string) => {
    setExplorerInitialQuery(queryOrGtip);
    const exact = allItems.find((i) => i.gtip === queryOrGtip);
    if (exact) setSelectedItem(exact);
    setActiveModule('tariff');
  };

  const handleOpenInPermits = (queryOrCode: string) => {
    setPermitsInitialQuery(queryOrCode);
    setPermitsFilterNonce((n) => n + 1);
    setActiveModule('permits');
  };

  const handleLoadCalculation = (input: TaxCalculationInput) => {
    setLoadedCalcInput({ ...input });
    setActiveModule('calculator');
  };

  const handleSendToPetitions = (gtip: string, differenceTry: number) => {
    setDisputeGtip(gtip);
    setDisputeDifferenceTry(differenceTry);
    setActiveModule('petitions');
  };

  // Dossier & Ledger Handlers
  const handleUpdateDossier = (updated: CustomsDossier) => {
    setDossiers((prev) => {
      const next = prev.map((d) => (d.id === updated.id ? updated : d));
      try {
        records.setItem('tarifepro_kktc_dossiers_v2', JSON.stringify(next));
      } catch {
        // storage ignored
      }
      return next;
    });
  };

  const handleAddLedgerTransaction = (tx: LedgerTransaction) => {
    setTransactions((prev) => {
      const next = [tx, ...prev];
      try {
        records.setItem('tarifepro_kktc_transactions_v2', JSON.stringify(next));
      } catch {
        // storage ignored
      }
      return next;
    });

    // Update client balance and metrics
    setClients((prev) => {
      const next = prev.map((c) => {
        if (c.clientId === tx.clientId) {
          const delta = tx.creditTry - tx.debitTry;
          const newAdvances =
            tx.type === 'avans_tahsilati' ? c.totalAdvancesTry + tx.creditTry : c.totalAdvancesTry;
          const newDisbursements =
            tx.type === 'gumruk_vergisi' || tx.type === 'liman_masrafi' || tx.type === 'diger_harc'
              ? c.totalDisbursementsTry + tx.debitTry
              : c.totalDisbursementsTry;
          const newCommissions =
            tx.type === 'komisyon_faturasi' ? c.totalCommissionsTry + tx.debitTry : c.totalCommissionsTry;

          return {
            ...c,
            currentBalanceTry: c.currentBalanceTry + delta,
            totalAdvancesTry: newAdvances,
            totalDisbursementsTry: newDisbursements,
            totalCommissionsTry: newCommissions,
          };
        }
        return c;
      });
      try {
        records.setItem('tarifepro_kktc_clients_v2', JSON.stringify(next));
      } catch {
        // storage ignored
      }
      return next;
    });
  };

  const handleCreateDossier = (newDossier: CustomsDossier) => {
    setDossiers((prev) => {
      const next = [newDossier, ...prev];
      try {
        records.setItem('tarifepro_kktc_dossiers_v2', JSON.stringify(next));
      } catch {
        // storage ignored
      }
      return next;
    });

    // Ensure client exists in ledger (important when importing real clients from GBS)
    let matchedClient = clients.find(
      (c) =>
        c.taxNo === newDossier.clientTaxNo ||
        c.companyName.toLowerCase() === newDossier.clientName.toLowerCase()
    );

    let workingBalance = matchedClient ? matchedClient.currentBalanceTry : 0;
    const txToAdd: LedgerTransaction[] = [];

    if (!matchedClient) {
      matchedClient = {
        clientId: `CL-${Date.now()}`,
        companyName: newDossier.clientName,
        taxNo: newDossier.clientTaxNo || '05-000000-M',
        contactPerson: 'Gümrük Yetkilisi',
        phone: newDossier.clientPhone || '-',
        email: newDossier.clientEmail || '-',
        address: 'KKTC',
        creditLimitTry: 200000,
        currentBalanceTry: 0,
        totalAdvancesTry: 0,
        totalDisbursementsTry: 0,
        totalCommissionsTry: 0,
        openDossiersCount: 1,
        totalDossiersCount: 1,
      };
    }

    if (newDossier.advanceReceivedTry > 0) {
      workingBalance += newDossier.advanceReceivedTry;
      txToAdd.push({
        id: `TX-ADV-${Date.now()}`,
        clientId: matchedClient.clientId,
        clientName: matchedClient.companyName,
        dossierId: newDossier.id,
        dossierNo: newDossier.dossierNo,
        date: newDossier.createdAt,
        type: 'avans_tahsilati',
        description: `${newDossier.dossierNo} dosyası gümrükleme başlangıç avansı`,
        documentRefNo: `TAH-${Math.floor(1000 + Math.random() * 9000)}`,
        paymentMethod: 'banka_havale',
        debitTry: 0,
        creditTry: newDossier.advanceReceivedTry,
        balanceAfterTry: workingBalance,
      });
    }

    if (newDossier.totalTaxesPaidTry > 0) {
      workingBalance -= newDossier.totalTaxesPaidTry;
      txToAdd.push({
        id: `TX-TAX-${Date.now() + 1}`,
        clientId: matchedClient.clientId,
        clientName: matchedClient.companyName,
        dossierId: newDossier.id,
        dossierNo: newDossier.dossierNo,
        date: newDossier.registeredDate || newDossier.createdAt,
        type: 'gumruk_vergisi',
        description: `${newDossier.dossierNo} (${newDossier.declarationNo || 'GBS'}) Gümrük Vergileri Tahakkuku`,
        documentRefNo: newDossier.expenses[0]?.receiptNo || newDossier.declarationNo || 'GBS-VEZ',
        paymentMethod: 'banka_havale',
        debitTry: newDossier.totalTaxesPaidTry,
        creditTry: 0,
        balanceAfterTry: workingBalance,
      });
    }

    const ensuredClient: ClientLedgerAccount = {
      ...matchedClient,
      currentBalanceTry: workingBalance,
      totalAdvancesTry: matchedClient.totalAdvancesTry + newDossier.advanceReceivedTry,
      totalDisbursementsTry: matchedClient.totalDisbursementsTry + newDossier.totalTaxesPaidTry,
      openDossiersCount:
        clients.some((c) => c.clientId === matchedClient!.clientId)
          ? matchedClient.openDossiersCount + 1
          : 1,
      totalDossiersCount:
        clients.some((c) => c.clientId === matchedClient!.clientId)
          ? matchedClient.totalDossiersCount + 1
          : 1,
    };

    setClients((prev) => {
      const exists = prev.some((c) => c.clientId === ensuredClient.clientId);
      const next = exists
        ? prev.map((c) => (c.clientId === ensuredClient.clientId ? ensuredClient : c))
        : [ensuredClient, ...prev];
      try {
        records.setItem('tarifepro_kktc_clients_v2', JSON.stringify(next));
      } catch {
        // storage ignored
      }
      return next;
    });

    if (txToAdd.length > 0) {
      setTransactions((prev) => {
        const next = [...txToAdd.reverse(), ...prev];
        try {
          records.setItem('tarifepro_kktc_transactions_v2', JSON.stringify(next));
        } catch {
          // storage ignored
        }
        return next;
      });
    }
  };

  const handleDeleteDossier = (id: string) => {
    const deleted = dossiers.find((d) => d.id === id);
    setDossiers((prev) => {
      const next = prev.filter((d) => d.id !== id);
      try {
        records.setItem('tarifepro_kktc_dossiers_v2', JSON.stringify(next));
      } catch {
        // storage ignored
      }
      return next;
    });
    if (voucherDossier?.id === id) {
      setVoucherDossier(null);
    }
    if (deleted) {
      setClients((prev) => {
        const next = prev.map((c) => {
          if (c.taxNo !== deleted.clientTaxNo) return c;
          return {
            ...c,
            openDossiersCount:
              deleted.status !== 'closed' ? Math.max(0, c.openDossiersCount - 1) : c.openDossiersCount,
            totalDossiersCount: Math.max(0, c.totalDossiersCount - 1),
          };
        });
        try {
          records.setItem('tarifepro_kktc_clients_v2', JSON.stringify(next));
        } catch {
          // storage ignored
        }
        return next;
      });
    }
  };

  const [declarationJump,setDeclarationJump]=useState<{id:string;seq:number}|undefined>(undefined)
  const openWorkflow=(id:string)=>{setActiveModule('declaration');setDeclarationJump({id,seq:Date.now()})}
  useEffect(()=>{if(activeModule!=='declaration')setDeclarationJump(undefined)},[activeModule])
  const navigate50=(m:AppModuleId)=>{window.scrollTo(0,0);if(m==='multi_declaration'){openWorkflow('batch25')}else {setDeclarationJump(undefined);setActiveModule(m)}}
  useEffect(()=>{window.scrollTo({top:0,behavior:'instant'})},[activeModule])

  const { openDossiersCount, overdraftCount } = useMemo(() => {
    let open = 0;
    let od = 0;
    dossiers.forEach((d) => {
      if (d.status !== 'closed') open++;
      const totalExpenses =
        d.totalTaxesPaidTry +
        d.totalPortFeesPaidTry +
        d.otherExpensesPaidTry +
        d.commissionFeeTry * (1 + d.commissionVatRate / 100);
      if (d.advanceReceivedTry < totalExpenses) od++;
    });
    return { openDossiersCount: open, overdraftCount: od };
  }, [dossiers]);

  return (
    <div className="tp-shell min-h-screen flex flex-col">
      <TopBar
        activeModule={activeModule}
        onSelectModule={navigate50}
        onOpenWorkflow={openWorkflow}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenImport={() => setImportModalOpen(true)}
        openDossiersCount={openDossiersCount}
        overdraftCount={overdraftCount}
      />

      <Control module={activeModule} refresh={()=>refresh(x=>x+1)}/>
      {catalogError&&<div role="alert" className="mx-4 mt-2 rounded-lg border border-amber-400 bg-amber-50 p-3 text-amber-900">Tam tarife cetveli yüklenemedi. Sınırlı yerel katalog gösteriliyor; sonuçları kesin kabul etmeyin. <button className="underline font-semibold" onClick={()=>location.reload()}>Yeniden yükle</button></div>}
      <main className="flex-1" data-module={activeModule}>
      {(activeModule==='home'||activeModule==='system50')&&<Hub50 audit={activeModule==='system50'} go={navigate50} workflow={openWorkflow} count={openDossiersCount} debt={overdraftCount} items={allItems} />}
      {['comparator','demurrage','valuation','optimizer','currency_risk'].includes(activeModule)&&!fx('USD')?<div className="m-6 rounded border p-6">Önce üst çubuktan işlem tarihine ait KKTC kurunu alın. Kur doğrulanmadan dövizli sonuç üretilmez.</div>:<div key={['comparator','demurrage','valuation','optimizer','currency_risk','preflight'].includes(activeModule)?revision:0}>
        {activeModule === 'dossiers' && (
          <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
            <DossierWorkflowModule
              dossiers={dossiers}
              clients={clients}
              onUpdateDossier={handleUpdateDossier}
              onCreateDossier={handleCreateDossier}
              onDeleteDossier={handleDeleteDossier}
              onOpenPreflight={(dossier) => {
                setPreflightDossier(dossier);
                setActiveModule('preflight');
              }}
              onOpenVoucher={(dossier) => {
                setVoucherDossier(dossier);
                setActiveModule('voucher');
              }}
              onOpenDemurrage={() => setActiveModule('demurrage')}
              onOpenManifest={() => setActiveModule('manifest')}
              onOpenCustomsLab={() => setActiveModule('customs_lab')}
              onOpenGuarantees={() => setActiveModule('guarantees')}
              onOpenLedger={(taxNo) => {
                setSelectedLedgerTaxNo(taxNo);
                setActiveModule('ledger');
              }}
            />
          </div>
        )}

        {activeModule === 'ledger' && (
          <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
            <ClientLedgerModule
              clients={clients}
              transactions={transactions}
              onAddTransaction={handleAddLedgerTransaction}
              initialSelectedTaxNo={selectedLedgerTaxNo}
              onSelectClientDossiers={() => setActiveModule('dossiers')}
            />
          </div>
        )}

        {activeModule === 'accounting_export' && (
          <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
            <GeneralLedgerExportModule dossiers={dossiers} />
          </div>
        )}
        {activeModule === 'gbs_portal' && (
          <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
            <GbsIntegrationModule
              items={allItems}
              dossiers={dossiers}
              onOpenInExplorer={(query) => {
                setExplorerInitialQuery(query);
                setActiveModule('tariff');
              }}
              onSendToDeclaration={() => setActiveModule('declaration')}
              onImportDossier={handleCreateDossier}
              onOpenDossiers={() => setActiveModule('dossiers')}
            />
          </div>
        )}

        {activeModule === 'user_profile' && (
          <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
            <UserProfileModule />
          </div>
        )}

        {activeModule === 'notification' && (
          <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
            <NotificationModule />
          </div>
        )}

        {activeModule === 'payment_gateway' && (
          <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
            <PaymentGatewayModule />
          </div>
        )}

        {activeModule === 'transit_procedures' && (
          <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
            <TransitProceduresModule />
          </div>
        )}

        {activeModule === 'sanctions_screening' && (
          <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
            <SanctionsScreeningModule />
          </div>
        )}

        {activeModule === 'rules_of_origin' && (
          <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
            <RulesOfOriginModule />
          </div>
        )}

        {activeModule === 'multi_tenant' && (
          <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
            <MultiTenantModule />
          </div>
        )}

        {activeModule === 'document_archive' && (
          <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
            <DocumentArchiveModule />
          </div>
        )}

        {activeModule === 'cost_profitability' && (
          <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
            <CostProfitabilityModule />
          </div>
        )}

        {activeModule === 'report_center' && (
          <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
            <ReportCenterModule />
          </div>
        )}

        {activeModule === 'fx_rate_center' && (
          <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
            <FxRateCenterModule />
          </div>
        )}

        {activeModule === 'alert_center' && (
          <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
            <AlertCenterModule />
          </div>
        )}

        {activeModule === 'access_control' && (
          <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
            <AccessControlModule />
          </div>
        )}

        {activeModule === 'pwa_support' && (
          <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
            <PwaSupportModule />
          </div>
        )}

        {activeModule === 'quality_ci' && (
          <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
            <QualityCiModule />
          </div>
        )}

        {activeModule === 'api_gateway' && (
          <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
            <ApiGatewayModule />
          </div>
        )}

        {activeModule === 'legislation_archive' && (
          <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
            <LegislationArchiveModule />
          </div>
        )}

        {activeModule === 'tariff_compare' && (
          <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
            <TariffCompareModule />
          </div>
        )}

        {activeModule === 'origin_preference' && (
          <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
            <OriginPreferenceModule />
          </div>
        )}

        {activeModule === 'bans_restrictions' && (
          <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
            <BansRestrictionsModule />
          </div>
        )}

        {activeModule === 'tax_base_calculator' && (
          <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
            <TaxBaseCalculatorModule />
          </div>
        )}

        {activeModule === 'document_requirements' && (
          <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
            <DocumentRequirementsModule />
          </div>
        )}

        {activeModule === 'risk_audit' && (
          <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
            <RiskAuditModule />
          </div>
        )}

        {activeModule === 'tariff_updates' && (
          <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
            <TariffUpdatesModule />
          </div>
        )}

        {activeModule === 'legislation_search' && (
          <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
            <LegislationSearchModule />
          </div>
        )}

        {activeModule === 'tariff' && (
          <div className="space-y-3">
          <TariffPlanPanel plans={tariffPlans} onSave={addTariffPlan}/>
          <FundReview671/>
          <TariffWorkbookPanel items={allItems} onApprove={addTariffEdition}/>
          <TariffEditionPanel editions={tariffEditions} onApprove={addTariffEdition} drafts={loadDeclarationDrafts()} items={allItems}/>
          <TariffExplorer
            show360={()=>setActiveModule("gtip360")}
            items={allItems}
            selectedItem={selectedItem}
            onSelectItem={setSelectedItem}
            onSendToCalculator={handleSendToCalculator}
            onSendToLegislation={handleSendToLegislation}
            onSendToAudit={handleSendToAudit}
            onSendToValuation={(item) => {
              setSelectedItem(item);
              setActiveModule('valuation');
            }}
            onOpenInPermits={handleOpenInPermits}
            onSendToAiWithQuery={handleSendToAiWithQuery}
            isFavorite={isFavorite}
            onToggleFavorite={handleToggleFavorite}
            onRecordSearch={handleRecordSearch}
            initialQuery={explorerInitialQuery}
            catalogLoading={catalogLoading}
          />
          </div>
        )}

        {activeModule === 'calculator' && (
          <TaxCalculatorModule
            editions={tariffEditions}
            items={allItems}
            activeItem={calcActiveItem}
            loadedHistoryInput={loadedCalcInput}
            onSaveCalculation={handleSaveCalculation}
            onOpenInPermits={handleOpenInPermits}
          />
        )}

        {activeModule==='declaration'&&review36&&<aside className="m-3 rounded-xl border border-teal-300 bg-teal-50 p-4 text-sm text-slate-900">
          <strong>GTİP 360° · Geçici inceleme notu</strong>
          <p>Kalemleri değiştirmez. Dosya, tarih ve menşeyi karşılaştırın. Sayfa yenilendiğinde silinir.</p>
          <details open><summary>İncelemeyi göster / gizle</summary><p className="whitespace-pre-wrap break-words py-2">{review36}</p></details>
          <button className="rounded border p-2" onClick={()=>setReview36('')}>Notu kaldır</button>
        </aside>}
        {activeModule === 'declaration' && (
          <DeclarationModule
            routeRequest={declarationJump}
            items={allItems}
            editions={tariffEditions}
            plans={tariffPlans}
            onSavePlan={addTariffPlan}
            onApproveEdition={addTariffEdition}
            onSendLineToCalculator={handleLoadCalculation}
            onOpenInPermits={handleOpenInPermits}
            onOpenInExplorer={handleOpenInExplorer}
            onOpenPreflight={() => setActiveModule('preflight')}
            onOpenDemurrage={() => setActiveModule('demurrage')}
            onOpenValuation={() => setActiveModule('valuation')}
            onOpenPetitions={() => setActiveModule('petitions')}
            onOpenCurrencyRisk={() => setActiveModule('currency_risk')}
          />
        )}

        {activeModule === 'goods_index' && (
          <GoodsIndexModule
            items={officialItems.length ? officialItems : allItems}
            catalogLoading={catalogLoading}
            catalogAvailable={officialItems.length > 0}
            onOpenInExplorer={handleOpenInExplorer}
            onSendToCalculator={handleSendToCalculator}
          />
        )}

        {activeModule === 'auto_dealership' && (
          <AutoDealershipImportModule
            onOpenInExplorer={handleOpenInExplorer}
            onSendToCalculator={() => setActiveModule('calculator')}
          />
        )}

        {activeModule === 'permits' && (
          <PermitsModule
            onSearchInExplorer={handleOpenInExplorer}
            initialFilterQuery={permitsInitialQuery}
            initialFilterNonce={permitsFilterNonce}
          />
        )}

        {activeModule === 'audit' && (
          <LegislationAuditPanel
            items={allItems}
            onSendToCalculator={handleSendToCalculator}
            onOpenInExplorer={handleOpenInExplorer}
          />
        )}

        {activeModule === 'warehouse' && (
          <BondedWarehouseModule
            items={allItems}
            onSendToCalculator={handleSendToCalculator}
            onOpenInExplorer={handleOpenInExplorer}
          />
        )}

        {activeModule === 'penalties' && (
          <PenaltiesCalculatorModule />
        )}

        {activeModule === 'optimizer' && (
          <DutyOptimizerModule
            items={allItems}
            onSendToCalculator={handleSendToCalculator}
            onOpenInExplorer={handleOpenInExplorer}
          />
        )}

        {activeModule === 'valuation' && (
          <ValuationRiskModule
            items={allItems}
            onSendToCalculator={handleSendToCalculator}
            onOpenInExplorer={handleOpenInExplorer}
            onSendToPetitions={handleSendToPetitions}
          />
        )}

        {activeModule === 'preflight' && (
          <PreflightValidatorModule
            items={allItems}
            initialDossier={preflightDossier}
            onOpenInExplorer={handleOpenInExplorer}
            onOpenInPermits={handleOpenInPermits}
            onSendToDeclaration={() => setActiveModule('declaration')}
          />
        )}

        {activeModule === 'demurrage' && (
          <PortDemurrageModule
            onOpenInExplorer={handleOpenInExplorer}
            onSendToDeclaration={() => setActiveModule('declaration')}
          />
        )}

        {activeModule === 'petitions' && (
          <DisputePetitionModule
            initialGtip={disputeGtip}
            initialDifferenceTry={disputeDifferenceTry}
            onOpenInExplorer={handleOpenInExplorer}
          />
        )}

        {activeModule === 'export_origin' && (
          <OriginCertificateModule />
        )}

        {activeModule === 'currency_risk' && (
          <CurrencyRiskSimulatorModule />
        )}

        {activeModule === 'voucher' && (
          <BrokerExpenseVoucherModule
            items={allItems}
            initialDossier={voucherDossier}
            onOpenInExplorer={handleOpenInExplorer}
            onSendToCalculator={handleSendToCalculator}
          />
        )}

        {activeModule === 'guarantees' && (
          <CustomsGuaranteesModule />
        )}

        {activeModule === 'customs_lab' && (
          <CustomsLabModule
            items={allItems}
            onOpenInExplorer={handleOpenInExplorer}
          />
        )}

        {activeModule === 'btb' && (
          <BindingTariffLibraryModule
            onOpenInExplorer={handleOpenInExplorer}
          />
        )}

        {activeModule === 'aeo' && (
          <AeoComplianceModule />
        )}

        {activeModule === 'comparator' && (
          <TariffComparatorModule
            items={allItems}
            onOpenInExplorer={handleOpenInExplorer}
            onSendToCalculator={handleSendToCalculator}
          />
        )}

        {activeModule === 'letter_of_credit' && (
          <LetterOfCreditCheckerModule />
        )}

        {activeModule === 'manifest' && (
          <VesselManifestBoardModule
            onOpenDemurrage={() => setActiveModule('demurrage')}
          />
        )}

        {activeModule === 'logistics_fleet' && (
          <LogisticsFleetModule
            onOpenDemurrage={() => setActiveModule('demurrage')}
            onOpenManifest={() => setActiveModule('manifest')}
          />
        )}

        {activeModule === 'legislation' && (
          <LegislationModule
            dossiers={dossiers}
            items={allItems}
            selectedItem={selectedItem}
            onSelectItem={setSelectedItem}
            onSendToCalculator={handleSendToCalculator}
            onSearchInExplorer={handleOpenInExplorer}
            requestedSubTab={legislationSubTab}
            requestedSubTabNonce={legislationSubTabNonce}
          />
        )}

        {activeModule === 'office' && <Office32 dossiers={dossiers}/>}
        {activeModule === 'lawdesk' && <Law31 items={allItems} editions={tariffEditions}/>}
        {activeModule === 'gtip360' && <Gtip35 transfer={v=>{setReview36(v);setActiveModule('declaration');window.scrollTo(0,0)}} items={allItems} editions={tariffEditions} selected={selectedItem} select={setSelectedItem} calc={handleSendToCalculator} open={handleOpenInExplorer} expert={()=>setActiveModule('expert')}/>}
        {activeModule === 'expert' && <Expert29 items={allItems} editions={tariffEditions} open={handleOpenInExplorer} calc={handleSendToCalculator} rulings={()=>setActiveModule('btb')}/>}
        {activeModule === 'ai' && (
          <AiClassifierModule
            initialQuery={aiInitialQuery}
            items={allItems}
            onSearchGtipInExplorer={handleOpenInExplorer}
            onSendCandidateToCalculator={handleSendToCalculator}
          />
        )}

        {activeModule === 'saved' && (
          <SavedWorkspaceModule
            favorites={favorites}
            calcHistory={calcHistory}
            searchHistory={searchHistory}
            importedItems={importedItems}
            onUpdateFavorite={handleUpdateFavorite}
            onRemoveFavorite={handleRemoveFavorite}
            onOpenFavoriteInExplorer={handleOpenInExplorer}
            onLoadCalculation={handleLoadCalculation}
            onDeleteCalculation={handleDeleteCalculation}
            onRunSearchFromHistory={handleOpenInExplorer}
            onClearSearchHistory={() => {
              setSearchHistory([]);
              saveSearchHistory([]);
            }}
            onClearImportedItems={handleClearImportedItems}
            onOpenImportModal={() => setImportModalOpen(true)}
          />
        )}
      </div>}</main>

      <footer className="no-print border-t border-slate-200 bg-white py-4 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2 px-4 sm:px-6">
          <span>
            TarifePro · KKTC Gümrük Tarife Cetveli (Fasıl 313 · 21 Bölüm · 97 Fasıl)
          </span>
          <span>
            Resmi beyanname öncesi KKTC Gümrük ve Rüsumat Dairesi güncel FİF ve KDV tüzüklerini
            teyit ediniz.
          </span>
        </div>
      </footer>

      <ImportModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onImportItems={handleImportItems}
      />
    </div>
  );
}
