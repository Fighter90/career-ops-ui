/**
 * Shared free-text salary parsing (`server/lib/sources/_salary-text.mjs`),
 * ported from the parent's `providers/_salary-text.mjs`.
 *
 * One reading of an amount or range string ("80-90k", "$123,684—$254,644
 * USD", "kr 1.100.000 – 1.400.000", "25-40K·15薪") for every caller that
 * turns written compensation into numbers. Pure parsers: no network, no
 * parent project, no filesystem.
 *
 * Cases mirror the parent's own suites (tests/salary-text-nordic.test.mjs
 * #6620, tests/salary-text-zh.test.mjs #6932, and — parent #8313 —
 * salary-text-currencies-units, salary-text-range-words, salary-text-indian-notation,
 * salary-text-parse and the parseAmount cases of salary-swiss-tilde-trailing-symbol),
 * minus the salary-gap.mjs / prescore.mjs integration web-ui does not carry.
 */
import { test, before } from 'node:test';
import assert from 'node:assert/strict';

let parseAmount;
let compensationPeriod;
let compensationCurrency;
let parseAnnualCompensation;
let isCurrencyCode;

before(async () => {
  ({ parseAmount, compensationPeriod, compensationCurrency, parseAnnualCompensation, isCurrencyCode }
    = await import('../server/lib/sources/_salary-text.mjs'));
});

const assertAmount = (raw, expected) => {
  const got = parseAmount(raw);
  if (expected === null) {
    assert.equal(got, null, `${JSON.stringify(raw)} should not parse`);
    return;
  }
  assert.ok(got !== null, `${JSON.stringify(raw)} should parse`);
  assert.equal(got.min, expected.min, `${JSON.stringify(raw)} min`);
  assert.equal(got.max, expected.max, `${JSON.stringify(raw)} max`);
};

test('parseAmount: Norwegian/Bokmål salary spellings (#6620)', () => {
  assertAmount('kr 1.100.000 – 1.400.000', { min: 1100000, max: 1400000 });
  assertAmount('NOK 2 000 000-2 600 000', { min: 2000000, max: 2600000 });
  assertAmount('1 100 000 - 1 400 000 kr', { min: 1100000, max: 1400000 });
  assertAmount('650 000 kr', { min: 650000, max: 650000 });
  assertAmount('kr 650 000,-', { min: 650000, max: 650000 });
  assertAmount('kr. 900 000', { min: 900000, max: 900000 });
  assertAmount('NOK 1500000', { min: 1500000, max: 1500000 });
  assertAmount('1 250 000 kr', { min: 1250000, max: 1250000 });
});

test('parseAmount: existing spellings keep their meaning', () => {
  assertAmount('2000k-2600k NOK', { min: 2000000, max: 2600000 });
  assertAmount('80 - 90k', { min: 80000, max: 90000 });
  assertAmount('80-90k', { min: 80000, max: 90000 });
  assertAmount('$123,684—$254,644 USD', { min: 123684, max: 254644 });
  assertAmount('45.000,00 EUR', { min: 45000, max: 45000 });
  assertAmount('82.5k', { min: 82500, max: 82500 });
  assertAmount('450k SEK', { min: 450000, max: 450000 });
  assertAmount('60000', { min: 60000, max: 60000 });
});

test('parseAmount: prose around a figure is not a salary', () => {
  assertAmount('Lønn fra kr 1.100.000 – 1.400.000 som avdelingsdirektør i stillingskode 1060', null);
  assertAmount('konkurransedyktig', null);
  assertAmount('competitive', null);
  assertAmount('?', null);
  assertAmount('n/a', null);
  assertAmount('', null);
});

test('parseAmount: monthly pay with a stated month count is annualized by it (#6932)', () => {
  assertAmount('25-40K·15薪', { min: 375000, max: 600000 });
  assertAmount('25-40k · 15 薪', { min: 375000, max: 600000 });
  assertAmount('月薪 30-50K·14薪', { min: 420000, max: 700000 });
  assertAmount('税前月薪 2.5万-4万，13薪', { min: 325000, max: 520000 });
  assertAmount('20-30K*16薪', { min: 320000, max: 480000 });
  assertAmount('35K·14薪', { min: 490000, max: 490000 });
  assertAmount('25,000-40,000元/月·13薪', { min: 325000, max: 520000 });
});

