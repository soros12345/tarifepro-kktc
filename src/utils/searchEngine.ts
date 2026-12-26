import { TariffItem } from '../types/tariff';
import { computeComplianceScore } from './complianceEngine';
import { getItemAuthorities } from './kktcTariffRules';

export function normalizeTr(input: string): string {
  return input
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .replace(/ı/g, 'i')
    .replace(/Ğ/g, 'g')
    .replace(/ğ/g, 'g')
    .replace(/Ü/g, 'u')
    .replace(/ü/g, 'u')
    .replace(/Ş/g, 's')
    .replace(/ş/g, 's')
    .replace(/Ö/g, 'o')
    .replace(/ö/g, 'o')
    .replace(/Ç/g, 'c')
    .replace(/ç/g, 'c')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function stripGtipDots(code: string): string {
  return code.replace(/[^0-9]/g, '');
}

export function formatGtip12(raw: string): string {
  const digits = stripGtipDots(raw).padEnd(12, '0').slice(0, 12);
  return `${digits.slice(0, 4)}.${digits.slice(4, 6)}.${digits.slice(6, 8)}.${digits.slice(8, 10)}.${digits.slice(10, 12)}`;
}

function editDistanceWithinOneOrTwo(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3;
  const m = a.length;
  const n = b.length;
  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);

  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    let minRow = dp[0];
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1]);
      }
      prev = temp;
      if (dp[j] < minRow) minRow = dp[j];
    }
    if (minRow > 2) return 3;
  }
  return dp[n];
}

export interface SearchFilters {
  sectionId?: string;
  chapterCode?: string;
  authorityId?: string;
  kdvRate?: number | 'all';
  onlyWithFif?: boolean;
  onlyWithGtsf?: boolean;
  onlyWithBandrol?: boolean;
  onlyWithStopaj?: boolean;
  onlyWithControls?: boolean;
  complianceLevel?: 'all' | 'dusuk' | 'orta' | 'yuksek';
  source?: 'all' | 'builtin' | 'imported';
}

export interface ScoredTariffResult {
  item: TariffItem;
  score: number;
  matchReason: string;
}

export interface SearchResponse {
  results: ScoredTariffResult[];
  elapsedMs: number;
  totalCatalogSize: number;
}

interface IndexedEntry {
  item: TariffItem;
  normalizedText: string;
  normalizedKeywords: string;
  tokens: string[];
  tokenSet: Set<string>;
}

export class TariffSearchEngine {
  private entries: IndexedEntry[] = [];
  private invertedIndex: Map<string, number[]> = new Map();

  constructor(items: TariffItem[]) {
    this.rebuild(items);
  }

  rebuild(items: TariffItem[]) {
    this.entries = new Array(items.length);
    this.invertedIndex.clear();
    const indexSets = new Map<string, Set<number>>();

    for (let idx = 0; idx < items.length; idx++) {
      const item = items[idx];
      const controlTypes = item.controls.length > 0 ? item.controls.map((c) => `${c.type} ${c.reference}`).join(' ') : '';
      const authoritiesText = getItemAuthorities(item)
        .map((a) => `${a.ministry} ${a.department}`)
        .join(' ');
      const normalizedKeywords = normalizeTr(`${item.keywords.join(' ')} ${controlTypes} ${authoritiesText}`);
      const normalizedText = normalizeTr(
        `${item.headingTitle} ${item.description} ${item.chapterCode}`
      );
      const tokenSet = new Set<string>();
      const combined = normalizedKeywords ? `${normalizedText} ${normalizedKeywords}` : normalizedText;
      const parts = combined.split(' ');
      for (let p = 0; p < parts.length; p++) {
        const t = parts[p];
        if (t.length >= 2) {
          if (!tokenSet.has(t)) {
            tokenSet.add(t);
            let bucket = indexSets.get(t);
            if (!bucket) {
              bucket = new Set();
              indexSets.set(t, bucket);
            }
            bucket.add(idx);
          }
        }
      }
      this.entries[idx] = {
        item,
        normalizedText,
        normalizedKeywords,
        tokens: Array.from(tokenSet),
        tokenSet,
      };
    }

    for (const [token, set] of indexSets.entries()) {
      this.invertedIndex.set(token, Array.from(set));
    }
  }

