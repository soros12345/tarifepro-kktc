import {records} from '../utils/cloud';
import {
  BondedWarehouseEntry,
  CalculationHistoryEntry,
  FavoriteGtip,
  ImporterCompanyProfile,
  SavedDeclarationDraft,
  SearchHistoryEntry,
  TariffItem,
} from '../types/tariff';

const KEYS = {
  theme: 'tarifepro_theme',
  favorites: 'tarifepro_kktc_favorites_v1',
  calcHistory: 'tarifepro_kktc_calc_history_v1',
  searchHistory: 'tarifepro_kktc_search_history_v1',
  importedItems: 'tarifepro_kktc_imported_items_v1',
  declarationDrafts: 'tarifepro_kktc_declaration_drafts_v1',
  importerProfiles: 'tarifepro_kktc_importer_profiles_v1',
  bondedWarehouses: 'tarifepro_kktc_bonded_warehouses_v1',
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = records.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    records.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadTheme(): 'light' | 'dark' {
  try {
    const saved = records.getItem(KEYS.theme);
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    records.setItem(KEYS.theme, theme);
  } catch {
    // ignore
  }
}

export function loadFavorites(): FavoriteGtip[] {
  return safeRead<FavoriteGtip[]>(KEYS.favorites, []);
}

export function saveFavorites(list: FavoriteGtip[]): void {
  safeWrite(KEYS.favorites, list);
}

export function loadCalcHistory(): CalculationHistoryEntry[] {
  return safeRead<CalculationHistoryEntry[]>(KEYS.calcHistory, []);
}

export function saveCalcHistory(list: CalculationHistoryEntry[]): void {
  safeWrite(KEYS.calcHistory, list.slice(0, 50));
}

export function loadSearchHistory(): SearchHistoryEntry[] {
  return safeRead<SearchHistoryEntry[]>(KEYS.searchHistory, []);
}

export function saveSearchHistory(list: SearchHistoryEntry[]): void {
  safeWrite(KEYS.searchHistory, list.slice(0, 30));
}

export function loadImportedItems(): TariffItem[] {
  return safeRead<TariffItem[]>(KEYS.importedItems, []);
}

export function saveImportedItems(items: TariffItem[]): void {
  safeWrite(KEYS.importedItems, items);
}

export function loadDeclarationDrafts(): SavedDeclarationDraft[] {
  return safeRead<SavedDeclarationDraft[]>(KEYS.declarationDrafts, []);
}

export function saveDeclarationDrafts(drafts: SavedDeclarationDraft[]): void {
  safeWrite(KEYS.declarationDrafts, drafts.slice(0, 20));
}

export function loadImporterProfiles(): ImporterCompanyProfile[] {
  return safeRead<ImporterCompanyProfile[]>(KEYS.importerProfiles, []);
}

export function saveImporterProfiles(profiles: ImporterCompanyProfile[]): void {
  safeWrite(KEYS.importerProfiles, profiles.slice(0, 100));
}

export function loadBondedWarehouses(fallback: BondedWarehouseEntry[]): BondedWarehouseEntry[] {
  return safeRead<BondedWarehouseEntry[]>(KEYS.bondedWarehouses, fallback);
}

export function saveBondedWarehouses(list: BondedWarehouseEntry[]): void {
  safeWrite(KEYS.bondedWarehouses, list);
}