test('parseAmount: a parenthetical is a note, not part of the figure', () => {
  assertAmount('25-40K·15薪（13 薪 + 2 个月浮动年终奖）', { min: 375000, max: 600000 });
  assertAmount('25-40K（15薪）', { min: 375000, max: 600000 });
  assertAmount('月薪 25-40K（13 薪 + 2 个月浮动年终奖）', { min: 325000, max: 520000 });
});

test('parseAmount: 年薪 is taken as written; a month count beside it changes nothing', () => {
  assertAmount('年薪 50 万（12 薪，另有 option）', { min: 500000, max: 500000 });
  assertAmount('年薪 60-80 万人民币', { min: 600000, max: 800000 });
  assertAmount('税前年薪 40万-60万', { min: 400000, max: 600000 });
  assertAmount('年薪 50 万·14薪', { min: 500000, max: 500000 });
  assertAmount('60-80万/年', { min: 600000, max: 800000 });
  assertAmount('CNY 600,000-800,000 年薪', { min: 600000, max: 800000 });
  assertAmount('25-40K（年薪）', { min: 25000, max: 40000 });
  assertAmount('300K/年', { min: 300000, max: 300000 });
});

test('parseAmount: 万 with no period word is read as written, like a bare "80-90k"', () => {
  assertAmount('60-80 万人民币', { min: 600000, max: 800000 });
  assertAmount('1.5万', { min: 15000, max: 15000 });
});

test('parseAmount: a monthly amount with no month count is not annualized', () => {
  assertAmount('月薪 35k', null);
  assertAmount('base 月薪 35k 起', null);
  assertAmount('3万/月', null);
  assertAmount('每月 2-3 万', null);
  assertAmount('30K/月', null);
  assertAmount('25-40K CNY（月薪）', null);
  assertAmount('SGD 14,000–18,000 per month', null);
});

test('parseAmount: not a salary figure, or not one figure', () => {
  assertAmount('15薪', null);
  assertAmount('13 薪 + 2 个月浮动年终奖', null);
  assertAmount('50 万用户', null);
  assertAmount('年薪面议', null);
  assertAmount('税后年薪 50 万', null);
  assertAmount('25-40K·13薪或15薪', null);
  assertAmount('25-40K·3薪', null);
  // The whole count is read, so "115薪" is not taken as "15薪".
  assertAmount('25-40K·115薪', null);
  assertAmount('年薪 50 万（月薪约 4 万）', null);
  assertAmount('年薪 50 万，月薪 35k', null);
});

test('compensationPeriod: the period of the figure parseAmount returns', () => {
  assert.equal(compensationPeriod('年薪 60-80 万人民币'), 'annual');
  assert.equal(compensationPeriod('25-40K·15薪'), 'annual', 'an amount with a month count is annual');
  assert.equal(compensationPeriod('月薪 35k'), 'monthly');
  assert.equal(compensationPeriod('3万/月'), 'monthly');
  assert.equal(compensationPeriod('25-40K'), null);
  assert.equal(compensationPeriod('SGD 14,000–18,000 per month'), 'monthly', 'English monthly unchanged');
  assert.equal(compensationPeriod('60000 per year'), 'annual');
  assert.equal(compensationPeriod('$20-25/hr'), 'hourly');
});

test('compensationCurrency: one code, one symbol, none, or two', () => {
  assert.equal(compensationCurrency('80-90k USD'), 'USD');
  assert.equal(compensationCurrency('年薪 60-80 万 RMB'), 'CNY', 'RMB canonicalizes to CNY (parent parity)');
  assert.equal(compensationCurrency('€50-60k'), 'EUR', 'an unambiguous symbol resolves');
  assert.equal(compensationCurrency('£45-50k'), 'GBP');
  assert.equal(compensationCurrency('80-90k'), undefined, 'no currency named');
  assert.equal(compensationCurrency('$80-90k'), undefined, 'a bare $ names no single currency');
  assert.equal(compensationCurrency('60k USD / 55k EUR'), '', 'two codes name more than one currency');
});