  private matchesFilters(item: TariffItem, filters: SearchFilters): boolean {
    if (filters.sectionId && item.sectionId !== filters.sectionId) return false;
    if (filters.chapterCode && item.chapterCode !== filters.chapterCode) return false;
    if (filters.authorityId && filters.authorityId !== 'all') {
      const auths = getItemAuthorities(item);
      if (!auths.some((a) => a.id === filters.authorityId)) return false;
    }
    if (filters.kdvRate !== undefined && filters.kdvRate !== 'all' && item.taxes.kdv !== filters.kdvRate) return false;
    if (filters.onlyWithFif && item.taxes.fif <= 0) return false;
    if (filters.onlyWithGtsf && item.taxes.gtsf <= 0) return false;
    if (filters.onlyWithBandrol && item.taxes.bandrol <= 0) return false;
    if (filters.onlyWithStopaj && item.taxes.stopaj <= 0) return false;
    if (filters.onlyWithControls && item.controls.length === 0) return false;
    if (filters.complianceLevel && filters.complianceLevel !== 'all') {
      const comp = computeComplianceScore(item);
      if (comp.riskLevel !== filters.complianceLevel) return false;
    }
    if (filters.source && filters.source !== 'all' && (item.source ?? 'builtin') !== filters.source) return false;
    return true;
  }

