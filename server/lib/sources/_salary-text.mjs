// @ts-check
// Shared free-text salary parsing: one reading of an amount or range string
// ("80-90k", "$123,684—$254,644 USD", "45.000,00") for every caller that turns
// written compensation into numbers — salary-gap.mjs's observation log and the
// providers whose payload carries salary only as free text. Files prefixed
// with _ are never loaded as providers (see _registry.mjs).

/**
 * Rewrite a number's separators into a form parseFloat reads correctly.
 *
 * Both separators mean different things in different markets: Spain, Germany,
 * Italy, the Netherlands and Brazil group thousands with a period ("35.000" is
 * 35000) and write cents after a comma ("45.000,00" is 45000), the US and UK
 * the other way round. Which separator means what has to be decided BEFORE
 * either is touched — deleting every comma first turns "45.000,00" into
 * "45.00000", which reads as 45.
 *
 * @param {string} numStr - The numeric run, currency already stripped.
 * @returns {string} The same number with `.` as its only separator.
 */
function canonicalizeSeparators(numStr) {
  const lastComma = numStr.lastIndexOf(',');
  const lastDot = numStr.lastIndexOf('.');

  // Both present: the LAST one is the decimal separator and the other is
  // grouping. True in both conventions, which is what makes it decidable —
  // "45.000,00" and "123,684.50" are the same shape written two ways, and
  // nothing else has to be guessed.
  if (lastComma !== -1 && lastDot !== -1) {
    const decimal = lastComma > lastDot ? ',' : '.';
    const grouping = decimal === ',' ? '.' : ',';
    return numStr.split(grouping).join('').replace(decimal, '.');
  }

  // Only one separator, so its role is genuinely ambiguous and is inferred
  // from what follows it: exactly three digits and not a fourth reads as
  // grouping ("35.000", "123,684"), anything else as a decimal point ("82.5",
  // "45000,50").
  //
  // A three-place decimal ("1.250") stays ambiguous without knowing the
  // document's locale; reading it as grouped remains the safer default for a
  // salary field, in both directions.
  const sep = lastComma !== -1 ? ',' : lastDot !== -1 ? '.' : null;
  if (sep === null) return numStr;
  // Indian grouping runs 3-2-2 from the right ("12,00,000" for 1.2 million):
  // no dot, and the last comma is followed by three digits, so the heuristic
  // below keeps the first comma as a decimal point and reads the leading group
  // as the whole figure — "6,00,000" became 6. The full pattern is unambiguous
  // (a western grouping of the same digits is "1,200,000"), so read it here.
  if (sep === ',' && /^\d{1,2}(?:,\d{2})+,\d{3}$/.test(numStr)) {
    return numStr.replace(/,/g, '');
  }
  const grouped = new RegExp(`(\\d)\\${sep}(?=\\d{3}(?!\\d))`, 'g');
  return numStr.replace(grouped, '$1').replace(sep, '.');
}

// Chinese spellings: 万/萬 (x10,000), "N薪" (months of pay per year), the
// 年薪 / 月薪 period words, 税前 (gross) and the 人民币 / 元 currency words.
const ZH_HINT_RE = /[万萬薪元]|人民币|人民幣|[税稅][前后後]|[\/／]\s*[年月]|每[年月]/;
const ZH_MONTHS_RE = /[\s·•*×xX,]*(\d+)\s*薪/g;
const ZH_ANNUAL_RE = /年薪|\/\s*年|每年/;
const ZH_MONTHLY_RE = /月薪|\/\s*月|每月/;
const ZH_UNIT = /** @type {Record<string, number>} */ ({ k: 1000, K: 1000, 万: 10000, 萬: 10000 });

/**
 * The one "N薪" month count a text states, undefined when it states none, NaN
 * when it states two different ones.
 *
 * @param {string} text
 * @returns {number | undefined}
 */
function zhMonthCount(text) {
  const counts = new Set([...text.matchAll(ZH_MONTHS_RE)].map((m) => Number(m[1])));
  if (counts.size > 1) return NaN;
  return counts.size === 1 ? [...counts][0] : undefined;
}