test('parseAnnualCompensation: rejects non-annual periods, annualizes a month count', () => {
  assert.equal(parseAnnualCompensation('月薪 35k'), null);
  assert.equal(parseAnnualCompensation('$20-25/hr'), null);
  assert.equal(parseAnnualCompensation('5.000 EUR per month'), null);
  assert.equal(parseAnnualCompensation('25-40K·15薪 CNY')?.max, 600000);
  assert.equal(parseAnnualCompensation('65.000 EUR-75.000 EUR')?.min, 65000, 'a repeated currency code is stripped');
  assert.equal(parseAnnualCompensation('65.000 EUR-75.000 EUR')?.max, 75000);
});

// ── branch hardening (coverage ratchet: lock the remaining separator /
// sentinel branches so every Node clears the per-file floor with margin) ──

test('parseAmount: glued dollar-family prefixes are stripped (parent #8313)', () => {
  assertAmount('R$ 8.000', { min: 8000, max: 8000 });
  assertAmount('S$8,000', { min: 8000, max: 8000 });
  assertAmount('A$120k', { min: 120000, max: 120000 });
  assertAmount('C$100k - C$120k', { min: 100000, max: 120000 });
  assertAmount('US$140,000', { min: 140000, max: 140000 });
  assertAmount('CA$140,000', { min: 140000, max: 140000 });
  assertAmount('AU$150k', { min: 150000, max: 150000 });
  assertAmount('NZ$150k', { min: 150000, max: 150000 });
  assertAmount('HK$500,000', { min: 500000, max: 500000 });
  assertAmount('NT$ 1,200,000', { min: 1200000, max: 1200000 });
  assertAmount('MX$80,000', { min: 80000, max: 80000 });
});

test('compensationCurrency: glued dollar-family prefixes name one currency (parent #8313)', () => {
  assert.equal(compensationCurrency('NT$ 1,200,000'), 'TWD');
  assert.equal(compensationCurrency('US$80-90k'), 'USD');
  assert.equal(compensationCurrency('CA$100k'), 'CAD');
  assert.equal(compensationCurrency('AU$100k'), 'AUD');
  assert.equal(compensationCurrency('R$ 8.000'), 'BRL');
  assert.equal(compensationCurrency('S$8,000'), 'SGD');
  assert.equal(compensationCurrency('A$120k'), 'AUD');
  assert.equal(compensationCurrency('C$100k'), 'CAD');
  assert.equal(compensationCurrency('NZ$150k'), 'NZD');
  assert.equal(compensationCurrency('HK$500,000'), 'HKD');
  assert.equal(compensationCurrency('MX$80,000'), 'MXN');
  assert.equal(compensationCurrency('R$ 8.000 or € 5'), '', 'two currencies name more than one');
});

test('parseAmount: both separators with the dot last (US convention) — comma groups, dot is decimal', () => {
  assertAmount('1,234.5', { min: 1234.5, max: 1234.5 });
  assertAmount('1,234.5k', { min: 1234500, max: 1234500 });
  assertAmount('$2,500.75', { min: 2500.75, max: 2500.75 });
});

test('parseAmount: Chinese edges — a 万 bound that is not a plain decimal, and no unit at all', () => {
  assertAmount('1,2万', null);
  assertAmount('60-1,2万', null);
  assertAmount('年薪 60-80', { min: 60, max: 80 });
});

test('parseAmount: null/undefined read as empty, and junk numeric runs stay unparseable', () => {
  assertAmount(null, null);
  assertAmount(undefined, null);
  assertAmount(',,,', null);
  assertAmount('80-,,,', null);
  assertAmount(',,,-80', null);
});

test('compensationPeriod / compensationCurrency / parseAnnualCompensation accept null/undefined', () => {
  assert.equal(compensationPeriod(null), null);
  assert.equal(compensationPeriod(undefined), null);
  assert.equal(compensationCurrency(null), undefined);
  assert.equal(compensationCurrency(undefined), undefined);
  assert.equal(parseAnnualCompensation(null), null);
  assert.equal(parseAnnualCompensation(undefined), null);
});

