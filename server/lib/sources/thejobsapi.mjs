/**
 * The Jobs API daily US feed. Five pages of up to 100 jobs, no credentials.
 * Only the page size and the feed's own cursor leave the scanner.
 */
import { delay, fetchJson } from '../http-json.mjs';
import { DESCRIPTION_CAP } from '../html-to-text.mjs';

export const meta = { value: 'thejobsapi', label: 'The Jobs API', region: 'en' };
export const FEED_URL = 'https://api.thejobsapi.com/v1/demo/jobs';

export function assertTheJobsApiUrl(url) {
  if (url !== FEED_URL) throw new Error('thejobsapi: expected the public US feed URL');
}

const text = value => typeof value === 'string' ? value.trim() : '';

function salaryLabel(pay) {
  const min = Number.isFinite(pay?.min) ? pay.min : null;
  const max = Number.isFinite(pay?.max) ? pay.max : null;
  if (min === null && max === null) return '';
  const amount = min === null ? `up to ${max}` : max === null ? `from ${min}`
    : min === max ? String(min) : `${min}–${max}`;
  const period = text(pay.period).toLowerCase();
  return [amount, text(pay.currency)].filter(Boolean).join(' ') + (period ? '/' + period : '');
}

function normalize(job) {
  const title = text(job?.title);
  const company = text(job?.organization);
  const url = text(job?.url);
  if (!title || !company || !url || job.status === 'expired') return null;
  try {
    const link = new URL(url);
    if (link.protocol !== 'https:' || link.username || link.password) return null;
  } catch { return null; }
  const labels = Array.isArray(job.locations) ? job.locations.map(loc => text(loc?.label)).filter(Boolean) : [];
  const isRemote = job.remote === true || job.work_arrangement === 'remote';
  const posted = Date.parse(text(job.posted_at));
  return {
    id: 'thejobsapi-' + (Number.isSafeInteger(job.id) ? job.id : url),
    title, company, url,
    salary: salaryLabel(job.salary),
    location: [...new Set(labels)].join('; '),
    isRemote,
    workplaceType: isRemote ? 'Remote' : job.work_arrangement === 'hybrid' ? 'Hybrid'
      : job.work_arrangement === 'onsite' ? 'Onsite' : '',
    relocates: false,
    date: Number.isFinite(posted) ? new Date(posted).toISOString().slice(0, 10) : '',
    snippet: text(job.description_text).slice(0, DESCRIPTION_CAP),
    source: meta.value,
  };
}

export async function fetchTheJobsApi(feedUrl = FEED_URL, opts = {}) {
  assertTheJobsApiUrl(feedUrl);
  const { fetchImpl = fetch, signal, pageDelayMs = 1000 } = opts;
  const jobs = new Map();
  const seen = new Set();
  const url = new URL(FEED_URL);
  url.searchParams.set('limit', '100');
  for (let page = 0; page < 5; page++) {
    if (page) await delay(pageDelayMs, signal);
    let data;
    try {
      data = await fetchJson(fetchImpl, url.href, { signal, redirect: 'error' });
      if (!Array.isArray(data?.jobs)) throw new Error('thejobsapi: missing jobs array');
    } catch (err) {
      // Page 1 failing means the feed is unusable; a later page failing
      // after earlier pages succeeded keeps the partials already collected.
      if (page === 0) throw err;
      console.warn(`thejobsapi: page ${page + 1} failed — ${err?.message || err} (keeping ${jobs.size} jobs fetched so far)`);
      break;
    }
    for (const entry of data.jobs) {
      const job = normalize(entry);
      if (job && !jobs.has(job.url)) jobs.set(job.url, job);
    }
    const cursor = text(data.next_cursor);
    if (!cursor || seen.has(cursor) || !data.jobs.length) break;
    seen.add(cursor);
    url.searchParams.set('cursor', cursor);
  }
  return [...jobs.values()];
}
