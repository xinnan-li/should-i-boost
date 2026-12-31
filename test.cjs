/* Should I Boost? Community · © 2026 Xinnan Li · See LICENSE and NOTICE.md */
'use strict';
const assert = require('node:assert/strict');
const { money, compare, cost, readExample } = require('./src/math.js');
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
  const meaning = verb.endsWith('到') ? 'target' : 'extra';
  equal(readExample('现在每天 300 元，每天' + verb + ' 500 元，先跑 3 天。'),
    { current:'300', proposal:'500', duration:'3', meaning });
}
equal(readExample('日预算 ３００.５０ 元，调到 400，试投 2 天').current,'300.50');
for (const line of ['每天300，加500，试0天','每天300，加500，试366天','每天300到500','不要每天300，加500，试3天',
  '每天300，先别加500，试3天', '每天300，加500，试3天还是5天？', '每月300，加500，试3天',
  '每天300，充值500，试3天','每天300，加500，试3天，先不要改','每天300，加-500，试3天',
  '每天300，加500，试3天。每天400，加100，试3天。','每天300，加500，试3.5天',
  '预算还没定','每天3 00，加500，试3天','<b>每天300，加500，试3天</b>']) equal(readExample(line),null);
console.log('Should I Boost? · 社区版 · ' + checks + ' 项断言通过');