// ── parent #8313 — read currencies, units, periods and range words ──
// Cases mirror the parent's own suites (tests/salary-text-currencies-units,
// tests/salary-text-range-words, tests/salary-text-indian-notation,
// tests/salary-text-parse and the parseAmount cases of
// tests/salary-swiss-tilde-trailing-symbol); the parent's prescore.mjs cases
// have no web-ui counterpart.

test('parseAmount: Swiss apostrophe grouping and ~ as a range connector (#8313)', () => {
  assertAmount("CHF 120'000", { min: 120000, max: 120000 });
  assertAmount('CHF 120’000 - 150’000', { min: 120000, max: 150000 });
  assertAmount("120'000", { min: 120000, max: 120000 });
  assertAmount("5'12", null);
  assertAmount('8,000,000 ~ 12,000,000', { min: 8000000, max: 12000000 });
  assertAmount('¥8,000,000〜¥12,000,000', { min: 8000000, max: 12000000 });
});

test('parseAmount: dollar-family prefixes and local-currency words (#8313)', () => {
  assertAmount('R$ 8.000', { min: 8000, max: 8000 });
  assertAmount('S$8,000', { min: 8000, max: 8000 });
  assertAmount('A$120k', { min: 120000, max: 120000 });
  assertAmount('C$100k - C$120k', { min: 100000, max: 120000 });
  assertAmount('NT$ 1,200,000', { min: 1200000, max: 1200000 });
  assertAmount('₩60,000,000', { min: 60000000, max: 60000000 });
  assertAmount('₺45.000', { min: 45000, max: 45000 });
  assertAmount('฿50,000', { min: 50000, max: 50000 });
  assertAmount('50.000 zł', { min: 50000, max: 50000 });
  assertAmount('Kč 50 000', { min: 50000, max: 50000 });
  assertAmount('50 000 Kč', { min: 50000, max: 50000 });
  assertAmount('Ft 800 000', { min: 800000, max: 800000 });
  assertAmount('15 000 zł netto', null);
});

test('parseAmount: M / Mio / million and the Indian lakh and crore units (#8313)', () => {
  assertAmount('€1.5M', { min: 1500000, max: 1500000 });
  assertAmount('1,5 M€', { min: 1500000, max: 1500000 });
  assertAmount('1,2 Mio. €', { min: 1200000, max: 1200000 });
  assertAmount('₹12L', { min: 1200000, max: 1200000 });
  assertAmount('12 LPA', { min: 1200000, max: 1200000 });
  assertAmount('8-12 LPA', { min: 800000, max: 1200000 });
  assertAmount('₹1.5 Cr', { min: 15000000, max: 15000000 });
  assertAmount('1.2 Cr per annum', { min: 12000000, max: 12000000 });
});

test('compensationCurrency: dollar-family prefixes, local symbols and words (#8313)', () => {
  assert.equal(compensationCurrency('R$ 8.000'), 'BRL');
  assert.equal(compensationCurrency('A$120k'), 'AUD');
  assert.equal(compensationCurrency('NT$ 1,200,000'), 'TWD');
  assert.equal(compensationCurrency('₩60,000,000'), 'KRW');
  assert.equal(compensationCurrency('50.000 zł'), 'PLN');
  assert.equal(compensationCurrency('50 000 Kč'), 'CZK');
  assert.equal(compensationCurrency('$80K'), undefined, 'a bare $ still names no single currency');
  assert.equal(compensationCurrency('R$ 8.000 or ₩ 5'), '', 'two markers name more than one currency');
});

