/* Should I Boost? Community · © 2026 Xinnan Li · See LICENSE and NOTICE.md */
'use strict';
const assert = require('node:assert/strict');
const { money, compare, cost, readExample, batch, periods, crossover, funnel } = require('./src/math.js');
let checks = 0;
function equal(a, b) { assert.deepEqual(a, b); checks++; }
function rejects(fn) { assert.throws(fn, RangeError); checks++; }

equal(compare('300','500','3'), {
  days: 3, now: 30000, offer: 50000, base: 90000,
  target: { daily: 50000, total: 150000, change: 60000 },
  extra: { daily: 80000, total: 240000, change: 150000 },
  difference: 90000
});
equal(compare('500','300','3').target.change, -60000);
equal(compare('0','500','3').difference, 0);
equal(compare('0.10','0.20','3').extra.total, 90);
equal(compare('100','0','1').extra.change, 0);
equal(compare('0','0','1').extra.total, 0);
equal(compare('99999999.99','99999999.99','365').extra.total, 7299999999270);
equal(money('0.01'), 1);
equal(money(' 20.5 '), 2050);
for (const value of ['', '1,500', '3元', '-1', '2.321', '1e3', '100000000', 'NaN', 'Infinity']) rejects(() => money(value));
for (const days of ['0','-1','366','2.5','']) rejects(() => compare('200','100',days));
equal(cost('4000','20','10').perContact, 20000);
equal(cost('4000','20','10').perQualified, 40000);
equal(cost('4500','30','9').perContact, 15000);
equal(cost('4500','30','9').perQualified, 50000);
equal(cost('0','2','2').perContact, 0);
equal(cost('0.01','2','1').perContact, 1);
equal(cost('1','3','2').perContact, 33);
equal(cost('10','0','0').perContact, null);
equal(cost('10','1','0').perQualified, null);
equal(cost('10','1','').qualified, null);
equal(cost('10','1').perQualified, null);
for (const [n,q] of [['2','3'],['0','1'],['','1'],['-2','0'],['1.5',''],['3','2.5'],['0','-1']]) rejects(() => cost('10',n,q));
for (const verb of ['加到','调到','再加','加']) {
  const meaning = verb.endsWith('到') ? 'target' : verb === '再加' ? 'extra' : 'unclear';
  equal(readExample('现在每天 300 元，每天' + verb + ' 500 元，先跑 3 天。'),
    { current:'300', proposal:'500', duration:'3', meaning });
}
equal(readExample('日预算 ３００.５０ 元，调到 400，试投 2 天').current,'300.50');
for (const line of ['每天300，加500，试0天','每天300，加500，试366天','每天300到500','不要每天300，加500，试3天',
  '每天300，先别加500，试3天', '每天300，加500，试3天还是5天？', '每月300，加500，试3天',
  '每天300，充值500，试3天','每天300，加500，试3天，先不要改','每天300，加-500，试3天',
  '每天300，加500，试3天。每天400，加100，试3天。','每天300，加500，试3.5天',
  '预算还没定','每天3 00，加500，试3天','<b>每天300，加500，试3天</b>']) equal(readExample(line),null);

const short = { current:'', proposal:'500', duration:'3', meaning:'unclear' };
equal(readExample('这周末试三天，每天加 500，可以吗？'),short);
equal(readExample('每天加500，跑3天'),short);
equal(readExample('周末试3天，日预算加到５００元？'),{...short,meaning:'target'});
equal(readExample('现在每天300，试两天，每天再加150元').duration,'2');
equal(readExample('每天加到200元，试二十一天').duration,'21');
for (const s of ['先别调到500，试三天','这周末试三天，加500','每天加500试零天',
  '这周末试三天，每天加500，再跑3天','每天再加100，跑三三天','每天加500，试二十十天',
  '每天加到500，跑三天，共花2000','每天加到500，跑三天，另外一组加200','跑三天，每天加500万'])
  equal(readExample(s),null);

