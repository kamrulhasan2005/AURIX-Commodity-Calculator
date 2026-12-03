const BAJUS_URL = 'https://www.bajus.org/gold-price';
const BAJUS_FALLBACK_URL = 'https://bajus.info/';
const USD_RATE_URL = 'https://open.er-api.com/v6/latest/USD';
const GOLD_OZ_URL = 'https://api.gold-api.com/price/XAU';
const SILVER_OZ_URL = 'https://api.gold-api.com/price/XAG';
const GRAMS_PER_BHORI = 11.664;
const FETCH_TIMEOUT_MS = 7500;
const PRICE_CACHE_TTL_MS = 90_000;

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9,bn;q=0.8',
};

let cachedPrices = null;
let cachedPricesAt = 0;

function withTimeoutSignal() {
  return typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
    ? AbortSignal.timeout(FETCH_TIMEOUT_MS)
    : undefined;
}

const CHART_RANGE_MAP = {
  '1d': '15m',
  '5d': '1h',
  '1mo': '1d',
  '6mo': '1d',
  '1y': '1wk',
};

function roundTo(val, decimals = 2) {
  const f = 10 ** decimals;
  return Math.round((val + Number.EPSILON) * f) / f;
}

function extractSectionRows(html, tableClass) {
  const tableRegex = new RegExp(
    `<table[^>]*class=["'][^"']*${tableClass}[^"']*["'][^>]*>([\\s\\S]*?)<\\/table>`,
    'i'
  );
  const tableMatch = html.match(tableRegex);
  if (!tableMatch) return [];

  const rows = [];
  const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  let rowMatch;
  while ((rowMatch = rowRegex.exec(tableMatch[1])) !== null) {
    const text = rowMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const priceMatch = text.match(/([\d,]+(?:\.\d+)?)\s*BDT\s*\/\s*GRAM/i);
    if (!priceMatch) continue;
    const perGram = Number(priceMatch[1].replace(/,/g, ''));
    if (!Number.isFinite(perGram) || perGram <= 0) continue;

    rows.push({
      label: text,
      pricePerGram: perGram,
      pricePerBhori: roundTo(perGram * GRAMS_PER_BHORI, 2),
    });
  }
  return rows;
}

function mapGradeKey(label, prefix) {
  const upper = label.toUpperCase();
  if (upper.includes('24 KARAT') || upper.includes('24K')) return prefix ? `${prefix}-24k` : '24K';
  if (upper.includes('22 KARAT') || upper.includes('22K')) return prefix ? `${prefix}-22k` : '22K';
  if (upper.includes('21 KARAT') || upper.includes('21K')) return prefix ? `${prefix}-21k` : '21K';
  if (upper.includes('18 KARAT') || upper.includes('18K')) return prefix ? `${prefix}-18k` : '18K';
  if (upper.includes('TRADITIONAL') || upper.includes('SANATAN')) {
    return prefix ? `${prefix}-sanatan` : 'sanatan';
  }
  return null;
}