/**
 * parseAmount() for a string written the Chinese way ("25-40K·15薪",
 * "年薪 60-80 万人民币"). The result is always an annual figure: a 年薪 amount
 * is taken as written, and an amount with a month count is that count of
 * monthly pay ("25-40K·15薪" is 375,000-600,000). A monthly amount with no
 * month count stays unparseable, for the reason parseAmount() gives for "per
 * month": the multiplier is not in the string. So does 税后 (net pay), and so
 * does anything with words left over once the known tokens are removed
 * ("35k 起", "50 万用户").
 *
 * A parenthetical is a note, not part of the figure: it is read for the
 * period words, and for a month count when the text outside it states none
 * ("25-40K（15薪）").
 *
 * @param {string} raw
 * @returns {{min: number, max: number, mid: number} | null}
 */
function parseChineseAmount(raw) {
  const text = raw.normalize('NFKC');
  if (/[税稅][后後]/.test(text)) return null;
  const notes = [...text.matchAll(/\(([^()]*)\)/g)].map((m) => m[1]).join(' ');
  let s = text.replace(/\([^()]*\)/g, ' ');

  const months = zhMonthCount(s) ?? zhMonthCount(notes);
  // A count outside 12-24 ("0薪", "3薪") is not months of pay per year.
  if (months !== undefined && !(months >= 12 && months <= 24)) return null;
  // The period words count wherever they stand: "25-40K（月薪）" is monthly.
  const annual = ZH_ANNUAL_RE.test(text);
  const monthly = ZH_MONTHLY_RE.test(text);
  if (annual && monthly) return null;
  if (monthly && months === undefined) return null;

  s = s
    .replace(ZH_MONTHS_RE, ' ')
    .replace(/年薪|月薪|[税稅]前|每[年月]|\/\s*[年月]/g, ' ')
    .replace(/人民[币幣]|(?<![A-Za-z])(?:[A-Z]{3}|rmb|cny)(?![A-Za-z])|[€$£¥元]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const bounds = s.match(/^(\d[\d.,]*)\s*([kK万萬])?(?:\s*(?:[-–—~]|至|到)\s*(\d[\d.,]*)\s*([kK万萬])?)?$/);
  if (!bounds) return null;
  const toNum = (numStr, unit) => {
    // "2.5万" is a decimal, never period-grouped thousands.
    const n = /[万萬]/.test(unit ?? '')
      ? (/^\d+(?:\.\d+)?$/.test(numStr) ? parseFloat(numStr) : NaN)
      : parseFloat(canonicalizeSeparators(numStr));
    return Number.isNaN(n) ? null : n * (unit ? ZH_UNIT[unit] : 1);
  };
  const lo = toNum(bounds[1], bounds[2] || bounds[4]); // "60-80 万": 万 applies to both
  const hi = bounds[3] === undefined ? lo : toNum(bounds[3], bounds[4] || bounds[2]);
  if (lo === null || hi === null) return null;
  const factor = annual ? 1 : months ?? 1;
  const min = Math.min(lo, hi) * factor, max = Math.max(lo, hi) * factor;
  return { min, max, mid: (min + max) / 2 };
}

// ISO-4217 active alpha codes (as of 2026). Any three-capital token is not
// necessarily a currency: Indian tenants write "12 LPA" and "8-12 CTC", which
// a bare [A-Z]{3} turns into a fake code and a wrong-magnitude figure. Only
// this whitelist reads as a currency code (RMB kept as the legacy spelling
// the Chinese parser exposes). Kept in sync with zoho-recruit.mjs until the
// source imports this module.
const ISO_4217_CODES = [
  'AED', 'AFN', 'ALL', 'AMD', 'ANG', 'AOA', 'ARS', 'AUD', 'AWG', 'AZN',
  'BAM', 'BBD', 'BDT', 'BGN', 'BHD', 'BIF', 'BMD', 'BND', 'BOB', 'BOV', 'BRL', 'BSD', 'BTN', 'BWP', 'BYN', 'BZD',
  'CAD', 'CDF', 'CHE', 'CHF', 'CHW', 'CLF', 'CLP', 'CNY', 'COP', 'COU', 'CRC', 'CUP', 'CVE', 'CZK',
  'DJF', 'DKK', 'DOP', 'DZD',
  'EGP', 'ERN', 'ETB', 'EUR',
  'FJD', 'FKP',
  'GBP', 'GEL', 'GHS', 'GIP', 'GMD', 'GNF', 'GTQ', 'GYD',
  'HKD', 'HNL', 'HTG', 'HUF',
  'IDR', 'ILS', 'INR', 'IQD', 'IRR', 'ISK',
  'JMD', 'JOD', 'JPY',
  'KES', 'KGS', 'KHR', 'KMF', 'KPW', 'KRW', 'KWD', 'KYD', 'KZT',
  'LAK', 'LBP', 'LKR', 'LRD', 'LSL', 'LYD',
  'MAD', 'MDL', 'MGA', 'MKD', 'MMK', 'MNT', 'MOP', 'MRU', 'MUR', 'MVR', 'MWK', 'MXN', 'MXV', 'MYR', 'MZN',
  'NAD', 'NGN', 'NIO', 'NOK', 'NPR', 'NZD',
  'OMR',
  'PAB', 'PEN', 'PGK', 'PHP', 'PKR', 'PLN', 'PYG',
  'QAR',
  'RMB', 'RON', 'RSD', 'RUB', 'RWF',
  'SAR', 'SBD', 'SCR', 'SDG', 'SEK', 'SGD', 'SHP', 'SLE', 'SOS', 'SRD', 'SSP', 'STN', 'SYP', 'SZL',
  'THB', 'TJS', 'TMT', 'TND', 'TOP', 'TRY', 'TTD', 'TWD', 'TZS',
  'UAH', 'UGX', 'USD', 'USN', 'UYI', 'UYU', 'UYW', 'UZS',
  'VES', 'VND', 'VUV',
  'WST',
  'XAF', 'XCD', 'XDR', 'XOF', 'XPF', 'XSU', 'XTS', 'XUA',
  'YER',
  'ZAR', 'ZMW', 'ZWG', 'ZWL',
];
const ISO_4217_SRC = ISO_4217_CODES.join('|');
const CURRENCY_PREFIX_RE = new RegExp(`(^|[\\s–—-])(?:[Kk][Rr]\\.?|[Rr][Ss]\\.?|(?:${ISO_4217_SRC}))\\s*(?=\\d)`, 'g');
const CURRENCY_TRAILING_RE = new RegExp(`\\s*(?:${ISO_4217_SRC})\\s*$`, 'i');
const CURRENCY_CODE_RE = new RegExp(`(?<![A-Za-z])(?:${ISO_4217_SRC})(?![A-Za-z])`, 'g');
// Indian magnitude words are not absolute annual amounts: "12 LPA" is 12
// lakhs per annum (~1,200,000), not 12. Refuse them rather than unit-mangle.
const INDIAN_MAGNITUDE_RE = /\b(?:lpa|ctc|lakhs?|lacs?)\b/i;

/**
 * Parse a written amount or range into numbers. Annual suffixes and currency
 * tokens are stripped, never interpreted: the currency is the caller's to
 * read, and a non-annual period ("/hr", "per month") leaves the string
 * unparseable, so it returns null rather than a figure in the wrong unit.
 * Chinese spellings are read by parseChineseAmount() above.
 *
 * @param {unknown} raw
 * @returns {{min: number, max: number, mid: number} | null}
 */
export function parseAmount(raw) {
  let s = String(raw ?? '').trim();
  if (!s || s === '?' || s === '-' || /^(n\/?a|null)$/i.test(s)) return null;
  if (INDIAN_MAGNITUDE_RE.test(s)) return null;
  if (ZH_HINT_RE.test(s)) return parseChineseAmount(s);
  // Keep period recognition separate from amount parsing, but allow an explicit
  // annual suffix to coexist with the numeric value.
  // It may appear on either side of a trailing currency token ("60k CAD per
  // year" or "60k per year CAD"), so strip annual/currency/annual in that
  // order. Other periods remain unparseable because callers must annualize them
  // from the JD's own inputs before treating them as annual gross.
  // "a year" ("$100,000 - $120,000 a year") and "p.a." close an annual
  // figure the same way "per year" does.
  const stripAnnual = (value) => value.replace(/\s*(?:\/\s*(?:year|yr)|per\s+(?:year|annum)|a\s+(?:year|yr)|p\.\s*a\.?|annual(?:ly)?|yearly)\s*$/i, '').trim();
  s = stripAnnual(s);
  // Nordic spellings (#6620): a "kr"/"kr." marker, an Indian "Rs"/"Rs."
  // marker, or an upper-case ISO code in
  // front of a bound ("kr 1.100.000 – 1.400.000", "NOK 2 000 000-2 600 000"),
  // a trailing "kr" ("650 000 kr"), the ",-" that ends a whole-kroner amount
  // ("650 000,-"), and a space as the thousands separator. Only a single space
  // (or a no-break / thin space) followed by exactly three digits and no fourth
  // is grouping, so "80 - 90k" and other spaced ranges keep their meaning.
  s = s
    .replace(CURRENCY_PREFIX_RE, '$1')
    .replace(/\s*[Kk][Rr]\.?$/, '')
    .replace(/,-(?=\s|$|[–—-])/g, '')
    .replace(/(\d)[    ](?=\d{3}(?!\d))/g, '$1')
    // Dollar-family prefixes glued to the figure ("NT$ 1,200,000",
    // "C$100k - C$120k", "US$140,000") are currency, not part of the amount.
    .replace(/(?<![A-Za-z])(?:US|CA|AU|NZ|HK|NT|MX|R|S|A|C)\$/g, '')
    .trim();
  // Strip currency symbols anywhere (US pay-transparency ranges often repeat the
  // symbol on both bounds: "$123,684—$254,644 USD") and a trailing ISO-4217
  // alpha code (any case — "450k SEK", "80-90k eur"). Only a whitelisted code
  // is stripped, so magnitude suffixes ("k") and words like "LPA"/"CTC" survive
  // (the latter already refused above).
  s = s.replace(/[€$£¥₹]/g, '').replace(CURRENCY_TRAILING_RE, '').trim();
  s = stripAnnual(s);
  const toNum = (numStr, kFlag) => {
    const n = parseFloat(canonicalizeSeparators(numStr));
    return Number.isNaN(n) ? null : (kFlag ? n * 1000 : n);
  };
  const range = s.match(/^([\d.,]+)\s*(k)?\s*[-–—]\s*([\d.,]+)\s*(k)?$/i);
  if (range) {
    const lo = toNum(range[1], range[2] || range[4]); // "80-90k": k applies to both
    const hi = toNum(range[3], range[4] || range[2]);
    if (lo === null || hi === null) return null;
    const min = Math.min(lo, hi), max = Math.max(lo, hi);
    return { min, max, mid: (min + max) / 2 };
  }
  const single = s.match(/^([\d.,]+)\s*(k)?$/i);
  if (single) {
    const v = toNum(single[1], single[2]);
    return v === null ? null : { min: v, max: v, mid: v };
  }
  return null;
}

/**
 * The pay period a compensation string names, or null when it names none.
 *
 * @param {unknown} raw
 * @returns {'annual' | 'monthly' | 'weekly' | 'daily' | 'hourly' | null}
 */
export function compensationPeriod(raw) {
  const value = String(raw ?? '');
  // Chinese: 年薪 is annual, and so is an amount with an "N薪" month count,
  // because parseAmount() annualizes it. 月薪 alone is monthly.
  const zh = value.normalize('NFKC');
  if (ZH_ANNUAL_RE.test(zh) || /\d\s*薪/.test(zh)) return 'annual';
  if (ZH_MONTHLY_RE.test(zh)) return 'monthly';
  if (/(?:\/\s*(?:year|yr)\b|\bper\s+(?:year|annum)\b|\bannual(?:ly)?\b|\byearly\b)/i.test(value)) return 'annual';
  if (/(?:\/\s*(?:month|mo)\b|\bper\s+month\b|\bmonthly\b)/i.test(value)) return 'monthly';
  if (/(?:\/\s*(?:hour|hr)\b|\bper\s+hour\b|\bhourly\b)/i.test(value)) return 'hourly';
  if (/(?:\/\s*(?:week|wk)\b|\bper\s+week\b|\bweekly\b)/i.test(value)) return 'weekly';
  if (/(?:\/\s*day\b|\bper\s+day\b|\bdaily\b)/i.test(value)) return 'daily';
  // Weak annual hints, checked only after every explicit pay period: "a year"
  // and "p.a." also appear in review-timing prose ("reviewed twice a year"),
  // which must never reclassify a monthly or hourly figure as annual pay.
  if (/\ba\s+(?:year|yr)\b|\bp\.\s*a\.?(?![a-z])/i.test(value)) return 'annual';
  return null;
}

// Symbols that name exactly one currency. `$` does not (USD, CAD, AUD…).
const CURRENCY_SYMBOLS = /** @type {Record<string, string>} */ ({ '€': 'EUR', '£': 'GBP', '₹': 'INR' });
// Dollar-family prefixes that name one currency ("NT$" is TWD, not a bare $).
const CURRENCY_MARKERS = /** @type {[RegExp, string][]} */ ([
  [/(?<![A-Za-z])R\$/, 'BRL'], [/(?<![A-Za-z])S\$/, 'SGD'], [/(?<![A-Za-z])(?:A|AU)\$/, 'AUD'], [/(?<![A-Za-z])(?:C|CA)\$/, 'CAD'],
  [/(?<![A-Za-z])NZ\$/, 'NZD'], [/(?<![A-Za-z])HK\$/, 'HKD'], [/(?<![A-Za-z])NT\$/, 'TWD'], [/(?<![A-Za-z])US\$/, 'USD'], [/(?<![A-Za-z])MX\$/, 'MXN'],
]);
/**
 * The currency a compensation string names: its one upper-case three-letter
 * code ("USD"), else its one unambiguous symbol (€, £, ₹). `undefined` when it
 * names none, a bare `$` included, so the caller may fall back to another
 * source; `''` when it names more than one, so no fallback overrides the text.
 *
 * @param {unknown} raw
 * @returns {string | undefined}
 */
export function compensationCurrency(raw) {
  const text = String(raw ?? '');
  const codes = new Set(text.match(CURRENCY_CODE_RE) || []);
  const symbols = new Set([...text].map((c) => CURRENCY_SYMBOLS[c]).filter(Boolean));
  for (const [re, code] of CURRENCY_MARKERS) if (re.test(text)) symbols.add(code);
  if (codes.size === 1) return [...codes][0];
  if (codes.size === 0 && symbols.size === 1) return [...symbols][0];
  if (codes.size === 0 && symbols.size === 0) return undefined;
  return '';
}

/**
 * parseAmount() for an annual figure whose string may repeat its currency
 * code after each bound ("65.000 EUR-75.000 EUR"). null when the string names
 * a non-annual period ("$20-25/hr", "5.000 EUR per month") or no amount.
 *
 * @param {unknown} raw
 * @returns {{min: number, max: number, mid: number} | null}
 */
export function parseAnnualCompensation(raw) {
  const text = String(raw ?? '');
  const period = compensationPeriod(text);
  if (period && period !== 'annual') return null;
  return parseAmount(text.replace(CURRENCY_CODE_RE, ' ').replace(/\s+/g, ' '));
}
