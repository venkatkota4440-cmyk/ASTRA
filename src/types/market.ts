export interface MarketPriceRecord {
  state: string;
  district: string;
  market: string;
  commodity: string;
  variety: string;
  grade: string;
  arrivalDate: string;
  minPrice: number | null;
  maxPrice: number | null;
  modalPrice: number | null;
  unit: 'INR/quintal';
}

export interface MarketPricesResponse {
  source: 'data.gov.in';
  datasetTitle: string;
  resourceId: string;
  fetchedAt: string;
  cached: boolean;
  stale: boolean;
  cacheAgeSeconds: number;
  total: number;
  count: number;
  limit: number;
  offset: number;
  filters: {
    state: string | null;
    district: string | null;
    commodity: string | null;
    market: string | null;
  };
  records: MarketPriceRecord[];
}
