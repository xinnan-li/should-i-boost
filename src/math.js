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

  // A deliberately narrow, single-sentence shortcut. Unrecognized text never fills the form.
  function readExample(text) {
    const raw = String(text).normalize('NFKC');
    if (/\d\s+\d/u.test(raw)) return null;
    const input = raw.replace(/\s+/gu, '').replace(/[。.!！]$/u, '');
    if (input.length > 90) return null;
    const match = /^(?:现在|目前|原来)?(?:每天|日预算)(\d{1,8}(?:\.\d{1,2})?)元?[,、]?(?:每天)?(加到|调到|再加|加)(\d{1,8}(?:\.\d{1,2})?)元?[,、]?(?:先)?(?:跑|试投|试|投)(\d{1,3})天$/u.exec(input);
    if (!match || +match[4] < 1 || +match[4] > 365) return null;
    return { current: match[1], proposal: match[3], duration: match[4],
      meaning: match[2].endsWith('到') ? 'target' : 'extra' };
  }

  const api = Object.freeze({ money, compare, cost, readExample });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else scope.BoostMath = api;
})(globalThis);