test('parseAmount: ranges written with words instead of a dash (#8313)', () => {
  assertAmount('$100,000 to $120,000', { min: 100000, max: 120000 });
  assertAmount('100k to 120k', { min: 100000, max: 120000 });
  assertAmount('€60.000 to €80.000', { min: 60000, max: 80000 });
  assertAmount('from $80k to $100k', { min: 80000, max: 100000 });
  assertAmount('between $90,000 and $110,000', { min: 90000, max: 110000 });
  assertAmount('Between 90k and 110k per year', { min: 90000, max: 110000 });
  assertAmount('$100,000 through $120,000', { min: 100000, max: 120000 });
  assert.equal(parseAnnualCompensation('$100k to $120k USD')?.min, 100000);
  assert.equal(parseAnnualCompensation('$100k to $120k USD')?.max, 120000);
  assert.equal(parseAnnualCompensation('$50 to $60 per hour'), null);
  assertAmount('up to $200k', null);
  assertAmount('$100,000 to', null);
});

test('parseAmount: Indian 3-2-2 grouping, Rs. marker and "a year"/"p.a." suffixes', () => {
  // Indian digit grouping (3-2-2) reads as the full figure, not the first group.
  assertAmount('6,00,000 - 9,00,000 INR per annum', { min: 600000, max: 900000 });
  assertAmount('12,00,000', { min: 1200000, max: 1200000 });
  assertAmount('1,23,45,678', { min: 12345678, max: 12345678 });
  assertAmount('6,50,000', { min: 650000, max: 650000 });
  // The rupee symbol and "Rs." marker are stripped like any other currency mark.
  assertAmount('₹6,50,000 – ₹9,75,000', { min: 650000, max: 975000 });
  assertAmount('₹12,00,000 per annum', { min: 1200000, max: 1200000 });
  assertAmount('Rs. 12,00,000 p.a.', { min: 1200000, max: 1200000 });
  assertAmount('Rs 8,00,000', { min: 800000, max: 800000 });
  // "a year" and "p.a." close an annual figure like "per year" already does.
  assertAmount('$100,000 - $120,000 a year', { min: 100000, max: 120000 });
  assertAmount('$100k - $120k a year', { min: 100000, max: 120000 });
  assertAmount('$80,000-$95,000 p.a.', { min: 80000, max: 95000 });
  assertAmount('90,000 USD a year', { min: 90000, max: 90000 });
  assert.equal(compensationPeriod('$100,000 - $120,000 a year'), 'annual');
  assert.equal(compensationPeriod('12,00,000 p.a.'), 'annual');
  // Review-timing prose is not a pay period: an explicit non-annual period
  // beats a trailing "a year" / "p.a.".
  assertAmount('$5,000 USD • per month; review after a year', null);
  assertAmount('5,000 USD per month, reviewed a year', null);
  assertAmount('60,000 per month p.a.', null);
  assert.equal(compensationPeriod('$5,000 USD • per month; review after a year'), 'monthly');
  assert.equal(compensationPeriod('5,000 USD per month, reviewed a year'), 'monthly');
  assert.equal(compensationPeriod('$25/hr, reviewed a year'), 'hourly');
  // ₹ names exactly one currency; "Rs" does not, so it stays a no-guess.
  assert.equal(compensationCurrency('₹12,00,000 – ₹18,00,000'), 'INR');
  assert.equal(compensationCurrency('Rs. 12,00,000'), undefined);
});

