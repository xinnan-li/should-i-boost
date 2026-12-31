/* Should I Boost? Community · © 2026 Xinnan Li · See LICENSE and NOTICE.md */
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const read = id => byId(id).value.trim();
  const text = (id, value) => { byId(id).textContent = value; };
  const el = (tag, className, value) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value != null) node.textContent = value;
    return node;
  };
  const fmt = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });
  const price = n => n === null ? '—' : '¥' + fmt.format(n / 100);
  const people = n => n === null ? '未知' : fmt.format(n) + ' 人';
  const yuan = n => n === null ? '待核' : fmt.format(n / 100) + ' 元';
  const percent = n => {
    if (n == null) return '—';
    if (n > 0 && n < 0.05) return '<0.1%';
    if (n < 100 && n >= 99.95) return '>99.9%';
    return fmt.format(Math.round(n * 10) / 10) + '%';
  };
  const delta = n => n == null ? '—' : n === 0 ? '持平' :
    Math.abs(n) < 0.05 ? (n > 0 ? '微升' : '微降') :
      (n > 0 ? '+' : '−') + fmt.format(Math.round(Math.abs(n) * 10) / 10) + '%';
  const output = byId('output');
  const reply = document.querySelector('.reply');
  const groups = {
    budget: ['current','proposal','duration'],
    cost: ['spent','contacts','suitable','pending'],
    funnel: ['opened','spoken','left','seen','clicked'],
    review: ['prevSpend','prevCount','prevFit','prevWait','nowSpend','nowCount','nowFit','nowWait']
  };

  // Examples have their own read-only view. They are never assigned to input fields.
  const cases = {
    budget: {
      title:'差一个「到」字，差 900 元',
      intro:'「这周末试三天，每天加 500，可以吗？」这句话漏掉了一个数。问了店长，才知道平时每天投 300 元。',
      facts:[['原日预算','300 元'],['提到的金额','500 元'],['试投时长','3 天']],
      values:['300','500','3']
    },
    cost: {
      title:'150 元，买到的是谁？',
      intro:'30 人留过联系方式。销售已确认 9 人有需求，另有 6 人还没联系上。',
      facts:[['实际广告费','4,500 元'],['去重留资','30 人'],['已确认合适','9 人'],['还没确认','6 人']],
      values:['4500','30','9','6']
    },
    funnel: {
      title:'40% 和 51.6% 都算对了',
      intro:'同一场投放，投手从打开私信的人开始算，销售从开口的人开始算。先说清楚第一步数的是谁。',
      facts:[['打开私信','40 人'],['开口咨询','31 人'],['留下联系方式','16 人']],
      values:['40','31','16','','']
    },
    review: {
      title:'多拿 10 个电话，合适的少 1 人',
      intro:'同一计划，统计天数、跟进时长、去重和筛选标准相同。上期已跟完，本期还有 6 人没确认。',
      facts:[['实际广告费','4,000 → 4,500 元'],['留资人数','20 → 30 人'],['已确认合适','10 → 9 人'],['还没确认','0 → 6 人']],
      values:['4000','20','10','0','4500','30','9','6']
    }
  };
  const modes = Object.keys(groups);
  let mode = 'budget', example = false, recognized = '', editing = false;
  const started = new Set();
  const initialHint = byId('quoteHint').textContent;

  function number(label, value, detail) {
    output.append(el('div','eyebrow',label),el('strong',value.length > 10 ? 'amount long' : 'amount',value));
    if (detail) output.append(el('p','equation',detail));
  }

  function track(parent, label, value, ratio, detail, picked = false) {
    const bar = el('div',picked ? 'track picked' : 'track');
    const row = el('div','row');
    row.append(el('b','',label),el('b','',value));
    const rail = el('div','rail');
    rail.setAttribute('aria-hidden','true');
    const fill = el('i');
    fill.style.width = ratio + '%';
    rail.append(fill);
    bar.append(row,rail);
    if (detail) bar.append(el('small','',detail));
    parent.append(bar);
  }

  function notice(message) {
    output.replaceChildren(el('p','empty',message));
  }

  function response(title, body, button = '复制这句话') {
    if (!started.has(mode) && !example) return;
    text('replyTitle', title);
    text('replyText', (example ? '【模拟示例】' : '') + body);
    text('copy',button);
    reply.hidden = false;
  }

  function budget(data, demo) {
    if (!demo && editing) return notice('点「提取数字」核对这句话，或直接填写下面三格。');
    const need = ['原日预算','提到的金额','试投天数'].filter((_,i) => !data[i]);
    if (need.length) return notice('请补' + need.join('、') + '，再核对两种说法的总预算。');
    const row = BoostMath.compare(...data);
    const intent = demo ? '' : recognized;
    number(row.days + ' 天，两种说法相差',price(row.difference));
    const tracks = el('div','tracks');
    for (const key of ['target','extra']) {
      const entry = row[key];
      const change = entry.change === 0 ? '与原计划一样' :
        (entry.change < 0 ? '比原计划少 ' : '比原计划多 ') + yuan(Math.abs(entry.change));
      track(tracks,(key === 'target' ? '每天调到 ' : '每天再加 ') + yuan(row.offer),
        '共 ' + yuan(entry.total),row.extra.total ? entry.total / row.extra.total * 100 : 0,
        '每天 ' + yuan(entry.daily) + ' · ' + change,intent === key);
    }
    output.append(tracks,el('p','baseline','原预算每天 ' + yuan(row.now) + '，' + row.days + ' 天共 ' + yuan(row.base) + '。'));
    const exact = intent === 'target' || intent === 'extra';
    const picked = exact ? row[intent] : row.target;
    const question = !row.now || exact ?
      '我确认一下，新上限是每天 ' + yuan(picked.daily) + '，跑 ' + row.days + ' 天，合计最多 ' + yuan(picked.total) + '，对吗？' :
      '我确认一下，' + row.days + ' 天合计上限是 ' + yuan(row.target.total) + '（每天调到 ' + yuan(row.offer) +
      '），还是 ' + yuan(row.extra.total) + '（每天再加 ' + yuan(row.offer) + '）？';
    response('可以这样回投手',question + '先别改，等我确认。');
  }

  function batchOf([spend, contacts, qualified, pending]) {
    return { spend, contacts, qualified, pending };
  }

  function cost(data) {
    if (!data[0] || !data[1]) return notice('请补' + [!data[0] && '实际广告费', !data[1] && '去重留资人数'].filter(Boolean).join('、') + '。');
    const c = BoostMath.batch(batchOf(data));
    const explain = n => '广告费 ' + yuan(c.value) + ' ÷ ' + people(n);
    number('每位留资客户',price(c.perContact),c.count ? explain(c.count) : '没有人留资，暂时算不出单价。');
    output.append(el('hr'));
    number('每位已确认合适的客户',price(c.perQualified),
      !c.count ? '还没有留资。' : c.qualified === null ? '合适人数未知，先留空。' :
      c.qualified === 0 ? '已确认合适的有 0 人，无法计算单价。' : explain(c.qualified));
    const state = c.pending == null ? '跟进进度待核对。' : c.pending ? '还有 ' + people(c.pending) + '待确认。' : '这批已跟完。';
    output.append(el('p','baseline',(c.count ? state : '') + '符合条件不代表已经成交。'));
    let q;
    if (!c.count) q = '这期花了 ' + yuan(c.value) + '，暂时没有留资。能核对一下统计日期和销售回填是否完整吗？';
    else {
      const base = '这批共有 ' + people(c.count) + '留资，';
      const known = '已确认 ' + people(c.qualified) + '符合条件，';
      if (c.qualified == null && c.pending == null) q = base + '有几人符合约定条件？还有几人没确认？';
      else if (c.qualified == null && c.pending === c.count) q = base + '目前都还没确认，预计什么时候能完成首轮回访？';
      else if (c.qualified == null) q = base + '已跟完的 ' + people(c.count - c.pending) + '里，有几人符合约定条件？';
      else if (c.pending == null && c.qualified < c.count) q = base + known + '其余 ' + people(c.count - c.qualified) + '里还有几人没确认？';
      else if (c.pending) q = base + known + '还有 ' + people(c.pending) + '待确认。谁负责跟进，什么时候回填结果？';
      else if (!c.qualified) q = base + '都未达到约定条件。能按不合适的原因分组，看看最常见的是哪一项吗？';
      else q = base + known + '其中有几人实际成交？能一起核对订单和退款吗？';
    }
    byId('useBatch').hidden = example || !started.has('cost') || groups.review.slice(4).some(id => read(id));
    response('可以这样问销售',q);
  }

  function funnel(data) {
    const need = ['打开私信','开口咨询','留下联系方式'].filter((_,i) => !data[i]);
    if (need.length) return notice('请补' + need.join('、') + '的人数。没有人时填 0。');
    const f = BoostMath.funnel(...data);
    const lead = f.rows.at(-1).count;
    const line = (name,i,rate) => name + ' ' + people(f.rows.at(i).count) + ' → 留资 ' + people(lead) +
      (rate == null ? '，起点人数为 0，无法计算比例' : '，占 ' + percent(rate));
    number('打开私信的人中，留下联系方式的占比',percent(f.fromOpen));
    output.append(el('p','equation',line('开口咨询',-2,f.fromChat) + '。'));
    const tracks = el('div','steps');
    f.rows.forEach(r => track(tracks,r.name,people(r.count),r.width,
      r.lost == null ? '' : '比上一步少 ' + people(r.lost) + ' · 上一步转化 ' + percent(r.rate)));
    output.append(tracks,el('p','baseline','同一批人，起点不同，比例也会不同。人数差只说明在哪一步减少。'));
    const before = f.rows.length > 3 ? line('看到笔记',0,f.total) + '。\n' : '';
    const lost = f.rows.slice(1).map(r => '到「' + r.name + '」少 ' + people(r.lost)).join('，');
    response('可以带去周会的漏斗摘要',before + line('打开私信',-3,f.fromOpen) + '。\n' +
      line('开口咨询',-2,f.fromChat) + '。\n' + lost + '。先核对路径和去重方式，再查原因。','复制漏斗摘要');
  }

  function scenario(a,b,aligned) {
    const cross = BoostMath.crossover(a,b,aligned);
    if (!aligned) return '先核对统计天数、跟进时长、去重和筛选标准。确认一致后再比变化。';
    if (a.qualified === null || b.qualified === null) return '合适人数还没填全，先向销售核对。不根据留资单价判断客户质量。';
    if (a.pending == null || b.pending == null) return '待确认人数还没填全。跟完了填 0，未知留空。';
    if (a.pending) return '上期还有 ' + people(a.pending) + '待确认，先跟完上期再比较。';
    if (!a.qualified) return '上期没有已确认合适的客户，缺少可比的单人成本。';
    if (!a.value) return '上期广告费为 0，不能用它推算降幅。';
    if (!cross) return '两期都已跟完。下一步对照成交、退款和每单能留下的钱。';
    if (cross.status === 'below') return '每位合适客户的成本目前已低于上期。还有 ' + people(b.pending) + '的结果待补。';
    const prefix = '假设花费不变。本期还有 ' + people(b.pending) + '待确认。';
    const equal = cross.tie ? '再有 ' + people(cross.tie) + '合适就持平。' : '';
    if (cross.status === 'unreachable') return prefix + (equal ? '全部合适也只能持平。' : '即使全部合适，单人成本仍高于上期。');
    return prefix + equal + '至少再有 ' + people(cross.additional) + '合适，单人成本才会低于上期（共 ' +
      people(cross.total) + '，约 ' + yuan(cross.unit) + '/人）。';
  }

  function review(data,demo) {
    const fields = [[0,'上期广告费'],[1,'上期留资人数'],[4,'本期广告费'],[5,'本期留资人数']];
    const need = fields.filter(([i]) => !data[i]).map(([,name]) => name);
    if (need.length) return notice('请补' + need.join('、') + '。');
    const { previous:a, current:b, changes:diff } = BoostMath.periods(batchOf(data.slice(0,4)),batchOf(data.slice(4)));
    const aligned = demo || byId('aligned').checked;
    const rows = [
      ['广告费','value','spend',price],['留资人数','count','contacts',people],
      ['已确认合适','qualified','qualified',people],['还没确认','pending','pending',people],
      ['留资成本','perContact','cpl',price],['合适客户成本','perQualified','cpq',price]
    ];
    const inProgress = a.pending !== 0 || b.pending !== 0;
    const heading = !aligned ? '先核对，两期能直接比吗？' :
      diff.cpl != null && diff.cpq != null && diff.cpl * diff.cpq < 0 ?
        (diff.cpl < 0 ? '留资便宜了，合适的客户更贵了' : '留资贵了，合适的客户更便宜了') :
        '两期复盘 · 按当前跟进结果';
    output.append(el('h3','reviewTitle',heading));
    const table = el('table','matrix');
    table.setAttribute('aria-label','上期与本期数据对照');
    const head = table.createTHead().insertRow();
    for (const label of ['指标','上期','本期','变化']) {
      const th = el('th','',label);
      th.scope = 'col';
      head.append(th);
    }
    const body = table.createTBody();
    const lines = [];
    for (const [name,key,metric,show] of rows) {
      const tr = body.insertRow();
      const label = el('th','',name);
      label.scope = 'row';
      tr.append(label);
      const x = show(a[key]), y = show(b[key]);
      const change = aligned ? delta(diff[metric]) : '待核';
      tr.insertCell().textContent = x;
      tr.insertCell().textContent = y;
      tr.insertCell().textContent = change;
      const fullName = metric === 'cpq' ? '每位合适客户成本' : metric === 'cpl' ? '每条留资成本' : name;
      lines.push(fullName + ' ' + x + ' → ' + y + (aligned && diff[metric] != null ? '（' + change + '）' : ''));
    }
    const message = scenario(a,b,aligned);
    output.append(table,el('p','matrixHint',(inProgress && aligned ? '按当前回填暂算。' : '') + '— 表示缺数或分母为 0。变化按原值计算。'),
      el('p','decision',message));
    const intro = !aligned ? '【两期数据待核对】暂不比较变化。' :
      '【投放周报】同一计划，上期 → 本期。' + (inProgress ? '按目前已回填的结果暂算。' : '两期已跟完。');
    const next = !aligned || !inProgress ? '' : '\n请销售补齐跟进结果，再核对成交和退款。';
    response(aligned ? '可复制的投放周报' : '先把核对单发给同事',
      intro + '\n' + lines.slice(0,2).join('，') + '。\n' + lines.slice(2,4).join('，') + '。\n' +
      lines.slice(4).join('，') + '。\n' + message + next,aligned ? '复制周报' : '复制核对单');
  }

  function render() {
    const preview = !started.has(mode) && !example;
    const demo = preview || example;
    output.replaceChildren();
    byId('useBatch').hidden = true;
    text('state', demo ? (preview ? '模拟示例 · 填写后自动换成你的结果' : '模拟示例 · 仅供演示') : '你的数据 · 本机计算');
    byId('state').classList.toggle('sim',demo);
    reply.hidden = true;
    text('replyText','');
    text('copyStatus','');
    const input = demo ? cases[mode].values : groups[mode].map(read);
    try {
      ({ budget, cost, funnel, review })[mode](input,demo);
    } catch (e) {
      if (!(e instanceof RangeError)) throw e;
      notice(e.message);
    }
  }

  function switchTo(name,demo = false) {
    mode = name;
    example = demo;
    for (const tab of modes) {
      byId(tab).hidden = tab !== name || demo;
      const control = byId(tab + 'Btn');
      control.setAttribute('aria-pressed',String(tab === name));
      control.setAttribute('aria-controls',demo && tab === name ? 'sample' : tab);
    }
    byId('sample').hidden = !demo;
    if (demo) {
      const item = cases[name];
      text('sampleKind','模拟案例　0' + (modes.indexOf(name)+1));
      text('sampleTitle',item.title);
      text('sampleIntro',item.intro);
      const facts = byId('sampleFacts');
      facts.replaceChildren();
      for (const [key,value] of item.facts) {
        const row = el('div','row');
        row.append(el('dt','',key),el('dd','',value));
        facts.append(row);
      }
    }
    render();
  }

  function reset(name) {
    for (const id of groups[name]) byId(id).value = '';
    if (name === 'review') byId('aligned').checked = false;
    if (name === 'funnel') byId('moreStages').open = false;
    if (name === 'budget') {
      byId('quote').value = '';
      text('quoteHint',initialHint);
      recognized = '';
      editing = false;
    }
  }

  function extract() {
    const item = BoostMath.readExample(read('quote'));
    started.add('budget');
    if (!item) {
      text('quoteHint','没读到明确的单句，请直接核对下方三格。');
      editing = false;
      recognized = '';
    } else {
      byId('current').value = item.current;
      byId('proposal').value = item.proposal;
      byId('duration').value = item.duration;
      recognized = item.meaning;
      editing = false;
      const meaning = recognized === 'target' ? '读到新的日预算。' :
        recognized === 'extra' ? '读到每天追加的金额。' : '「加」有两种理解。';
      text('quoteHint',meaning + (!item.current ? '还差原日预算。' : '请核对这三个数。'));
      if (!item.current) byId('current').focus();
    }
    render();
  }

  for (const tab of modes) {
    byId(tab + 'Btn').addEventListener('click',() => switchTo(tab));
    document.querySelector('[data-example="' + tab + '"]').addEventListener('click',() => {
      switchTo(tab,true);
      byId('back').focus({preventScroll:true});
    });
    document.querySelector('[data-clear="' + tab + '"]').addEventListener('click',() => {
      reset(tab);
      started.add(tab);
      render();
      byId(tab === 'budget' ? 'quote' : groups[tab][0]).focus();
    });
    for (const id of groups[tab]) {
      byId(id).addEventListener('input',() => {
        started.add(tab);
        if (tab === 'budget') {
          editing = false;
          if (id !== 'current' || !recognized) {
            recognized = '';
            text('quoteHint','按下方手填数字核算。');
          } else text('quoteHint','按下方数字核算。请与原话核对。');
        }
        if (tab === 'review') byId('aligned').checked = false;
        render();
      });
    }
  }
  byId('back').addEventListener('click',() => {
    switchTo(mode);
    document.querySelector('[data-example="' + mode + '"]').focus({preventScroll:true});
  });
  byId('quote').addEventListener('input',() => {
    started.add('budget');
    editing = Boolean(read('quote'));
    recognized = '';
    for (const id of groups.budget) byId(id).value = '';
    text('quoteHint',editing ? '提取后请核对数字。改原话会清空下方三格。' : initialHint);
    render();
  });
  byId('extract').addEventListener('click',extract);
  byId('useBatch').addEventListener('click',() => {
    const dest = groups.review.slice(4);
    if (mode !== 'cost' || example || byId('useBatch').hidden || dest.some(id => read(id))) return;
    dest.forEach((id,index) => { byId(id).value = read(groups.cost[index]); });
    byId('aligned').checked = false;
    started.add('review');
    switchTo('review');
    byId('prevSpend').focus({preventScroll:true});
  });
  byId('aligned').addEventListener('change',() => { started.add('review'); render(); });
  const stages = byId('moreStages');
  const stageLabel = stages.querySelector('summary');
  function updateStages() {
    const used = read('seen') || read('clicked');
    stageLabel.textContent = stages.open ? '笔记曝光和点击（选填）' :
      used ? '已填笔记数据 · 展开核对' : '再看笔记曝光和点击（选填）';
  }
  stages.addEventListener('toggle',updateStages);
  byId('copy').addEventListener('click',async () => {
    const value = byId('replyText').textContent;
    if (reply.hidden || !value) return;
    try {
      await navigator.clipboard.writeText(value);
      if (byId('replyText').textContent === value) text('copy','已复制');
    } catch {
      if (byId('replyText').textContent !== value) return;
      const selected = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(byId('replyText'));
      selected.removeAllRanges();
      selected.addRange(range);
      text('copyStatus','请手动复制选中的文字。');
    }
  });

  function init() {
    for (const name of modes) reset(name);
    started.clear();
    updateStages();
    switchTo('budget');
  }
  init();
  window.addEventListener('pageshow',event => { if (event.persisted) init(); });
})();
