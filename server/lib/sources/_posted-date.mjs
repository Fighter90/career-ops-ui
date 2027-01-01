/**
 * Job.postedAt for a source that prints the day a posting went up, not a time.
 * Mirrors the parent's providers/_posted-date.mjs (upstream #10051).
 *
 * scan.mjs / the web-ui scan-row date keep the UTC day of postedAt, and a scan
 * window compares it with UTC midnights. Date.parse reads a feed's
 * "Mon, 23 Nov 2026 00:00:00 +0100" as 23:00 UTC the day before, so a posting
 * stamped at a midnight east of UTC landed on the day before its printed day.
 * postedDateMs never reads a day earlier than its UTC midnight; a clock time
 * is returned as the instant date parse gives it.
 *
 * Pure helper — no fetch, no network, no parent-project dependency. The
 * sources registry skips `_`-prefixed files, so this module is never loaded as
 * a source.
 */

const DAY_MS = 86_400_000;

// The zone after a clock time: "Z", "GMT", "UTC", "+01:00", "+0100".
const ZONE_RE = /(:\d\d(?:\.\d{1,9})?)\s*(?:Z|GMT|UTC|[+-]\d\d:?\d\d)$/i;

/**
 * @param {number} instant
 * @param {string} printed - The same moment as the source prints it, without its zone.
 * @returns {number} The instant, or the UTC midnight of its day if that is later.
 */
function notBeforeItsDay(instant, printed) {
  const inUtc = Date.parse(printed + (/[ap]m$/i.test(printed) ? ' UTC' : 'Z'));
  return inUtc % DAY_MS === 0 ? Math.max(instant, inUtc) : instant;
}

/**
 * Epoch ms of a posting date as a source prints it: what Date.parse reads, but
 * never earlier than the day's UTC midnight when the text names a day (no clock
 * time, or 00:00 in its own zone). A midnight west of UTC is later and already
 * on the right day, so it stays.
 *
 * @param {unknown} value
 * @returns {number | undefined} undefined when the value is not a date string
 */
export function postedDateMs(value) {
  if (typeof value !== 'string') return undefined;
  const text = value.trim();
  const instant = Date.parse(text);
  if (Number.isNaN(instant)) return undefined;
  return notBeforeItsDay(instant, text.replace(ZONE_RE, '$1'));
}
