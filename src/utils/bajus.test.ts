import { describe, expect, it } from 'vitest';
import { parseBajusHtml, parseBajusInfoHtml, parseYahooChartResponse } from './bajus.mjs';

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

  it('parses bajus.info fallback HTML table cleanly', () => {
    const html = `
      <tr data-metal="gold" data-karat="22" data-bhori="202,079" data-gram="17,325" data-chg="-1,574"></tr>
      <tr data-metal="gold" data-karat="trad" data-bhori="135,127" data-gram="11,585" data-chg="-1,050"></tr>
      <tr data-metal="silver" data-karat="22" data-bhori="3,208" data-gram="275" data-chg="0"></tr>
      <tr data-metal="silver" data-karat="trad" data-bhori="1,983" data-gram="170" data-chg="0"></tr>
      <p>As of 1 December 2026, 22K gold</p>
    `;
    const parsed = parseBajusInfoHtml(html);
    expect(parsed.rateDate).toBe('1 December 2026');
    expect(parsed.gold['22K'].pricePerGram).toBe(17325);
    expect(parsed.gold.sanatan.pricePerGram).toBe(11585);
    expect(parsed.silver['silver-22k'].pricePerGram).toBe(275);
    expect(parsed.silver['silver-sanatan'].pricePerGram).toBe(170);
  });

  it('extracts BAJUS PDF date with version suffixes and ignores HTML comments in bajus.info', () => {
    const bajusOrgHtml = `
      <div class="report-page-title">Gold And Silver Rate <a href="https://www.bajus.org/storage/files/shares/Gold Price/2-Dec-2026 V2.pdf">View In PDF</a></div>
      <table class="table gold-table">
        <tr><td>22 KARAT Gold</td><td><span class="price">17,370 BDT/GRAM</span></td></tr>
      </table>
    `;
    const parsedOrg = parseBajusHtml(bajusOrgHtml);
    expect(parsedOrg.rateDate).toBe('2-Dec-2026');
    expect(parsedOrg.gold['22K'].pricePerGram).toBe(17370);

    const bajusInfoHtml = `
      <!-- NOTE: the three cards below are the latest posts as of 1 Dec 2026 -->
      <p>Effective from 2 December 2026 · Official BAJUS rates</p>
      <tr data-metal="gold" data-karat="22" data-bhori="202,604" data-gram="17,370" data-chg="525"></tr>
      <p>As of 2 December 2026, 22K gold is ৳202,604 per bhori.</p>
    `;
    const parsedInfo = parseBajusInfoHtml(bajusInfoHtml);
    expect(parsedInfo.rateDate).toBe('2 December 2026');
    expect(parsedInfo.gold['22K'].pricePerGram).toBe(17370);
  });
});