test('parseAmount: JD labels, bullet suffixes, magnitude brackets and notes', () => {
  assertAmount('Annual Annual Salary Range: $165,000 - $190,000', { min: 165000, max: 190000 });
  assertAmount('$204.4K – $352K • Offers Equity', { min: 204400, max: 352000 });
  assertAmount('$220,000 - $400,000 USD per year', { min: 220000, max: 400000 });
  assertAmount('$220,000 - $400,000 per year USD', { min: 220000, max: 400000 });
  assertAmount('$150,000 (note: negotiable)', { min: 150000, max: 150000 });
  assertAmount('€50,000 – €60,000 (Spain)', { min: 50000, max: 60000 });
  assertAmount('Salary: €35.000 - €45.000', { min: 35000, max: 45000 });
  // A bracketed magnitude scales the figure instead of being dropped as a note.
  assertAmount('80–100 USD (in thousands)', { min: 80000, max: 100000 });
  assertAmount('80-100 (thousands)', { min: 80000, max: 100000 });
  assertAmount('80-100 USD (in K)', { min: 80000, max: 100000 });
  assertAmount('80–100 (in thousands USD)', { min: 80000, max: 100000 });
  // A magnitude bracket followed by an annual suffix or trailing currency
  // code is still the scale of the figure beside it.
  assertAmount('80–100 USD (in thousands) per year', { min: 80000, max: 100000 });
  assertAmount('80-100 (in thousands) per year', { min: 80000, max: 100000 });
  assertAmount('80-100 (in thousands) USD', { min: 80000, max: 100000 });
  assertAmount('80-100 (in thousands) per year USD', { min: 80000, max: 100000 });
  assertAmount('₹8-12 (LPA) per annum', { min: 800000, max: 1200000 });
  assertAmount('1.2 (millions)', { min: 1200000, max: 1200000 });
  assertAmount('80k (in thousands)', null); // two magnitudes fail closed
  // A non-annual period fails closed wherever it sits, even in the text the
  // parser cuts away around the figure.
  assertAmount('Monthly salary: 5,000 USD', null);
  assertAmount('5,000 USD • per month', null);
  assertAmount('€4,000 – €5,000 (per month)', null);
  assertAmount('500 CAD (per day)', null);
  assertAmount('100k (weekly)', null);
  assertAmount('$40/hr', null);
});

test('parseAmount: any supported unit or period in a magnitude bracket scales, never a note', () => {
  // Indian magnitude brackets (LPA / lakh(s) / crore(s)) scale the figure the
  // same way their inline spellings do; they must not be dropped as notes.
  assertAmount('₹8-12 (LPA)', { min: 800000, max: 1200000 });
  assertAmount('8-12 (lakhs)', { min: 800000, max: 1200000 });
  assertAmount('80-100 (in lakhs)', { min: 8000000, max: 10000000 });
  assertAmount('8-12 (lacs)', { min: 800000, max: 1200000 });
  assertAmount('1-2 (crore)', { min: 10000000, max: 20000000 });
  assertAmount('1.2 (in Cr)', { min: 12000000, max: 12000000 });
  assertAmount('1.2 (crores)', { min: 12000000, max: 12000000 });
  assertAmount('1.2 (M)', { min: 1200000, max: 1200000 });
  assertAmount('1.2 (in Mio.)', { min: 1200000, max: 1200000 });
  assertAmount('1.2 (mm)', { min: 1200000, max: 1200000 });
  // A period word inside the bracket does not stop it being a magnitude.
  assertAmount('80-100 (thousands per year)', { min: 80000, max: 100000 });
  assertAmount('80-100 (thousands/year)', { min: 80000, max: 100000 });
  assertAmount('80-100 USD (in thousands per annum)', { min: 80000, max: 100000 });
  assertAmount('80-100 (in thousands p.a.)', { min: 80000, max: 100000 });
  assertAmount('8-12 (lakhs per year)', { min: 800000, max: 1200000 });
  // Two magnitudes still fail closed, inline or bracketed.
  assertAmount('80k (in thousands)', null);
  assertAmount('₹8-12 LPA (in lakhs)', null);
  // A note that names a magnitude but is not one complete unit fails closed
  // rather than dropping the unit and returning the figure in base units.
  assertAmount('80-100 (thousands negotiable)', null);
  assertAmount('8-12 (lakhs negotiable)', null);
});

