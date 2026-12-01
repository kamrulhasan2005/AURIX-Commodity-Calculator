import { describe, expect, it } from 'vitest';
import { parseBajusHtml, parseYahooChartResponse } from './bajus.mjs';

describe('BAJUS HTML Price Parser', () => {
  it('extracts official gold and silver rates from BAJUS HTML tables', () => {
    const sampleHtml = `
      <div class="report-page-title">Gold And Silver Rate <a href="https://www.bajus.org/storage/files/shares/Gold Price/1-Dec-2026.pdf">View In PDF</a></div>
      <table class="table gold-table">
        <tr><td>22 KARAT Gold</td><td><span class="price">17,325 BDT/GRAM</span></td></tr>
        <tr><td>21 KARAT Gold</td><td><span class="price">16,545 BDT/GRAM</span></td></tr>
        <tr><td>18 KARAT Gold</td><td><span class="price">14,215 BDT/GRAM</span></td></tr>
        <tr><td>TRADITIONAL Gold</td><td><span class="price">11,585 BDT/GRAM</span></td></tr>
      </table>
      <table class="table silver-table">
        <tr><td>22 KARAT Silver</td><td><span class="price">275 BDT/GRAM</span></td></tr>
        <tr><td>21 KARAT Silver</td><td><span class="price">265 BDT/GRAM</span></td></tr>
        <tr><td>18 KARAT Silver</td><td><span class="price">225 BDT/GRAM</span></td></tr>
        <tr><td>TRADITIONAL Silver</td><td><span class="price">170 BDT/GRAM</span></td></tr>
      </table>
    `;

    const parsed = parseBajusHtml(sampleHtml);
    expect(parsed.rateDate).toBe('1-Dec-2026');
    expect(parsed.gold['22K'].pricePerGram).toBe(17325);
    expect(parsed.gold['22K'].pricePerBhori).toBe(202078.8);
    expect(parsed.gold.sanatan.pricePerGram).toBe(11585);
    expect(parsed.silver['silver-22k'].pricePerGram).toBe(275);
    expect(parsed.silver['silver-18k'].pricePerGram).toBe(225);
    expect(parsed.silver['silver-sanatan'].pricePerGram).toBe(170);
  });

  it('parses Yahoo Finance chart payload into clean points', () => {
    const mockYahoo = {
      chart: {
        result: [
          {
            meta: {
              symbol: 'GC=F',
              regularMarketPrice: 3604.5,
              chartPreviousClose: 3630.0,
            },
            timestamp: [1796100000, 1796100900, 1796101800],
            indicators: {
              quote: [{ close: [3625.2, null, 3604.5] }],
            },
          },
        ],
      },
    };

    const parsed = parseYahooChartResponse(mockYahoo, 'gold', '1d');
    expect(parsed.symbol).toBe('GC=F');
    expect(parsed.currentPriceUsdOz).toBe(3604.5);
    expect(parsed.previousCloseUsdOz).toBe(3630.0);
    expect(parsed.points).toHaveLength(2);
    expect(parsed.points[0].time).toBe(1796100000 * 1000);

    const oilParsed = parseYahooChartResponse(
      {
        chart: {
          result: [
            {
              meta: { symbol: 'CL=F', regularMarketPrice: 86.04, chartPreviousClose: 85.1 },
              timestamp: [1796100000],
              indicators: { quote: [{ close: [86.04] }] },
            },
          ],
        },
      },
      'oil',
      '1d'
    );
    expect(oilParsed.symbol).toBe('CL=F');
    expect(oilParsed.currentPriceUsdOz).toBe(86.04);
  });
});
