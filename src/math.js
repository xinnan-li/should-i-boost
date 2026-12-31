/* Should I Boost? Community · © 2026 Xinnan Li · See LICENSE and NOTICE.md */
(function (scope) {
  'use strict';

  // All monetary inputs are yuan strings. Do the arithmetic in integer fen.
  function money(text) {
    const raw = String(text).trim();
    if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(raw)) {
      throw new RangeError('金额请填非负数字，整数最多 8 位，小数最多 2 位。');
    }
    const [whole, fraction = ''] = raw.split('.');
    return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  }

  function wholeNumber(text, max, hint) {
    const raw = String(text).trim();
    if (!/^\d{1,8}$/.test(raw) || Number(raw) > max) throw new RangeError(hint);
    return Number(raw);
  }

  function compare(current, proposal, duration) {
    const now = money(current);
    const offer = money(proposal);
    const days = wholeNumber(duration, 365, '天数请填 1 到 365 的整数。');
    if (!days) throw new RangeError('至少要算 1 天。');
    const base = now * days;
    const total = offer * days;
    return {
      days, now, offer, base,
      target: { daily: offer, total, change: total - base },
      extra: { daily: now + offer, total: base + total, change: total },
      difference: base
    };
  }

  function cost(spent, contacts, suitable) {
    const value = money(spent);
    const count = wholeNumber(contacts, 99999999, '留资人数请填非负整数，最多 8 位。');
    const qualified = String(suitable ?? '').trim() === '' ? null :
      wholeNumber(suitable, count, '合适人数须为非负整数，且不能超过留资人数。');
    // A missing denominator or a zero denominator cannot imply a zero cost.
    function per(n) {
      if (n === null || n === 0) return null;
      return Math.floor((value + Math.floor(n / 2)) / n);
    }
    return { value, count, qualified, perContact: per(count), perQualified: per(qualified) };
  }

  // Extract only one well-bounded daily request. "加" alone does not settle the intent.
  function daysOf(s) {
    if (/^\d{1,3}$/.test(s)) return Number(s);
    const digits = '零一二三四五六七八九';
    s = s.replace('两', '二');
    if (s.length === 1 && digits.includes(s)) return digits.indexOf(s);
    const m = /^([一二三四五六七八九]?)十([一二三四五六七八九]?)$/.exec(s);
    return m ? (m[1] ? digits.indexOf(m[1]) : 1) * 10 + (m[2] ? digits.indexOf(m[2]) : 0) : NaN;
  }
  function readExample(text) {
    if (String(text).length > 240) return null;
    const raw = String(text).normalize('NFKC');
    if (/\d\s+\d/u.test(raw)) return null;
    const input = raw.replace(/\s+/gu, '').replace(/[。.!?]$/u, '')
      .replace(/[,、]?(?:可以吗|行吗|好吗|怎么样|行不行|可以么|吧)$/u, '');
    if (!input || input.length > 90) return null;
    const old = /^(?:现在|目前|原来)?(?:每天|日预算)(\d{1,8}(?:\.\d{1,2})?)元?[,、]?/.exec(input);
    const rest = old ? input.slice(old[0].length) : input;
    const m = /^(?:这周末|本周末|周末|下周)?(?:(?:先)?(?:试投|跑|试|投)([\d一二两三四五六七八九十]{1,3})天[,、]?)?(每天|日预算)?(加到|调到|再加|加)(\d{1,8}(?:\.\d{1,2})?)元?(?:[,、]?(?:先)?(?:跑|试投|试|投)([\d一二两三四五六七八九十]{1,3})天)?$/u.exec(rest);
    if (!m || Boolean(m[1]) === Boolean(m[5]) || (!old && !m[2])) return null;
    const duration = daysOf(m[1] || m[5]);
    if (!Number.isInteger(duration) || duration < 1 || duration > 365) return null;
    return { current: old?.[1] || '', proposal: m[4], duration: String(duration),
      meaning: m[3].endsWith('到') ? 'target' : m[3] === '再加' ? 'extra' : 'unclear' };
  }

  const missing = v => v == null || String(v).trim() === '';
  const zeroOrCount = v => wholeNumber(v, 99999999, '人数请填 0 或正整数，最多 8 位。');

  function batch(fields) {
    const row = cost(fields.spend, fields.contacts, fields.qualified);
    const pending = missing(fields.pending) ? null : zeroOrCount(fields.pending);
    if (pending !== null && pending + (row.qualified ?? 0) > row.count)
      throw new RangeError('已确认合适和待确认的人数之和不能超过去重留资人数。');
    return { ...row, pending };
  }

  // Compare raw fractions before rounding for display, including when volumes are large.
  function change(after, before, afterCount = 1, beforeCount = 1) {
    if (after == null || before == null || !afterCount || !beforeCount) return null;
    const a = BigInt(after) * BigInt(beforeCount);
    const b = BigInt(before) * BigInt(afterCount);
    if (!b) return null;
    return Number(a - b) / Number(b) * 100;
  }

  function periods(previous, current) {
    const read = (data, name) => {
      try { return batch(data); }
      catch (error) {
        if (!(error instanceof RangeError)) throw error;
        throw new RangeError(name + ' · ' + error.message);
      }
    };
    const a = read(previous, '上期'), b = read(current, '本期');
    return { previous:a, current:b, changes:{
      spend: change(b.value,a.value), contacts: change(b.count,a.count),
      qualified: change(b.qualified,a.qualified), pending: change(b.pending,a.pending),
      cpl: change(b.value,a.value,b.count,a.count),
      cpq: change(b.value,a.value,b.qualified,a.qualified)
    }};
  }

  // Smallest total number of qualified leads such that current spend / total
  // is strictly below the final prior-period reference. No extrapolation.
  function crossover(a,b,aligned = false) {
    if (aligned !== true || a.pending !== 0 ||
        !a.qualified || b.qualified === null || !a.value || !b.pending) return null;
    const amount = BigInt(b.value) * BigInt(a.qualified);
    const base = BigInt(a.value);
    const floor = amount / base;
    const q = BigInt(b.qualified);
    if (floor < q) return { status:'below' };
    const max = q + BigInt(b.pending);
    const tie = amount % base === 0n && floor > q && floor <= max ? Number(floor - q) : null;
    if (floor >= max) return { status:'unreachable', tie };
    const total = Number(floor + 1n);
    return { status:'reachable', tie, additional:total - b.qualified, total,
      unit:Math.floor((b.value + Math.floor(total / 2)) / total) };
  }

  function funnel(opened, spoken, contacts, seen, clicked) {
    const extended = !missing(seen) || !missing(clicked);
    if (extended && (missing(seen) || missing(clicked)))
      throw new RangeError('请同时填看到笔记、点击笔记的人数，或把这两格都留空。');
    const labels = ['打开私信','开口咨询','留下联系方式'];
    const raw = [opened,spoken,contacts];
    if (extended) { raw.unshift(seen,clicked); labels.unshift('看到笔记','点击笔记'); }
    const counts = raw.map(zeroOrCount);
    const rows = counts.map((count,i) => {
      const previous = counts[i-1];
      if (i && count > previous) throw new RangeError('「' + labels[i] + '」人数不能超过「' + labels[i-1] + '」人数，请核对是否为同一批人。');
      return { name:labels[i], count, rate:previous ? count / previous * 100 : null,
        lost: i ? previous - count : null, width:counts[0] ? count / counts[0] * 100 : 0 };
    });
    const fromOpen = counts.at(-3), leads = counts.at(-1);
    return { rows, fromOpen:fromOpen ? leads / fromOpen * 100 : null,
      fromChat:counts.at(-2) ? leads / counts.at(-2) * 100 : null,
      total:counts[0] ? leads / counts[0] * 100 : null };
  }
  const api = Object.freeze({ money, compare, cost, readExample, batch, periods, crossover, funnel });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else scope.BoostMath = api;
})(globalThis);