test('parseAmount: a full-number bound does not inherit the other bound’s magnitude unit', () => {
  // "80k-120,000": the comma-grouped bound is already a full amount, so the
  // bare "k" on the other edge must not scale it to 120,000,000.
  assertAmount('80k-120,000', { min: 80000, max: 120000 });
  assertAmount('80,000-90k', { min: 80000, max: 90000 });
  assertAmount('10000-20k', { min: 10000, max: 20000 });
  assertAmount('80k-90000', { min: 80000, max: 90000 });
  assertAmount('₹80k-120000', { min: 80000, max: 120000 });
  assertAmount('80.000-90k', { min: 80000, max: 90000 });
  // A short scaled prefix on either side still inherits the other edge's unit,
  // but inheriting must not overshoot the bound that carries the unit.
  assertAmount('80k-120', { min: 80000, max: 120000 });
  assertAmount('80k-900', { min: 80000, max: 900000 });
  assertAmount('500-2k', { min: 500, max: 2000 });
  assertAmount('800-1.5k', { min: 800, max: 1500 });
  assertAmount('1.5-2M', { min: 1500000, max: 2000000 });
  assertAmount('2.5万-40000', { min: 25000, max: 40000 });
  // Two scaled bounds on the same order inherit the unit even above 1000.
  assertAmount('1000-1500k', { min: 1000000, max: 1500000 });
  assertAmount('1,200-1,500k', { min: 1200000, max: 1500000 });
  assertAmount('10-200k', { min: 10000, max: 200000 });
  assertAmount('80-900k', { min: 80000, max: 900000 });
  // A full-number bound that merely sits within 100× of the other edge is
  // still a full number, not a scaled prefix ("1000-20k" is 1000-20000).
  assertAmount('1000-20k', { min: 1000, max: 20000 });
  assertAmount('5000-80k', { min: 5000, max: 80000 });
  assertAmount('2000-50k', { min: 2000, max: 50000 });
  // Chinese: a full-number bound keeps its scale on either side.
  assertAmount('20000-3万', { min: 20000, max: 30000 });
  assertAmount('1000-20万', { min: 1000, max: 200000 });
  assertAmount('1000-1500万', { min: 10000000, max: 15000000 });
  assertAmount('300-2万', { min: 300, max: 20000 });
  // Three-place decimal beside a magnitude unit is ambiguous — fail closed.
  assertAmount('1.500-2万', null);
  assertAmount('1.500-2M', null);
  assertAmount('1.500-2 (in thousands)', null);
  // A plain-decimal reading that would overshoot the other bound is not
  // ambiguous: the period-grouped reading is the only plausible one.
  assertAmount('800.000-1.2M', { min: 800000, max: 1200000 });
  assertAmount('100.000-1.5M', { min: 100000, max: 1500000 });
  assertAmount('2.5万-40.000', { min: 25000, max: 40000 });
  assertAmount('2.500万-40.000', { min: 25000, max: 40000 });
  assertAmount('80k-50,000', null);
  assertAmount('1.2M-800.000', null);
  assertAmount('1.500-2.000 (in thousands)', null);
  // Comma grouping stays unambiguous next to a bracket scale.
  assertAmount('1,500-2,000 (in thousands)', { min: 1500000, max: 2000000 });
});

test('a trailing token is a currency only when it is a real ISO-4217 code', () => {
  assertAmount('100k tax', null); // a qualifier read as salary data must fail
  assertAmount('450k SEK', { min: 450000, max: 450000 });
  assertAmount('80-90k eur', { min: 80000, max: 90000 });
  assert.equal(isCurrencyCode('usd'), true);
  assert.equal(isCurrencyCode('OTE'), false);
  assert.equal(isCurrencyCode('tax'), false);
  assert.equal(parseAmount('600k RMB')?.mid, 600000, 'RMB is the usual spelling of CNY');
  assert.equal(parseAmount('600k rmb')?.mid, 600000, 'RMB suffix stripped, any case');
  assert.equal(compensationCurrency('600k RMB'), 'CNY', 'RMB canonicalizes to CNY');
});