export function parseBajusHtml(html) {
  const goldRows = extractSectionRows(html, 'gold-table');
  const silverRows = extractSectionRows(html, 'silver-table');

  const gold = {};
  for (const row of goldRows) {
    const key = mapGradeKey(row.label, '');
    if (key) {
      gold[key] = {
        pricePerGram: row.pricePerGram,
        pricePerBhori: row.pricePerBhori,
      };
    }
  }

  const silver = {};
  for (const row of silverRows) {
    const key = mapGradeKey(row.label, 'silver');
    if (key) {
      silver[key] = {
        pricePerGram: row.pricePerGram,
        pricePerBhori: row.pricePerBhori,
      };
    }
  }

  const pdfDateMatch = html.match(/Gold\s*Price\/([^"'<>]+?)\.pdf/i);
  const rawPdfName = pdfDateMatch ? pdfDateMatch[1].trim() : null;
  const rateDate =
    rawPdfName?.match(/([0-9]{1,2}-[A-Za-z]+-[0-9]{4})/)?.[1] ?? rawPdfName;

  return {
    source: 'BAJUS',
    sourceUrl: BAJUS_URL,
    rateDate,
    fetchedAt: new Date().toISOString(),
    gold,
    silver,
  };
}

export function parseBajusInfoHtml(html) {
  const gold = {};
  const silver = {};
  const rowRegex =
    /<tr[^>]*data-metal=["'](gold|silver)["'][^>]*data-karat=["']([^"']+)["'][^>]*data-bhori=["']([^"']+)["'][^>]*data-gram=["']([^"']+)["'][^>]*>/gi;

  let m;
  while ((m = rowRegex.exec(html)) !== null) {
    const metal = m[1].toLowerCase();
    const karat = m[2].toLowerCase();
    const perGram = Number(m[4].replace(/,/g, ''));
    if (!Number.isFinite(perGram) || perGram <= 0) continue;

    const rateObj = {
      pricePerGram: perGram,
      pricePerBhori: roundTo(perGram * GRAMS_PER_BHORI, 2),
    };

    if (metal === 'gold') {
      if (karat === '24') gold['24K'] = rateObj;
      else if (karat === '22') gold['22K'] = rateObj;
      else if (karat === '21') gold['21K'] = rateObj;
      else if (karat === '18') gold['18K'] = rateObj;
      else if (karat === 'trad') gold.sanatan = rateObj;
    } else if (metal === 'silver') {
      if (karat === '22') silver['silver-22k'] = rateObj;
      else if (karat === '21') silver['silver-21k'] = rateObj;
      else if (karat === '18') silver['silver-18k'] = rateObj;
      else if (karat === 'trad') silver['silver-sanatan'] = rateObj;
    }
  }

  const visibleHtml = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ');
  const dateMatch =
    visibleHtml.match(/Effective\s+from\s+([0-9]{1,2}\s+[A-Za-z]+\s+[0-9]{4})/i) ??
    visibleHtml.match(/As of\s+([0-9]{1,2}\s+[A-Za-z]+\s+[0-9]{4})/i);
  const rateDate = dateMatch ? dateMatch[1] : null;

  return {
    source: 'BAJUS',
    sourceUrl: BAJUS_FALLBACK_URL,
    rateDate,
    fetchedAt: new Date().toISOString(),
    gold,
    silver,
  };
}

async function fetchBajusTableRates() {
  const [primary, fallback] = await Promise.allSettled([
    (async () => {
      const response = await fetch(BAJUS_URL, {
        headers: BROWSER_HEADERS,
        signal: withTimeoutSignal(),
      });
      if (!response.ok) throw new Error(`BAJUS HTTP ${response.status}`);
      const html = await response.text();
      const parsed = parseBajusHtml(html);
      if (Object.keys(parsed.gold).length === 0 && Object.keys(parsed.silver).length === 0) {
        throw new Error('Could not parse rates from bajus.org');
      }
      return parsed;
    })(),
    (async () => {
      const response = await fetch(BAJUS_FALLBACK_URL, {
        headers: BROWSER_HEADERS,
        signal: withTimeoutSignal(),
      });
      if (!response.ok) throw new Error(`BAJUS fallback HTTP ${response.status}`);
      const html = await response.text();
      const parsed = parseBajusInfoHtml(html);
      if (Object.keys(parsed.gold).length === 0 && Object.keys(parsed.silver).length === 0) {
        throw new Error('Could not parse rates from bajus.info');
      }
      return parsed;
    })(),
  ]);

  if (primary.status === 'fulfilled') {
    if (!primary.value.rateDate && fallback.status === 'fulfilled' && fallback.value.rateDate) {
      return { ...primary.value, rateDate: fallback.value.rateDate };
    }
    return primary.value;
  }
  if (fallback.status === 'fulfilled') return fallback.value;
  throw primary.reason ?? fallback.reason ?? new Error('Failed to fetch BAJUS prices');
}

export async function fetchUsdToBdt() {
  const response = await fetch(USD_RATE_URL, {
    headers: { Accept: 'application/json' },
    signal: withTimeoutSignal(),
  });
  if (!response.ok) {
    throw new Error(`USD API responded with HTTP ${response.status}`);
  }
  const data = await response.json();
  const rate = Number(data?.rates?.BDT);
  if (!Number.isFinite(rate) || rate <= 0) {
    throw new Error('Invalid BDT rate in USD response');
  }
  return {
    rate: roundTo(rate, 4),
    updatedAt: new Date().toISOString(),
    source: 'open.er-api.com',
  };
}

async function fetchSpotMetalUsd(url) {
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: withTimeoutSignal(),
  });
  if (!response.ok) {
    throw new Error(`Spot API responded with HTTP ${response.status}`);
  }
  const data = await response.json();
  const price = Number(data?.price);
  if (!Number.isFinite(price) || price <= 0) {
    throw new Error('Invalid spot price');
  }
  return roundTo(price, 2);
}

async function fetchYahooJson(pathAndQuery) {
  const hosts = ['query1.finance.yahoo.com', 'query2.finance.yahoo.com'];
  let lastError = null;
  for (const host of hosts) {
    try {
      const response = await fetch(`https://${host}${pathAndQuery}`, {
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
        signal: withTimeoutSignal(),
      });
      if (!response.ok) {
        lastError = new Error(`Yahoo API responded with HTTP ${response.status}`);
        continue;
      }
      return await response.json();
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError ?? new Error('Yahoo Finance fetch failed');
}

async function fetchYahooSpotPrice(symbol) {
  const json = await fetchYahooJson(
    `/v8/finance/chart/${encodeURIComponent(symbol)}?range=1d&interval=15m`
  );
  const price = Number(json?.chart?.result?.[0]?.meta?.regularMarketPrice);
  if (!Number.isFinite(price) || price <= 0) {
    throw new Error(`Invalid spot price for ${symbol}`);
  }
  return roundTo(price, 2);
}

export async function fetchBajusPrices(forceRefresh = false) {
  if (!forceRefresh && cachedPrices && Date.now() - cachedPricesAt < PRICE_CACHE_TTL_MS) {
    return cachedPrices;
  }

  const [bajusResult, usdResult, goldOzResult, silverOzResult, oilResult] =
    await Promise.allSettled([
      fetchBajusTableRates(),
      fetchUsdToBdt(),
      fetchSpotMetalUsd(GOLD_OZ_URL),
      fetchSpotMetalUsd(SILVER_OZ_URL),
      fetchYahooSpotPrice('CL=F'),
    ]);

  if (
    bajusResult.status === 'rejected' &&
    usdResult.status === 'rejected' &&
    goldOzResult.status === 'rejected' &&
    silverOzResult.status === 'rejected' &&
    oilResult.status === 'rejected'
  ) {
    throw bajusResult.reason;
  }

  const base =
    bajusResult.status === 'fulfilled'
      ? bajusResult.value
      : {
          source: 'BAJUS',
          sourceUrl: BAJUS_URL,
          rateDate: null,
          fetchedAt: new Date().toISOString(),
          gold: {},
          silver: {},
        };

  const result = {
    ...base,
    usdToBdt: usdResult.status === 'fulfilled' ? usdResult.value : null,
    spotOz: {
      goldUsd: goldOzResult.status === 'fulfilled' ? goldOzResult.value : null,
      silverUsd: silverOzResult.status === 'fulfilled' ? silverOzResult.value : null,
      updatedAt: new Date().toISOString(),
    },
    crudeOil: {
      priceUsdBarrel: oilResult.status === 'fulfilled' ? oilResult.value : null,
      updatedAt: new Date().toISOString(),
    },
  };

  cachedPrices = result;
  cachedPricesAt = Date.now();
  return result;
}

export function parseYahooChartResponse(json, metal, range) {
  const result = json?.chart?.result?.[0];
  if (!result) {
    throw new Error('Invalid chart response');
  }
  const meta = result.meta ?? {};
  const timestamps = Array.isArray(result.timestamp) ? result.timestamp : [];
  const closes = Array.isArray(result.indicators?.quote?.[0]?.close)
    ? result.indicators.quote[0].close
    : [];

  const points = [];
  for (let i = 0; i < timestamps.length; i++) {
    const t = timestamps[i];
    const c = closes[i];
    if (typeof t === 'number' && typeof c === 'number' && Number.isFinite(c) && c > 0) {
      points.push({
        time: t * 1000,
        priceUsdOz: roundTo(c, 4),
      });
    }
  }

  const currentPrice =
    typeof meta.regularMarketPrice === 'number' && Number.isFinite(meta.regularMarketPrice)
      ? roundTo(meta.regularMarketPrice, 4)
      : points.length > 0
        ? points[points.length - 1].priceUsdOz
        : 0;

  const previousClose =
    typeof meta.chartPreviousClose === 'number' && Number.isFinite(meta.chartPreviousClose)
      ? roundTo(meta.chartPreviousClose, 4)
      : points.length > 0
        ? points[0].priceUsdOz
        : currentPrice;

  const defaultSymbol =
    metal === 'silver' ? 'SI=F' : metal === 'oil' ? 'CL=F' : 'GC=F';

  return {
    metal,
    range,
    symbol: meta.symbol ?? defaultSymbol,
    currentPriceUsdOz: currentPrice,
    previousCloseUsdOz: previousClose,
    fetchedAt: new Date().toISOString(),
    points,
  };
}

export async function fetchMarketChart(metal = 'gold', range = '1d') {
  const safeMetal = metal === 'silver' ? 'silver' : metal === 'oil' ? 'oil' : 'gold';
  const safeRange = Object.prototype.hasOwnProperty.call(CHART_RANGE_MAP, range) ? range : '1d';
  const interval = CHART_RANGE_MAP[safeRange];
  const symbol = safeMetal === 'silver' ? 'SI=F' : safeMetal === 'oil' ? 'CL=F' : 'GC=F';
  const json = await fetchYahooJson(
    `/v8/finance/chart/${encodeURIComponent(symbol)}?range=${safeRange}&interval=${interval}`
  );
  return parseYahooChartResponse(json, safeMetal, safeRange);
}
