import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  IndianRupee,
  RefreshCw,
  Search,
  Store,
  X,
} from 'lucide-react';
import { Language } from '../../types';
import { FarmerProfile } from '../../types/onboarding';
import { MarketPriceRecord, MarketPricesResponse } from '../../types/market';
import { INDIAN_MARKET_STATES, MARKET_STRINGS } from '../../i18n/marketTranslations';

const DATA_GOV_DATASET_URL =
  'https://www.data.gov.in/resource/current-daily-price-various-commodities-various-markets-mandi';

interface MarketPricesViewProps {
  profile?: FarmerProfile | null;
  language: Language;
}

type SortKey = 'modal_desc' | 'modal_asc' | 'market_asc';
const PAGE_SIZE = 25;

function formatInr(amount: number | null): string {
  if (amount === null || !Number.isFinite(amount)) return '—';
  return `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

export function MarketPricesView({ profile, language }: MarketPricesViewProps) {
  const s = MARKET_STRINGS[language];

  const defaultState = useMemo(() => {
    const saved = (profile?.state || '').trim();
    const match = INDIAN_MARKET_STATES.find(
      (st) => st.toLowerCase() === saved.toLowerCase()
    );
    return match || 'Andhra Pradesh';
  }, [profile?.state]);

  const [stateFilter, setStateFilter] = useState<string>(defaultState);
  const [districtInput, setDistrictInput] = useState<string>('');
  const [commodityInput, setCommodityInput] = useState<string>('');
  const [marketInput, setMarketInput] = useState<string>('');

  const [appliedFilters, setAppliedFilters] = useState<{
    state: string;
    district: string;
    commodity: string;
    market: string;
  }>({
    state: defaultState,
    district: '',
    commodity: '',
    market: '',
  });

  const [offset, setOffset] = useState(0);
  const [sortKey, setSortKey] = useState<SortKey>('modal_desc');

  const [data, setData] = useState<MarketPricesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [keyMissing, setKeyMissing] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  const fetchPrices = useCallback(
    async (
      filters: { state: string; district: string; commodity: string; market: string },
      nextOffset: number,
      forceRefresh = false
    ) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      if (forceRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      setKeyMissing(false);

      const params = new URLSearchParams();
      if (filters.state) params.set('state', filters.state);
      if (filters.district.trim()) params.set('district', filters.district.trim());
      if (filters.commodity.trim()) params.set('commodity', filters.commodity.trim());
      if (filters.market.trim()) params.set('market', filters.market.trim());
      params.set('limit', String(PAGE_SIZE));
      params.set('offset', String(nextOffset));
      if (forceRefresh) params.set('refresh', '1');

      try {
        const res = await fetch(`/api/v1/market/prices?${params.toString()}`, {
          signal: controller.signal,
          cache: 'no-store',
        });
        const body = (await res.json().catch(() => ({}))) as Partial<MarketPricesResponse> & {
          code?: string;
          error?: string;
        };

        if (res.status === 503 && body?.code === 'MARKET_API_KEY_MISSING') {
          setKeyMissing(true);
          setData(null);
          return;
        }

        if (!res.ok) {
          setError(body?.error || s.states.errorGeneric);
          setData(null);
          return;
        }

        setData(body as MarketPricesResponse);
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
        setError(s.states.errorGeneric);
        setData(null);
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        setLoading(false);
        setRefreshing(false);
      }
    },
    [s.states.errorGeneric]
  );

  useEffect(() => {
    void fetchPrices(appliedFilters, offset, false);
    return () => {
      abortRef.current?.abort();
    };
  }, [appliedFilters, offset, fetchPrices]);

  const handleApplyFilters = (e: FormEvent) => {
    e.preventDefault();
    setOffset(0);
    setAppliedFilters({
      state: stateFilter,
      district: districtInput.trim(),
      commodity: commodityInput.trim(),
      market: marketInput.trim(),
    });
  };

  const handleClearFilters = () => {
    setStateFilter(defaultState);
    setDistrictInput('');
    setCommodityInput('');
    setMarketInput('');
    setOffset(0);
    setAppliedFilters({
      state: defaultState,
      district: '',
      commodity: '',
      market: '',
    });
  };

  const handleQuickCommodity = (value: string) => {
    const next = commodityInput.toLowerCase() === value.toLowerCase() ? '' : value;
    setCommodityInput(next);
    setOffset(0);
    setAppliedFilters((prev) => ({
      ...prev,
      commodity: next,
    }));
  };

  const sortedRecords = useMemo<MarketPriceRecord[]>(() => {
    const list = [...(data?.records ?? [])];
    list.sort((a, b) => {
      if (sortKey === 'modal_desc') {
        return (b.modalPrice ?? -1) - (a.modalPrice ?? -1);
      }
      if (sortKey === 'modal_asc') {
        return (a.modalPrice ?? Number.MAX_SAFE_INTEGER) - (b.modalPrice ?? Number.MAX_SAFE_INTEGER);
      }
      return `${a.market} ${a.commodity}`.localeCompare(`${b.market} ${b.commodity}`);
    });
    return list;
  }, [data?.records, sortKey]);

  const summaryStats = useMemo(() => {
    const recs = data?.records ?? [];
    const mins = recs.map((r) => r.minPrice).filter((n): n is number => n !== null && n > 0);
    const maxs = recs.map((r) => r.maxPrice).filter((n): n is number => n !== null && n > 0);
    const modals = recs.map((r) => r.modalPrice).filter((n): n is number => n !== null && n > 0);

    return {
      lowestMin: mins.length > 0 ? Math.min(...mins) : null,
      highestMax: maxs.length > 0 ? Math.max(...maxs) : null,
      avgModal:
        modals.length > 0
          ? Math.round(modals.reduce((sum, n) => sum + n, 0) / modals.length)
          : null,
    };
  }, [data?.records]);

  const fetchedLabel = useMemo(() => {
    if (!data?.fetchedAt) return '';
    const d = new Date(data.fetchedAt);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString(language === 'te' ? 'te-IN' : 'en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }, [data?.fetchedAt, language]);

  const canPrev = offset > 0;
  const canNext = Boolean(data && offset + data.count < data.total);
  const hasExtraFilters =
    Boolean(appliedFilters.district) ||
    Boolean(appliedFilters.commodity) ||
    Boolean(appliedFilters.market) ||
    appliedFilters.state !== defaultState;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E8EAE3] pb-5">
        <div className="space-y-1.5">
          <a
            href={DATA_GOV_DATASET_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-medium text-[#234B36] hover:underline inline-flex items-center gap-1.5"
          >
            <IndianRupee className="w-3.5 h-3.5" />
            <span>{s.sourceLabel}</span>
            <ExternalLink className="w-3 h-3 opacity-75" />
          </a>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#202820] tracking-tight">
            {s.title}
          </h1>
          <p className="text-xs sm:text-sm text-[#565E55] max-w-2xl leading-relaxed">
            {s.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchPrices(appliedFilters, offset, true)}
          disabled={loading || refreshing || keyMissing}
          className="self-start sm:self-auto min-h-[42px] px-4 py-2 bg-[#FFFFFF] border border-[#DCE0D5] hover:bg-[#EFF4F0] rounded-lg text-xs font-medium text-[#234B36] inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          <span>{refreshing ? s.refreshing : s.refresh}</span>
        </button>
      </div>

      {/* Filters */}
      <section className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-5 space-y-4">
        <form onSubmit={handleApplyFilters} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <label className="space-y-1.5 block">
            <span className="text-xs font-medium text-[#202820]">{s.filters.stateLabel}</span>
            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="w-full min-h-[42px] px-3 bg-[#F8F8F4] border border-[#E8EAE3] rounded-lg text-sm text-[#202820] focus:outline-none focus:ring-2 focus:ring-[#234B36]/25 focus:border-[#234B36]"
            >
              <option value="">{s.filters.allStates}</option>
              {INDIAN_MARKET_STATES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 block">
            <span className="text-xs font-medium text-[#202820]">{s.filters.districtLabel}</span>
            <input
              type="text"
              value={districtInput}
              onChange={(e) => setDistrictInput(e.target.value)}
              placeholder={s.filters.districtPlaceholder}
              className="w-full min-h-[42px] px-3 bg-[#F8F8F4] border border-[#E8EAE3] rounded-lg text-sm text-[#202820] focus:outline-none focus:ring-2 focus:ring-[#234B36]/25 focus:border-[#234B36]"
            />
          </label>

          <label className="space-y-1.5 block">
            <span className="text-xs font-medium text-[#202820]">{s.filters.commodityLabel}</span>
            <input
              type="text"
              value={commodityInput}
              onChange={(e) => setCommodityInput(e.target.value)}
              placeholder={s.filters.commodityPlaceholder}
              className="w-full min-h-[42px] px-3 bg-[#F8F8F4] border border-[#E8EAE3] rounded-lg text-sm text-[#202820] focus:outline-none focus:ring-2 focus:ring-[#234B36]/25 focus:border-[#234B36]"
            />
          </label>

          <label className="space-y-1.5 block">
            <span className="text-xs font-medium text-[#202820]">{s.filters.marketLabel}</span>
            <input
              type="text"
              value={marketInput}
              onChange={(e) => setMarketInput(e.target.value)}
              placeholder={s.filters.marketPlaceholder}
              className="w-full min-h-[42px] px-3 bg-[#F8F8F4] border border-[#E8EAE3] rounded-lg text-sm text-[#202820] focus:outline-none focus:ring-2 focus:ring-[#234B36]/25 focus:border-[#234B36]"
            />
          </label>

          <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-[#565E55] mr-1">
                {s.filters.quickCommoditiesLabel}:
              </span>
              {s.quickCommodities.map((item) => {
                const active =
                  appliedFilters.commodity.toLowerCase() === item.value.toLowerCase();
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => handleQuickCommodity(item.value)}
                    className={`min-h-[30px] px-2.5 rounded-md border text-xs font-medium cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#234B36] border-[#234B36] text-white'
                        : 'bg-[#F8F8F4] border-[#E8EAE3] text-[#202820] hover:bg-[#EFF4F0]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {hasExtraFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="min-h-[40px] px-3 py-1.5 border border-[#E8EAE3] rounded-lg text-xs font-medium text-[#565E55] hover:text-[#202820] inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>{s.clearFilters}</span>
                </button>
              )}
              <button
                type="submit"
                disabled={loading || refreshing}
                className="min-h-[40px] px-4 py-1.5 bg-[#234B36] hover:bg-[#1B3B2A] text-white rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Search className="w-3.5 h-3.5" />
                <span>{s.searchButton}</span>
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* Setup notice if API key is missing */}
      {keyMissing && (
        <div
          role="status"
          className="bg-[#FDF9F0] border border-[#E5CFA0] rounded-xl p-5 flex items-start gap-3 text-sm text-[#7D5A1C]"
        >
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#9A6F26]" />
          <div className="space-y-1">
            <p className="font-semibold">{s.states.setupTitle}</p>
            <p className="text-xs sm:text-sm leading-relaxed">{s.states.setupBody}</p>
          </div>
        </div>
      )}

      {/* Error banner */}
      {error && !keyMissing && (
        <div
          role="alert"
          className="bg-[#FDF2F2] border border-[#E8C5C5] rounded-xl p-4 flex items-start gap-2.5 text-xs sm:text-sm text-[#8A2C2C]"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Stale data banner */}
      {data?.stale && (
        <div
          role="status"
          className="bg-[#FDF9F0] border border-[#E5CFA0] rounded-xl px-4 py-3 text-xs text-[#7D5A1C] flex items-center gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 text-[#9A6F26]" />
          <span>{s.states.staleNotice}</span>
        </div>
      )}

      {/* KPI Summary Row */}
      {data && data.records.length > 0 && (
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-4 space-y-1">
            <p className="text-xs text-[#565E55]">{s.summary.recordsShown}</p>
            <p className="font-display text-2xl font-semibold text-[#202820] tabular-nums">
              {data.total.toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] text-[#565E55]">
              {data.stale
                ? s.summary.staleBadge
                : data.cached
                ? s.summary.cachedBadge
                : s.summary.liveBadge}
              {fetchedLabel ? ` · ${s.summary.updatedLabel} ${fetchedLabel}` : ''}
            </p>
          </div>
          <div className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-4 space-y-1">
            <p className="text-xs text-[#565E55] flex items-center gap-1">
              <ArrowDown className="w-3.5 h-3.5 text-[#565E55]" />
              {s.summary.lowestMin}
            </p>
            <p className="font-display text-2xl font-semibold text-[#202820] tabular-nums">
              {formatInr(summaryStats.lowestMin)}
            </p>
            <p className="text-[11px] text-[#565E55]">{s.priceUnit}</p>
          </div>
          <div className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-4 space-y-1">
            <p className="text-xs text-[#565E55]">{s.summary.avgModal}</p>
            <p className="font-display text-2xl font-semibold text-[#234B36] tabular-nums">
              {formatInr(summaryStats.avgModal)}
            </p>
            <p className="text-[11px] text-[#565E55]">{s.priceUnit}</p>
          </div>
          <div className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-4 space-y-1">
            <p className="text-xs text-[#565E55] flex items-center gap-1">
              <ArrowUp className="w-3.5 h-3.5 text-[#234B36]" />
              {s.summary.highestMax}
            </p>
            <p className="font-display text-2xl font-semibold text-[#202820] tabular-nums">
              {formatInr(summaryStats.highestMax)}
            </p>
            <p className="text-[11px] text-[#565E55]">{s.priceUnit}</p>
          </div>
        </section>
      )}

      {/* Results Container */}
      {!keyMissing && (
        <section className="bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl overflow-hidden">
          {loading ? (
            <div className="py-14 px-6 flex flex-col items-center justify-center gap-2 text-xs sm:text-sm text-[#565E55]">
              <RefreshCw className="w-5 h-5 animate-spin text-[#234B36]" />
              <span>{s.states.loading}</span>
            </div>
          ) : !data || sortedRecords.length === 0 ? (
            <div className="py-14 px-6 text-center space-y-2">
              <Store className="w-7 h-7 mx-auto text-[#777F76]" strokeWidth={1.5} />
              <h2 className="text-sm font-semibold text-[#202820]">{s.states.emptyTitle}</h2>
              <p className="text-xs text-[#565E55] max-w-md mx-auto leading-relaxed">
                {s.states.emptyBody}
              </p>
            </div>
          ) : (
            <>
              {/* Toolbar */}
              <div className="px-5 py-3.5 border-b border-[#E8EAE3] flex flex-wrap items-center justify-between gap-3 bg-[#F8F8F4]/70">
                <p className="text-xs text-[#565E55] tabular-nums">
                  {s.pagination.showing}{' '}
                  <span className="font-semibold text-[#202820]">
                    {offset + 1}–{offset + data.count}
                  </span>{' '}
                  / {data.total.toLocaleString('en-IN')}
                </p>

                <label className="inline-flex items-center gap-2 text-xs text-[#565E55]">
                  <span>{s.filters.sortLabel}:</span>
                  <select
                    value={sortKey}
                    onChange={(e) => setSortKey(e.target.value as SortKey)}
                    className="min-h-[34px] px-2.5 bg-[#FFFFFF] border border-[#E8EAE3] rounded-lg text-xs text-[#202820] focus:outline-none focus:border-[#234B36]"
                  >
                    <option value="modal_desc">{s.filters.sortModalDesc}</option>
                    <option value="modal_asc">{s.filters.sortModalAsc}</option>
                    <option value="market_asc">{s.filters.sortMarketAsc}</option>
                  </select>
                </label>
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E8EAE3] text-[11px] font-semibold uppercase tracking-wide text-[#565E55] bg-[#F8F8F4]/40">
                      <th className="py-3 px-5">{s.table.commodity}</th>
                      <th className="py-3 px-4">{s.table.marketLocation}</th>
                      <th className="py-3 px-4">{s.table.varietyGrade}</th>
                      <th className="py-3 px-4 text-right">{s.table.minPrice}</th>
                      <th className="py-3 px-4 text-right">{s.table.modalPrice}</th>
                      <th className="py-3 px-4 text-right">{s.table.maxPrice}</th>
                      <th className="py-3 px-5 text-right">{s.table.arrivalDate}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8EAE3] text-sm">
                    {sortedRecords.map((r, i) => (
                      <tr
                        key={`${r.state}-${r.district}-${r.market}-${r.commodity}-${r.variety}-${i}`}
                        className="hover:bg-[#F8F8F4]/70 transition-colors"
                      >
                        <td className="py-3.5 px-5 font-medium text-[#202820]">
                          {r.commodity || '—'}
                        </td>
                        <td className="py-3.5 px-4 text-[#202820]">
                          <p className="font-medium">{r.market || '—'}</p>
                          <p className="text-xs text-[#565E55]">
                            {[r.district, r.state].filter(Boolean).join(', ')}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#565E55]">
                          {[r.variety, r.grade].filter(Boolean).join(' · ') || '—'}
                        </td>
                        <td className="py-3.5 px-4 text-right tabular-nums text-[#565E55]">
                          {formatInr(r.minPrice)}
                        </td>
                        <td className="py-3.5 px-4 text-right tabular-nums font-semibold text-[#234B36]">
                          {formatInr(r.modalPrice)}
                        </td>
                        <td className="py-3.5 px-4 text-right tabular-nums text-[#202820]">
                          {formatInr(r.maxPrice)}
                        </td>
                        <td className="py-3.5 px-5 text-right tabular-nums text-xs text-[#565E55]">
                          {r.arrivalDate || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card Stack */}
              <div className="md:hidden divide-y divide-[#E8EAE3]">
                {sortedRecords.map((r, i) => (
                  <div
                    key={`m-${r.state}-${r.district}-${r.market}-${r.commodity}-${r.variety}-${i}`}
                    className="p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#202820]">
                          {r.commodity || '—'}
                        </p>
                        <p className="text-xs text-[#565E55]">
                          {r.market} · {[r.district, r.state].filter(Boolean).join(', ')}
                        </p>
                      </div>
                      <span className="text-xs text-[#565E55] tabular-nums shrink-0">
                        {r.arrivalDate || '—'}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-1 text-center bg-[#F8F8F4] rounded-lg p-2.5">
                      <div>
                        <p className="text-[10px] text-[#565E55]">{s.table.minPrice}</p>
                        <p className="text-xs font-medium text-[#202820] tabular-nums">
                          {formatInr(r.minPrice)}
                        </p>
                      </div>
                      <div className="border-x border-[#E8EAE3]">
                        <p className="text-[10px] text-[#234B36] font-medium">
                          {s.table.modalPrice}
                        </p>
                        <p className="text-sm font-semibold text-[#234B36] tabular-nums">
                          {formatInr(r.modalPrice)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#565E55]">{s.table.maxPrice}</p>
                        <p className="text-xs font-medium text-[#202820] tabular-nums">
                          {formatInr(r.maxPrice)}
                        </p>
                      </div>
                    </div>

                    {(r.variety || r.grade) && (
                      <p className="text-[11px] text-[#565E55]">
                        {[r.variety, r.grade].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              {/* Pagination Footer */}
              <div className="px-5 py-3.5 border-t border-[#E8EAE3] flex items-center justify-between gap-3 bg-[#F8F8F4]/50">
                <button
                  type="button"
                  disabled={!canPrev || loading}
                  onClick={() => setOffset((o) => Math.max(0, o - PAGE_SIZE))}
                  className="min-h-[38px] px-3 py-1.5 bg-[#FFFFFF] border border-[#E8EAE3] rounded-lg text-xs font-medium text-[#202820] inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>{s.pagination.previous}</span>
                </button>
                <span className="text-[11px] text-[#565E55] tabular-nums">
                  {s.priceUnit}
                </span>
                <button
                  type="button"
                  disabled={!canNext || loading}
                  onClick={() => setOffset((o) => o + PAGE_SIZE)}
                  className="min-h-[38px] px-3 py-1.5 bg-[#FFFFFF] border border-[#E8EAE3] rounded-lg text-xs font-medium text-[#202820] inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
                >
                  <span>{s.pagination.next}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </section>
      )}

      {/* Disclaimer */}
      <p className="text-xs text-[#565E55] leading-relaxed px-1">{s.states.disclaimer}</p>
    </motion.div>
  );
}