test('compensationPeriod: weekly and daily, weak hints, abbreviated forms (#8313)', () => {
  assert.equal(compensationPeriod('200 EUR per day'), 'daily');
  assert.equal(compensationPeriod('1,000 USD/week'), 'weekly');
  assert.equal(compensationPeriod('Annual salary: 100k'), 'annual');
  // "an hour", "a month", "a week" and "a day" name the pay period the way
  // "a year" does, and "per yr" / "/y" close an annual figure like "per year".
  assert.equal(compensationPeriod('$50 an hour'), 'hourly');
  assert.equal(compensationPeriod('$60 - $70 an hr'), 'hourly');
  assert.equal(compensationPeriod('$4,000 a month'), 'monthly');
  assert.equal(compensationPeriod('$900 a week'), 'weekly');
  assert.equal(compensationPeriod('$200 a day'), 'daily');
  assert.equal(compensationPeriod('$25/h'), 'hourly');
  assert.equal(compensationPeriod('$4,000 per mo'), 'monthly');
  assert.equal(compensationPeriod('$120k per yr'), 'annual');
  assert.equal(compensationPeriod('$25 per hour, reviewed twice a year'), 'hourly', 'an explicit period beats a weak annual hint');
  // The weak forms keep their figures unparseable; the strong annual ones parse.
  assert.equal(parseAmount('$50 an hour'), null);
  assert.equal(parseAmount('$4,000 a month'), null);
  assert.equal(parseAmount('$120k per yr')?.mid, 120000);
  assert.equal(parseAmount('120k/y')?.mid, 120000);
  assert.equal(parseAmount('£50,000 gross per annum')?.mid, 50000);
});

test('parseAmount: conflicting period words fail closed, never read as annual', () => {
  // A monthly label or bullet plus an unrelated "annual" must not pass the
  // annual gate and be stripped down to a bare number.
  assertAmount('Monthly salary: 5,000 USD annual', null);
  assertAmount('Monthly salary: 5,000 USD • annual bonus', null);
  assert.equal(compensationPeriod('Monthly salary: 5,000 USD annual'), null);
  assert.equal(parseAnnualCompensation('Monthly salary: 5,000 USD annual'), null);
  assert.equal(compensationPeriod('$25/hr, reviewed a year'), 'hourly');
});

test('parseAmount: a bare period inside a trailing parenthetical is not a note', () => {
  assertAmount('5,000 USD (month)', null);
  assertAmount('5,000 USD (mo)', null);
  assertAmount('5,000 USD (hr)', null);
  assertAmount('5,000 USD (h)', null);
  assertAmount('5,000 USD (week)', null);
  assertAmount('5,000 USD (day)', null);
  assert.equal(compensationPeriod('5,000 USD (week)'), 'weekly');
  assertAmount('$120k (yr)', { min: 120000, max: 120000 });
  assert.equal(compensationPeriod('$120k (yr)'), 'annual');
  assert.equal(compensationPeriod('$120k (p.a.)'), 'annual');
  assert.equal(compensationPeriod('$120k (p. a.)'), 'annual');
  assert.equal(compensationPeriod('$120k (y)'), 'annual');
  assertAmount('$120k/yr (annual)', { min: 120000, max: 120000 });
  assert.equal(compensationPeriod('$120k/yr (annual)'), 'annual');
  assert.equal(compensationPeriod('$40 (h)'), 'hourly');
  assert.equal(compensationPeriod('$40 (H)'), 'hourly');
  assertAmount('$40 (h) per year', null);
});

test('parseAmount / compensationCurrency: Romanian lei and glued zł markers (#8313)', () => {
  assertAmount('50.000 lei', { min: 50000, max: 50000 });
  assertAmount('5.000 de lei', { min: 5000, max: 5000 });
  assertAmount('lei 50.000', { min: 50000, max: 50000 });
  assertAmount('50.000lei', { min: 50000, max: 50000 });
  assertAmount('50.000 lei netto', null);
  assert.equal(compensationCurrency('50.000 lei'), 'RON');
  assert.equal(compensationCurrency('5.000 de lei'), 'RON');
  assert.equal(compensationCurrency('lei 50.000'), 'RON');
  assert.equal(compensationCurrency('50.000lei'), 'RON');
  assert.equal(compensationCurrency('Lei sarà responsabile per RAL 40.000'), undefined, 'prose "Lei" is not a currency');
  assert.equal(compensationCurrency('Lei va conduce echipa, salariu 40.000 lei'), 'RON', 'prose followed by a real lei salary');
  assert.equal(compensationCurrency('Lei va conduce echipa, salariu 40.000 EUR'), 'EUR');
  assert.equal(compensationCurrency('50zł'), 'PLN');
  assert.equal(compensationCurrency('50.000zł'), 'PLN');
  assertAmount('50zł', { min: 50, max: 50 });
  assertAmount('50.000zł', { min: 50000, max: 50000 });
});
