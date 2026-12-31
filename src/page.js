/* Should I Boost? Community · © 2026 Xinnan Li · See LICENSE and NOTICE.md */
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const text = (id, string) => {
    const node = byId(id);
    node.textContent = string;
    if (node.classList.contains('amount')) node.classList.toggle('long', string.length > 11);
  };
  const values = names => names.map(name => byId(name).value.trim());
  const assign = (names, list) => names.forEach((name, i) => { byId(name).value = list[i] ?? ''; });
  const format = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });
  const yuan = fen => format.format(fen / 100) + ' 元';
  const price = fen => fen === null ? '—' : '¥' + format.format(fen / 100);
  const budgetFields = ['current', 'proposal', 'duration'];
  const costFields = ['spent', 'contacts', 'suitable'];
  const reply = document.querySelector('.reply');
  let mode = 'budget';
  let recognized = '';
  let editing = false;

  function resetCopy() {
    text('copy', '复制这句话');
    text('copyStatus', '');
  }

  function show(message) {
    byId(mode + 'Error').hidden = !message;
    text(mode + 'Error', message || '');
    byId(mode + 'Results').hidden = Boolean(message);
    reply.hidden = Boolean(message);
    if (message) text('replyText', '');
    resetCopy();
  }

  function drawBudget() {
    if (editing) return show('可以点「提取数字」，也可以手填预算和天数。');
    const data = values(budgetFields);
    if (data.includes('')) return show('填好原日预算、提到的金额和天数，就能对比两种说法。');
    const row = BoostMath.compare(...data);
    text('diffLabel', row.days + ' 天，两种说法相差');
    text('diff', price(row.difference));
    for (const key of ['target', 'extra']) {
      const entry = row[key];
      const change = entry.change === 0 ? '与原计划一样' :
        (entry.change < 0 ? '少花 ' : '多花 ') + yuan(Math.abs(entry.change));
      text(key + 'Name', (key === 'target' ? '每天调到 ' : '每天再加 ') + yuan(row.offer));
      text(key + 'Total', '共 ' + yuan(entry.total));
      const width = row.extra.total === 0 ? 0 : 100 * entry.total / row.extra.total;
      byId(key + 'Bar').style.width = width + '%';
      byId(key).classList.toggle('picked', recognized === key);
      text(key + 'Detail', '每天 ' + yuan(entry.daily) + ' · ' + change);
    }
    text('baseline', '按原预算每天 ' + yuan(row.now) + '，' + row.days + ' 天共 ' + yuan(row.base) + '。');
    const question = row.now === 0 ?
      '原日预算是 0 元，想确认新上限是每天 ' + yuan(row.offer) + '，共 ' + row.days + ' 天，对吗？' :
      '确认一下，您说的 ' + yuan(row.offer) + '是每天的总预算，还是在原来每天 ' +
      yuan(row.now) + '的基础上再加？按 ' + row.days + ' 天算，合计预算上限是多少？';
    text('replyText', question);
    show();
  }

  function drawCost() {
    const data = values(costFields);
    if (!data[0] || !data[1]) return show('请填实际广告费和去重后的留资人数。');
    const c = BoostMath.cost(...data);
    text('cpl', price(c.perContact));
    text('cpq', price(c.perQualified));
    const explain = n => '广告费 ' + yuan(c.value) + ' ÷ ' + n + ' 人';
    text('cplNote', c.count ? explain(c.count) : '目前没有留资，无法计算单价。');
    text('cpqNote', c.qualified === null ? '尚未填写合适人数。' :
      c.qualified === 0 ? '还没有确认合适的人，无法计算单价。' : explain(c.qualified));
    text('replyText', c.count ?
      '这批去重后的 ' + c.count + ' 位客户里，有多少人符合约定条件？还有几位没联系上？' :
      '这段时间没有留资，能否一起核对统计日期和销售回填，确认数据是否完整？');
    show();
  }

  function refresh() {
    try {
      if (mode === 'budget') drawBudget();
      else drawCost();
    } catch (e) {
      if (!(e instanceof RangeError)) throw e;
      show(e.message);
    }
  }

  function switchTo(name) {
    mode = name;
    for (const tab of ['budget', 'cost']) {
      byId(tab).hidden = tab !== mode;
      byId(tab + 'Btn').setAttribute('aria-pressed', String(tab === mode));
    }
    refresh();
  }

  function extract() {
    const item = BoostMath.readExample(byId('quote').value);
    if (!item) {
      editing = true;
      recognized = '';
      assign(budgetFields, []);
      text('quoteHint', '没读到完整的单句。请按示例填写，或直接填下方三个数。');
    } else {
      assign(budgetFields, [item.current, item.proposal, item.duration]);
      recognized = item.meaning;
      editing = false;
      text('quoteHint', '读到「' + (recognized === 'target' ? '调到' : '再加') + '」的说法，请核对数字。');
    }
    refresh();
  }

  for (const tab of ['budget', 'cost']) {
    byId(tab + 'Btn').addEventListener('click', () => switchTo(tab));
  }
  for (const field of budgetFields) {
    byId(field).addEventListener('input', () => {
      editing = false;
      recognized = '';
      text('quoteHint', '当前按手填数字计算。');
      refresh();
    });
  }
  for (const field of costFields) byId(field).addEventListener('input', refresh);
  byId('quote').addEventListener('input', () => {
    editing = Boolean(byId('quote').value.trim());
    recognized = '';
    assign(budgetFields, []);
    text('quoteHint', editing ? '点击「提取数字」后核对结果。' : '只贴预算这句，隐去姓名和账号。');
    refresh();
  });
  byId('extract').addEventListener('click', extract);
  byId('demo').addEventListener('click', () => {
    byId('quote').value = '现在每天 300 元，每天加到 500 元，先跑 3 天。';
    extract();
  });
  byId('clearBudget').addEventListener('click', () => {
    byId('quote').value = '';
    byId('quote').dispatchEvent(new Event('input'));
    byId('current').focus();
  });
  byId('costDemo').addEventListener('click', () => {
    assign(costFields, ['4500', '30', '9']);
    refresh();
  });
  byId('clearCost').addEventListener('click', () => {
    assign(costFields, []);
    refresh();
    byId('spent').focus();
  });
  byId('copy').addEventListener('click', async () => {
    const value = byId('replyText').textContent;
    if (reply.hidden || !value) return;
    try {
      await navigator.clipboard.writeText(value);
      if (byId('replyText').textContent === value) text('copy', '已复制');
    } catch {
      if (byId('replyText').textContent !== value) return;
      const selected = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(byId('replyText'));
      selected.removeAllRanges();
      selected.addRange(range);
      text('copyStatus', '请手动复制选中的文字。');
    }
  });

  // Always open on fictional example values. Do not restore any previously pasted text.
  function sample() {
    byId('quote').value = '';
    editing = false;
    recognized = '';
    assign(budgetFields, ['300', '500', '3']);
    assign(costFields, ['4500', '30', '9']);
    text('quoteHint', '下方为示例。粘贴前请隐去姓名和账号。');
    switchTo('budget');
  }
  sample();
  window.addEventListener('pageshow', e => { if (e.persisted) sample(); });
})();
