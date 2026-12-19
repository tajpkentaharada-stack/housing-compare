(function (root) {
  // 単位は万円。年次は index 0 = 2027年(1年目) 〜 index 9 = 2036年(10年目)
  var H = 10;
  var YEAR0 = 2027;

  var DEFAULTS = {
    nKids: 2, b1: 2028, b2: 2030, b3: 2032,
    tokyo: 600, sendai: 500, taxStart: 450, taxEnd: 700, qual: 60,
    rentSai: 13.5, rentSen: 8.8, rentKan: 9,
    price: 5000, loanYears: 35, resalePct: 100, rate0: 1.2, rateStep: 0.2, rateCap: 2.5, fixed: 3.85,
    wife: 430, wifeLeave: 160, wifeKid: 0, wifePart: 100, partFrom: 2033,
    wifePath: 'return', lvMonths: 12, shortAge: 3, shortRatio: 75, bonusM: 0,
    studyFrom: 2028, studyYears: 5, qualFrom: 2033,
    save: 66, study: 18, ortho: 100, movePay: 50, senUtil: 3, tokyoGrow: 1, senGrow: 1
  };

  var CAR_LOAN = [110.9, 110.9, 110.9, 110.9, 110.9, 50.4, 0, 0, 0, 0];
  var CAR_TAX = [4.35, 4.35, 16.35, 4.35, 16.35, 4.35, 16.35, 4.35, 16.35, 4.35];

  function kyuyoCtrl(g) {
    if (g <= 162.5) return 65;
    if (g <= 180) return g * 0.4 - 10;
    if (g <= 360) return g * 0.3 + 8;
    if (g <= 660) return g * 0.2 + 44;
    if (g <= 850) return g * 0.1 + 110;
    return 195;
  }
  function basicDed(s) {
    return s <= 132 ? 95 : s <= 336 ? 88 : s <= 489 ? 68 : s <= 655 ? 63 : 58;
  }
  // 額面(万円) → 手取り(万円)。社保14.6%、所得税、住民税の概算
  function net(g) {
    var shaho = g * 0.146;
    var shotoku = g - kyuyoCtrl(g);
    var t = Math.max(0, shotoku - shaho - basicDed(shotoku));
    var br = [[195, .05, 0], [330, .10, 9.75], [695, .20, 42.75], [900, .23, 63.6], [1800, .33, 153.6], [4000, .40, 279.6]];
    var it = 0;
    for (var i = 0; i < br.length; i++) { if (t <= br[i][0]) { it = (t * br[i][1] - br[i][2]) * 1.021; break; } }
    var jt = Math.max(0, shotoku - shaho - 43) * 0.10 + 0.5;
    return g - shaho - it - jt;
  }

  function pmt(P, r, n) { r /= 12; n *= 12; return P * r / (1 - Math.pow(1 + r, -n)); }
  // 年ごとに金利を見直す想定の返済表。[年間返済額, 年間元本返済]
  function loan(P, rates, yrs) {
    var bal = P, out = [];
    for (var y = 0; y < rates.length; y++) {
      var m = pmt(bal, rates[y] / 100, yrs - y), b = bal;
      for (var k = 0; k < 12; k++) b -= m - b * rates[y] / 100 / 12;
      out.push([m * 12, bal - b, b]);
      bal = b;
    }
    return out;
  }

  function compute(user, opt) {
    var p = {}; var k;
    for (k in DEFAULTS) p[k] = DEFAULTS[k];
    for (k in (user || {})) p[k] = user[k];
    // 旧形式（kids: true/false）との互換
    if (user && user.kids !== undefined && user.nKids === undefined) p.nKids = user.kids ? 2 : 0;
    var N = Math.max(0, Math.min(3, Math.round(p.nKids)));

    function run(n) {
      var b1 = p.b1, b2 = Math.max(p.b2, b1), b3 = Math.max(p.b3, b2);
      var ys = [b1, b2, b3].slice(0, n);
      function nKids(i) { var c = 0; for (var j = 0; j < ys.length; j++) if (YEAR0 + i >= ys[j]) c++; return c; }
      // 児童手当: 3歳未満は月1.5万円、3歳以上は月1万円、第3子は月3万円
      function allowance(i) {
        var a = 0;
        for (var j = 0; j < ys.length; j++) if (YEAR0 + i >= ys[j]) a += (j === 2) ? 36 : (YEAR0 + i - ys[j] < 3) ? 18 : 12;
        return a;
      }
      // 妻の収入。戻り値 {inc: 手取り+給付, gross: 働いた分の額面, ben: 給付金, label: 状態}
      var wifeRows = [];
      function wifeCalc(i) {
        var y = YEAR0 + i, r;
        if (n === 0) { r = { inc: net(p.wife * Math.pow(1.01, i)), gross: p.wife * Math.pow(1.01, i), ben: 0, label: '働く' }; return r; }
        if (p.wifePath === 'part') {
          if (y < ys[0]) r = { inc: net(p.wife), gross: p.wife, ben: 0, label: '通常勤務' };
          else if (ys.indexOf(y) >= 0) r = { inc: p.wifeLeave, gross: 0, ben: p.wifeLeave, label: '産休・育休' };
          else if (y >= p.partFrom) r = { inc: p.wifePart, gross: p.wifePart, ben: 0, label: 'パート' };
          else r = { inc: p.wifeKid, gross: p.wifeKid, ben: 0, label: '子育て期' };
          return r;
        }
        // 復帰する場合: 出産は年の7月と仮定。産休(産前6週+産後8週)→育休→時短→フル、を月ごとに数える
        var mon = Math.min(47.07, p.wife / (12 + p.bonusM));
        var matLen = 98 / 30, cnt = { full: 0, short: 0, mat: 0, leave: 0 }, gross = 0, ben = 0;
        for (var mo = 0; mo < 12; mo++) {
          var t = i * 12 + mo + 0.5, inMat = false, inLeave = false, lvIdx = 0, inShort = false;
          for (var j = 0; j < ys.length; j++) {
            var bt = (ys[j] - YEAR0) * 12 + 6, ms = bt - 1.5, me = ms + matLen, le = me + p.lvMonths;
            if (t >= ms && t < me) inMat = true;
            else if (t >= me && t < le) { if (!inLeave) lvIdx = t - me; inLeave = true; }
            else if (t >= le && (t - bt) / 12 < p.shortAge) inShort = true;
          }
          if (inMat) { ben += mon * 2 / 3; cnt.mat++; }
          else if (inLeave) { ben += mon * (lvIdx < 6 ? 0.67 : 0.5); cnt.leave++; }
          else if (inShort) { gross += p.wife / 12 * p.shortRatio / 100; cnt.short++; }
          else { gross += p.wife / 12; cnt.full++; }
        }
        var parts = [];
        if (cnt.mat) parts.push('産休' + cnt.mat + 'か月');
        if (cnt.leave) parts.push('育休' + cnt.leave + 'か月');
        if (cnt.short) parts.push('時短' + cnt.short + 'か月');
        if (cnt.full) parts.push(cnt.full === 12 ? '通常勤務' : 'フル' + cnt.full + 'か月');
        return { inc: (gross > 0 ? net(gross) : 0) + ben, gross: gross, ben: ben, label: parts.join('・') };
      }
      function wifeNet(i) { return wifeRows[i].inc; }
      for (var wi = 0; wi < H; wi++) wifeRows.push(wifeCalc(wi));
      function common(i, sendai) {
        var n = nKids(i);
        var food = 84 + 24 * n;
        var util = 18 + 2 * n + (sendai ? p.senUtil : 0);
        var comm = 6;
        var pers = i < 3 ? 83 : 73;
        var life = 12 + (i === 8 ? 30 : 0);
        var child = 100 * n;
        var other = CAR_LOAN[i] + 12 + CAR_TAX[i] + (i === 0 ? p.ortho : 0) + p.save;
        return food + util + comm + pers + life + child + other;
      }
      function sim(kenta, housing, opt) {
        opt = opt || {};
        var res = []; res.inc = []; res.cost = []; res.house = [];
        for (var i = 0; i < H; i++) {
          var inc = net(kenta[i]) + wifeNet(i) + allowance(i);
          var cost = common(i, opt.sendai) + housing(i);
          if (opt.study) cost += opt.study[i];
          if (i === 0) cost += (opt.move || 0);
          res.push(inc - cost); res.inc.push(inc); res.cost.push(cost); res.house.push(housing(i) + (i === 0 ? (opt.move || 0) : 0));
        }
        return res;
      }
      var tokyo = [], tokyoQ = [], sen = [], tax = [], kan = [];
      var wts = [0, 0, .12, .2, .28, .4, .6, .8, .92, 1];
      for (var i = 0; i < H; i++) {
        var g = Math.pow(1 + p.tokyoGrow / 100, i);
        tokyo.push(p.tokyo * g);
        tokyoQ.push(p.tokyo * g + (YEAR0 + i < p.qualFrom - 3 ? 0 : YEAR0 + i < p.qualFrom ? p.qual / 2 : p.qual));
        sen.push(p.sendai * Math.pow(1 + p.senGrow / 100, i));
        var t = p.taxStart + (p.taxEnd - p.taxStart) * wts[i];
        tax.push(t); kan.push(t * 1.04);
      }
      var rent = function (m) { return function (i) { return m * 12 + (i % 2 === 1 ? m : 0); }; };
      var stuB = [], stuT = [];
      for (var j = 0; j < H; j++) { var yy = YEAR0 + j; stuB.push(yy >= p.studyFrom && yy < p.studyFrom + p.studyYears ? p.study : 0); stuT.push(yy >= p.studyFrom && yy < p.studyFrom + p.studyYears + 1 ? p.study : 0); }
      var rv = [], i2;
      for (i2 = 0; i2 < p.loanYears; i2++) rv.push(Math.min(p.rateCap, p.rate0 + p.rateStep * Math.max(0, i2 - 1)));
      var sv = loan(p.price, rv, p.loanYears);
      var sf = loan(p.price, new Array(p.loanYears).fill(p.fixed), p.loanYears);
      var buy = function (s) { return function (i) { return s[i][0] + 31.73 * (i < 5 ? 1 : 1.4) + 15 - 21; }; };
      var buyMove = p.price * 0.07 + 20;
      var list = [
        sim(tokyo, rent(p.rentSai)),
        sim(tokyoQ, rent(p.rentSai), { study: stuB }),
        sim(tokyo, buy(sv), { move: buyMove }),
        sim(tokyo, buy(sf), { move: buyMove }),
        sim(sen, rent(p.rentSen), { sendai: true, move: p.movePay }),
        sim(tax, rent(p.rentSen), { sendai: true, move: p.movePay, study: stuT }),
        sim(kan, rent(p.rentKan), { move: p.movePay, study: stuT })
      ];
      return list.map(function (a) {
        var c = [], s = 0;
        for (var i = 0; i < H; i++) { s += a[i]; c.push(s); }
        return { annual: a, cum: c, wife: wifeRows, inc: a.inc, cost: a.cost, house: a.house };
      });
    }

    var sv0 = (function () {
      var rv = []; for (var i = 0; i < p.loanYears; i++) rv.push(Math.min(p.rateCap, p.rate0 + p.rateStep * Math.max(0, i - 1)));
      return loan(p.price, rv, p.loanYears);
    })();
    var sf0 = loan(p.price, new Array(p.loanYears).fill(p.fixed), p.loanYears);
    var byN = [null, null, null, null];
    ((opt && opt.full) ? [0, 1, 2, 3] : [N]).forEach(function (m) { byN[m] = run(m); });
    return {
      params: p,
      byN: byN,
      withKids: byN[N],
      noKids: byN[0],
      loanInfo: {
        varBal10: sv0[9][2], fixBal10: sf0[9][2],
        varBals: sv0.slice(0, 10).map(function (x) { return x[2]; }),
        fixBals: sf0.slice(0, 10).map(function (x) { return x[2]; }),
        varPay1: sv0[0][0], fixPay1: sf0[0][0], varPay10: sv0[9][0]
      }
    };
  }

  var API = {
    compute: compute, net: net, DEFAULTS: DEFAULTS, YEAR0: YEAR0, H: H,
    NAMES: [
      '埼玉・賃貸のまま', '埼玉・賃貸＋資格投資', '東京中古購入（変動）', '東京中古購入（固定）',
      '仙台・事業会社', '仙台・税理士法人', '関西・税理士法人'
    ],
    COLORS: ['#1f6fb2', '#6fb1e6', '#e07b00', '#a34a00', '#2a9d6f', '#0f6b49', '#8a4fbf']
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Model = API;
})(typeof window !== 'undefined' ? window : this);