  search(query: string, filters: SearchFilters = {}): SearchResponse {
    const start = performance.now();
    const trimmed = query.trim();
    const numericQuery = stripGtipDots(trimmed);
    const isNumericHeavy = numericQuery.length >= 2 && /^[0-9.\s-]+$/.test(trimmed);
    const normalizedQuery = normalizeTr(trimmed);
    const queryTokens = normalizedQuery ? normalizedQuery.split(' ').filter((t) => t.length >= 2) : [];

    const scored: ScoredTariffResult[] = [];

    if (!trimmed || isNumericHeavy || queryTokens.length === 0) {
      for (let i = 0; i < this.entries.length; i++) {
        const entry = this.entries[i];
        const { item } = entry;
        if (!this.matchesFilters(item, filters)) continue;

        if (!trimmed) {
          scored.push({ item, score: 1, matchReason: 'Cetvel listesi' });
          continue;
        }

        let score = 0;
        let matchReason = '';

        if (numericQuery.length >= 2) {
          if (item.rawCode === numericQuery) {
            score = 200;
            matchReason = 'Tam GTİP eşleşmesi';
          } else if (item.rawCode.startsWith(numericQuery)) {
            score = 140 + numericQuery.length * 4;
            matchReason = numericQuery.length <= 2 ? `Fasıl ${item.chapterCode}` : 'GTİP önek eşleşmesi';
          } else if (item.rawCode.includes(numericQuery)) {
            score = 65;
            matchReason = 'GTİP kod parçası';
          }
        } else if (normalizedQuery && entry.normalizedText.includes(normalizedQuery)) {
          score = 80;
          matchReason = 'Pozisyon tanımı';
        }

        if (score > 0) {
          scored.push({ item, score, matchReason });
        }
      }
    } else {
      const candidateScoreMap = new Map<number, number>();
      for (const qToken of queryTokens) {
        const exactMatches = this.invertedIndex.get(qToken);
        if (exactMatches) {
          for (let i = 0; i < exactMatches.length; i++) {
            const idx = exactMatches[i];
            candidateScoreMap.set(idx, (candidateScoreMap.get(idx) ?? 0) + 10);
          }
        }
        for (const [token, idxList] of this.invertedIndex.entries()) {
          if (token === qToken) continue;
          if (token.startsWith(qToken)) {
            for (let i = 0; i < idxList.length; i++) {
              const idx = idxList[i];
              candidateScoreMap.set(idx, (candidateScoreMap.get(idx) ?? 0) + 6);
            }
          }
        }
      }

      // Only run typo-tolerant Levenshtein scan if exact + prefix matches are sparse
      if (candidateScoreMap.size < 35) {
        for (const qToken of queryTokens) {
          if (qToken.length < 4) continue;
          const maxDist = qToken.length >= 6 ? 2 : 1;
          for (const [token, idxList] of this.invertedIndex.entries()) {
            if (token === qToken || token.startsWith(qToken)) continue;
            if (Math.abs(token.length - qToken.length) <= maxDist) {
              const dist = editDistanceWithinOneOrTwo(qToken, token);
              if (dist <= maxDist) {
                for (let i = 0; i < idxList.length; i++) {
                  const idx = idxList[i];
                  candidateScoreMap.set(idx, (candidateScoreMap.get(idx) ?? 0) + (4 - dist));
                }
              }
            }
          }
        }
      }

      const candidateCount = candidateScoreMap.size;
      for (const idx of candidateScoreMap.keys()) {
        const entry = this.entries[idx];
        const { item } = entry;
        if (!this.matchesFilters(item, filters)) continue;

        let score = 0;
        let matchReason = '';

        if (numericQuery.length >= 2) {
          if (item.rawCode === numericQuery) {
            score += 200;
            matchReason = 'Tam GTİP eşleşmesi';
          } else if (item.rawCode.startsWith(numericQuery)) {
            score += 140 + numericQuery.length * 4;
            matchReason = numericQuery.length <= 2 ? `Fasıl ${item.chapterCode}` : 'GTİP önek eşleşmesi';
          } else if (item.rawCode.includes(numericQuery)) {
            score += 65;
            matchReason = 'GTİP kod parçası';
          }
        }

        if (entry.normalizedKeywords.includes(normalizedQuery)) {
          score += 120;
          matchReason = matchReason || 'Ticari ürün anahtarı';
        }
        if (entry.normalizedText.includes(normalizedQuery)) {
          score += 95;
          matchReason = matchReason || 'Pozisyon tanımı';
        }

        let matchedTokenCount = 0;
        for (const qt of queryTokens) {
          const hasExact = entry.tokenSet.has(qt);
          const hasPrefix = !hasExact && entry.tokens.some((t) => t.startsWith(qt));
          const hasFuzzy =
            !hasExact &&
            !hasPrefix &&
            qt.length >= 4 &&
            candidateCount <= 150 &&
            entry.tokens.some((t) => editDistanceWithinOneOrTwo(qt, t) <= (qt.length >= 6 ? 2 : 1));

          if (hasExact) {
            score += 30;
            matchedTokenCount++;
          } else if (hasPrefix) {
            score += 18;
            matchedTokenCount++;
          } else if (hasFuzzy) {
            score += 10;
            matchedTokenCount++;
            matchReason = matchReason || 'Yakın kelime eşleşmesi';
          }
        }

        if (queryTokens.length > 1 && matchedTokenCount === queryTokens.length) {
          score += 35;
        }

        if (score > 0) {
          scored.push({
            item,
            score,
            matchReason: matchReason || 'Tarife metni eşleşmesi',
          });
        }
      }
    }

    if (trimmed) {
      scored.sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return a.item.rawCode < b.item.rawCode ? -1 : a.item.rawCode > b.item.rawCode ? 1 : 0;
      });
    } else {
      scored.sort((a, b) =>
        a.item.rawCode < b.item.rawCode ? -1 : a.item.rawCode > b.item.rawCode ? 1 : 0
      );
    }

    const elapsedMs = Math.max(0.1, Number((performance.now() - start).toFixed(2)));
    return {
      results: scored,
      elapsedMs,
      totalCatalogSize: this.entries.length,
    };
  }
}