const old = {spend:'4000',contacts:'20',qualified:'10',pending:'0'};
const fresh = {spend:'4500',contacts:'30',qualified:'9',pending:'6'};
const {previous:a,current:b,changes} = periods(old,fresh);
equal(changes,{spend:12.5,contacts:50,qualified:-10,pending:null,cpl:-25,cpq:25});
equal(b.perContact,15000);
equal(b.perQualified,50000);
equal(batch({spend:'3600',contacts:'24'}),{value:360000,count:24,qualified:null,pending:null,perContact:15000,perQualified:null});
equal(batch({...fresh,pending:'  '}).pending,null);
equal(batch({...fresh,pending:'0'}).pending,0);
for (const pending of ['-1','6.0','22','31','一','1e1']) rejects(()=>batch({...fresh,pending}));
rejects(()=>periods({...old,qualified:'21'},fresh));
rejects(()=>periods(old,{...fresh,qualified:'25'}));
equal(crossover(a,b),null);
equal(crossover(a,b,false),null);
equal(crossover(a,b,true),{status:'reachable',tie:null,additional:3,total:12,unit:37500});
equal(batch({...fresh,qualified:'11',pending:'4'}).perQualified,40909);
const ask = (prior,latest)=>crossover(batch({...old,...prior}),batch({...fresh,...latest}),true);
for (const prev of [{pending:'1'},{pending:''},{qualified:'0'},{qualified:''},{spend:'0'}]) equal(ask(prev,{}),null);
for (const cur of [{pending:''},{pending:'0'},{qualified:''}]) equal(ask({},cur),null);
equal(ask({},{qualified:'0'}),{status:'unreachable',tie:null});
equal(ask({},{pending:'2'}),{status:'unreachable',tie:null});
equal(ask({},{qualified:'12'}),{status:'below'});
equal(ask({},{spend:'4000'}),{status:'reachable',tie:1,additional:2,total:11,unit:36364});
equal(ask({},{spend:'4000',pending:'1'}),{status:'unreachable',tie:1});
equal(ask({},{spend:'3600'}),{status:'reachable',tie:null,additional:1,total:10,unit:36000});
equal(periods({...old,qualified:''},fresh).changes.cpq,null);
equal(periods({...old,qualified:'0'},fresh).changes.cpq,null);
equal(periods({...old,spend:'0'},{...fresh,spend:'0'}).changes.spend,null);
equal(periods({...old,contacts:'0',qualified:'0'},fresh).changes.cpl,null);
equal(periods(old,{...fresh,spend:'0'}).changes.cpl,-100);
// Round only for display. A mathematically exact tie is not a lower cost.
const tiny = {spend:'0.01',contacts:10,qualified:3,pending:0};
equal(crossover(batch(tiny),batch({...tiny,pending:1}),true).additional,1);
const big = {spend:'99999999.99',contacts:99999999,qualified:99999997,pending:0};
equal(crossover(batch(big),batch({...big,qualified:99999996,pending:3}),true).additional,2);

const f = funnel('40','31','16');
equal(f.fromOpen,40);
equal(f.fromChat,16/31*100);
equal(f.rows.map(x=>x.lost),[null,9,15]);
equal(f.rows.map(x=>x.width),[100,77.5,40]);
equal(f.rows[1].rate,77.5);
const extended = funnel('40','31','16','1000','100');
equal(extended.total,1.6);
equal(extended.fromOpen,40);
equal(extended.rows.length,5);
equal(funnel('0','0','0').fromOpen,null);
equal(funnel('2','0','0').fromOpen,0);
equal(funnel('2','0','0').fromChat,null);
for (const row of [[40,31,32],[40,41,0],[40,31,16,20,19],[40,30,5,200,201],
  [40,30,5,'',50],[40,30,5,100,''],[-1,0,0],[3,1.2,0],[3,'',1]]) rejects(()=>funnel(...row));
console.log('Should I Boost? · 社区版 · ' + checks + ' 项断言通过');
