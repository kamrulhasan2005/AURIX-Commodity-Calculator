export interface BajusGradeRate {
  pricePerGram: number;
  pricePerBhori: number;
}

export interface UsdRateInfo {
  rate: number;
  updatedAt: string;
  source: string;
}

export interface SpotOzInfo {
  goldUsd: number | null;
  silverUsd: number | null;
  updatedAt: string;
}

export interface CrudeOilInfo {
  priceUsdBarrel: number | null;
  updatedAt: string;
}

export interface BajusPriceResponse {
  source: 'BAJUS';
  sourceUrl: string;
  rateDate: string | null;
  fetchedAt: string;
  gold: Record<string, BajusGradeRate>;
  silver: Record<string, BajusGradeRate>;
  usdToBdt?: UsdRateInfo | null;
  spotOz?: SpotOzInfo;
  crudeOil?: CrudeOilInfo;
}

export type ChartRange = '1d' | '5d' | '1mo' | '6mo' | '1y';
export type ChartAsset = 'gold' | 'silver' | 'oil';

export interface MarketChartPoint {
  time: number;
  priceUsdOz: number;
}

export interface MarketChartResponse {
  metal: ChartAsset;
  range: ChartRange;
  symbol: string;
  currentPriceUsdOz: number;
  previousCloseUsdOz: number;
  fetchedAt: string;
  points: MarketChartPoint[];
}

export function parseBajusHtml(html: string): BajusPriceResponse;
export function parseBajusInfoHtml(html: string): BajusPriceResponse;
export function fetchUsdToBdt(): Promise<UsdRateInfo>;
export function fetchBajusPrices(forceRefresh?: boolean): Promise<BajusPriceResponse>;
export function parseYahooChartResponse(
  json: unknown,
  metal: ChartAsset,
  range: ChartRange
): MarketChartResponse;
export function fetchMarketChart(
  metal?: ChartAsset,
  range?: ChartRange
): Promise<MarketChartResponse>;
