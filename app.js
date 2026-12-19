(function () {
  var M = window.Model;
  var D = M.DEFAULTS;
  D.cash0 = 0; // 画面だけで使う値（計算には影響しない）
  var $ = function (id) { return document.getElementById(id); };

  var CFG = [
    { g: '家族の前提', items: [
      { id: 'b1', label: '第1子の誕生年', min: 2027, max: 2032, step: 1, unit: '年', minKids: 1 },
      { id: 'b2', label: '第2子の誕生年', min: 2027, max: 2034, step: 1, unit: '年', minKids: 2 },
      { id: 'b3', label: '第3子の誕生年', min: 2027, max: 2036, step: 1, unit: '年', minKids: 3 },
      { id: 'wife', label: '妻の今の年収（額面・フルタイム）', min: 0, max: 600, step: 10, unit: '万円', tool: 'path' },
      { id: 'lvMonths', label: '育休の長さ（産休のあと）', min: 0, max: 36, step: 1, unit: 'か月', minKids: 1, path: 'return' },
      { id: 'shortAge', label: '時短勤務は子が何歳まで（0で時短なし）', min: 0, max: 12, step: 1, unit: '歳', minKids: 1, path: 'return' },
      { id: 'shortRatio', label: '時短中の給与（フルタイム比）', min: 50, max: 100, step: 5, unit: '%', minKids: 1, path: 'return' },
      { id: 'bonusM', label: '賞与（月給の何か月分・給付の計算用）', min: 0, max: 8, step: 0.5, unit: 'か月', minKids: 1, path: 'return' },
      { id: 'wifeLeave', label: '妻の産休・育休中の収入（1回の出産あたり）', min: 0, max: 500, step: 10, unit: '万円', minKids: 1, path: 'part', tool: 'leave' },
      { id: 'wifeKid', label: '妻の子育て期の収入', min: 0, max: 200, step: 10, unit: '万円', minKids: 1, path: 'part' },
      { id: 'partFrom', label: '妻の仕事復帰の年', min: 2028, max: 2036, step: 1, unit: '年', minKids: 1, path: 'part' },
      { id: 'wifePart', label: '妻の復帰後の年収', min: 0, max: 400, step: 10, unit: '万円', minKids: 1, path: 'part' }
    ] },
    { g: '健太さんの年収（額面）', items: [
      { id: 'tokyo', label: '東京の事業会社', min: 400, max: 900, step: 10, unit: '万円' },
      { id: 'tokyoGrow', label: '東京の年収の伸び', min: 0, max: 4, step: 0.5, unit: '%/年' },
      { id: 'sendai', label: '仙台の事業会社', min: 350, max: 800, step: 10, unit: '万円' },
      { id: 'senGrow', label: '仙台の年収の伸び', min: 0, max: 5, step: 0.5, unit: '%/年' },
      { id: 'taxStart', label: '税理士法人路線の初年', min: 300, max: 600, step: 10, unit: '万円', pre: [{ t: '科目合格者の平均を入れる（514→764万円）', set: { taxStart: 514, taxEnd: 764 } }] },
      { id: 'taxEnd', label: '税理士法人路線の10年目', min: 450, max: 1000, step: 10, unit: '万円' }
    ] },
    { g: '資格の計画', items: [
      { id: 'study', label: '資格の学習費（年）', min: 0, max: 60, step: 1, unit: '万円', pre: [{ t: '予備校の目安（総額90万円÷5年＝年18万円）', set: { study: 18, studyYears: 5 } }, { t: '通信講座の目安（総額35万円÷5年＝年7万円）', set: { study: 7, studyYears: 5 } }] },
      { id: 'studyFrom', label: '学習を始める年（税理士）', min: 2027, max: 2033, step: 1, unit: '年' },
      { id: 'studyYears', label: '学習する期間', min: 1, max: 8, step: 1, unit: '年' },
      { id: 'qual', label: '資格による年収の上乗せ（最大）', min: 0, max: 200, step: 10, unit: '万円', tool: 'qualinfo' },
      { id: 'qualFrom', label: '上乗せが満額になる年（その3年前から半額）', min: 2029, max: 2036, step: 1, unit: '年' }
    ] },
    { g: '住まい', presets: true, items: [
      { id: 'rentSai', label: '埼玉の家賃（月）', min: 8, max: 25, step: 0.5, unit: '万円' },
      { id: 'rentSen', label: '仙台の家賃（月・駐車場込み）', min: 5, max: 15, step: 0.1, unit: '万円' },
      { id: 'rentKan', label: '関西の家賃（月・駐車場込み）', min: 6, max: 20, step: 0.1, unit: '万円' },
      { id: 'price', label: '東京の購入価格', min: 3000, max: 9000, step: 100, unit: '万円', pre: [{ t: 'さいたま市の平均（約3,700万円）', set: { price: 3700 } }, { t: '23区の平均（約8,800万円）', set: { price: 8800 } }] },
      { id: 'loanYears', label: 'ローン年数（購入）', min: 20, max: 50, step: 1, unit: '年' },
      { id: 'resalePct', label: '売却価格（購入価格に対する%）', min: 40, max: 130, step: 5, unit: '%' },
      { id: 'rate0', label: '変動金利（当初）', min: 0.5, max: 3, step: 0.05, unit: '%', pre: [{ t: '2026年12月の相場を入れる（変動1.2%・固定3.85%）', set: { rate0: 1.2, fixed: 3.85 } }] },
      { id: 'rateStep', label: '変動金利の年間上昇', min: 0, max: 0.5, step: 0.05, unit: '%' },
      { id: 'rateCap', label: '変動金利の上限', min: 1, max: 4, step: 0.1, unit: '%' },
      { id: 'fixed', label: '35年固定の金利', min: 2, max: 5, step: 0.05, unit: '%' }
    ] },
    { g: 'その他の費用', items: [
      { id: 'save', label: '積立投資（年）', min: 0, max: 200, step: 6, unit: '万円' },
      { id: 'movePay', label: '引っ越し費用（仙台・関西）', min: 0, max: 150, step: 10, unit: '万円' },
      { id: 'senUtil', label: '仙台の暖房など光熱費の上乗せ（年）', min: 0, max: 15, step: 1, unit: '万円' },
      { id: 'ortho', label: '矯正費用（2027年）', min: 0, max: 200, step: 10, unit: '万円' },
      { id: 'cash0', label: 'いまの手元の現金（貯蓄）', min: 0, max: 3000, step: 50, unit: '万円' }
    ] }
  ];
  var PATH_HTML = '<div class="tool" data-minkids="1"><div class="tool-t">妻の働き方（子どもが生まれたあと）</div>' +
    '<div class="seg stack" role="radiogroup" aria-label="妻の働き方"><input type="radio" name="wp" id="wp-return" checked><label for="wp-return">復帰する（産休→育休→時短→フル）</label>' +
    '<input type="radio" name="wp" id="wp-part"><label for="wp-part">退職してパート（従来の想定）</label></div></div>';
  var QUAL_HTML = '<div class="tool"><div class="tool-t">目安（税理士の場合）</div><p class="tool-o">学習費：予備校で5科目80〜100万円、通信講座で20〜50万円。合格まで2〜5年、さらに登録に実務2年。<br>年収：科目合格者の平均は1科目514万・2科目543万・3科目565万、税理士登録後は764万円（MS-Japan調査）。東京の事業会社の初期値600万円と比べると、登録後で約164万円の差です。事業会社に残る場合は一部しか上乗せされない想定で、初期値は60万円です。</p></div>';
  var LEAVE_HTML = '<div class="tool" data-minkids="1" data-path="part"><div class="tool-t">給付金の目安から入れる</div>' +
    '<div class="tool-row"><label for="lv-m">育休の長さ</label><select id="lv-m"><option value="6">6か月</option><option value="12" selected>1年</option><option value="18">1年半</option></select></div>' +
    '<div class="tool-row"><label for="lv-b">賞与（月給の何か月分）</label><input type="number" id="lv-b" min="0" max="8" step="0.5" value="0"></div>' +
    '<p class="tool-o" id="lv-out"></p><button class="btn" type="button" id="lv-go">この金額を入れる</button></div>';
  var ALL = [];
  CFG.forEach(function (g) { g.items.forEach(function (c) { ALL.push(c); }); });

  var fmtN = function (v) { return Math.round(v).toLocaleString('ja-JP'); };
  var sgn = function (v) { var r = Math.round(v); return (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r).toLocaleString('ja-JP'); };
  function decimals(step) { var s = String(step); return s.indexOf('.') < 0 ? 0 : s.split('.')[1].length; }
  function clamp(v, c) { return Math.min(c.max, Math.max(c.min, v)); }

  // ---- 操作パネルの生成 ----
  var html = '';
  CFG.forEach(function (g, gi) {
    html += '<details class="grp" ' + (gi < 4 ? 'open' : '') + '><summary>' + g.g + '</summary><div class="grp-body">';
    if (g.presets) html += '<div class="presets"><button class="btn" type="button" data-preset="2">2LDKの相場を入れる</button><button class="btn" type="button" data-preset="3">3LDKの相場を入れる</button></div>';
    g.items.forEach(function (c) {
      if (c.pre) html += '<div class="presets">' + c.pre.map(function (b) { return '<button class="btn" type="button" data-set=\'' + JSON.stringify(b.set) + '\'>' + b.t + '</button>'; }).join('') + '</div>';
      html += '<div class="ctl" data-id="' + c.id + '" data-minkids="' + (c.minKids || 0) + '" data-path="' + (c.path || '') + '">' +
        '<label for="' + c.id + '">' + c.label + '</label><div class="row">' +
        '<input type="range" id="' + c.id + '" min="' + c.min + '" max="' + c.max + '" step="' + c.step + '" value="' + D[c.id] + '">' +
        '<div class="num"><input type="number" id="n-' + c.id + '" min="' + c.min + '" max="' + c.max + '" step="' + c.step + '" value="' + D[c.id] + '" aria-label="' + c.label + 'の数値"><span>' + c.unit + '</span></div>' +
        '</div></div>';
      if (c.tool === 'leave') html += LEAVE_HTML;
      if (c.tool === 'path') html += PATH_HTML;
      if (c.tool === 'qualinfo') html += QUAL_HTML;
    });
    html += '</div></details>';
  });
  $('ctl-root').innerHTML = html;

  function setVal(id, v) {
    var c = ALL.filter(function (x) { return x.id === id; })[0];
    v = clamp(v, c);
    $(id).value = v;
    $('n-' + id).value = parseFloat(v.toFixed(decimals(c.step) + 1));
  }

  // ---- 状態 ----
  function kidsN() { for (var k = 0; k < 4; k++) if ($('kids-' + k).checked) return k; return 2; }
  // 出産手当金: 月給の2/3×98日。育児休業給付金: 月給の67%（6か月まで）、以降50%。賞与は基準に入らない
  var MON_CAP = 47.07;
  function leaveCalc(wife) {
    var b = Math.max(0, parseFloat($('lv-b').value) || 0), m = parseFloat($('lv-m').value);
    var mon = Math.min(MON_CAP, wife / (12 + b));
    var birth = mon * 2 / 3 * (98 / 30);
    var ikuku = mon * (Math.min(m, 6) * 0.67 + Math.max(m - 6, 0) * 0.5);
    return { b: b, mon: mon, birth: birth, ikuku: ikuku, total: birth + ikuku };
  }
  function readParams() {
    var p = {};
    ALL.forEach(function (c) { p[c.id] = parseFloat($(c.id).value); });
    p.nKids = kidsN();
    p.wifePath = $('wp-part').checked ? 'part' : 'return';
    return p;
  }
  var HZ = { 'h-3': 2, 'h-5': 4, 'h-10': 9 };
  function horizon() { for (var k in HZ) if ($(k).checked) return HZ[k]; return 9; }

  // URLに状態を残す（リンクで同じ設定を共有できる）
  function writeUrl() {
    var q = new URLSearchParams();
    ALL.forEach(function (c) { if (Math.abs(parseFloat($(c.id).value) - D[c.id]) > 1e-9) q.set(c.id, $(c.id).value); });
    if (kidsN() !== 2) q.set('n', String(kidsN()));
    if ($('wp-part').checked) q.set('wp', 'part');
    if (!$('h-10').checked) q.set('h', $('h-3').checked ? '3' : '5');
    var s = q.toString();
    try { history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + location.hash); } catch (e) {}
  }
  (function readUrl() {
    var q = new URLSearchParams(location.search);
    ALL.forEach(function (c) { if (q.has(c.id) && isFinite(parseFloat(q.get(c.id)))) setVal(c.id, parseFloat(q.get(c.id))); });
    if (/^[0-3]$/.test(q.get('n') || '')) $('kids-' + q.get('n')).checked = true;
    if (q.get('wp') === 'part') $('wp-part').checked = true;
    if (q.get('h') === '3') $('h-3').checked = true;
    if (q.get('h') === '5') $('h-5').checked = true;
  })();

  var baseCache = {};
  function baseFor(n, wp) { var k = n + wp; return baseCache[k] || (baseCache[k] = M.compute({ nKids: n, wifePath: wp }).byN[n]); }
  var chart = null;

  function render() {
    var p = readParams();
    var n = p.nKids;
    var res = M.compute(p, { full: true });
    var cur = res.byN[n];
    var cmpN = n > 0 ? 0 : 2;
    var cmpLabel = n > 0 ? '子なしなら ' : '子2人なら ';
    var other = res.byN[cmpN];
    var bs = baseFor(n, p.wifePath);
    var hi = horizon(), hyr = hi + 1;
    var kidsTxt = n === 0 ? '子どもなし' : '子ども' + n + '人';

    ALL.forEach(function (c) {
      var v = parseFloat($(c.id).value);
      var box = $(c.id).closest('.ctl');
      box.classList.toggle('chg', Math.abs(v - D[c.id]) > 1e-9);
      box.style.display = ((c.minKids && n < c.minKids) || (c.path && c.path !== p.wifePath)) ? 'none' : '';
    });
    document.querySelectorAll('.tool[data-minkids]').forEach(function (t) { var pa = t.getAttribute('data-path'); t.style.display = (n < +t.getAttribute('data-minkids') || (pa && pa !== p.wifePath)) ? 'none' : ''; });
    var lc = leaveCalc(p.wife);
    $('lv-out').innerHTML = '妻の年収' + fmtN(p.wife) + '万円（賞与' + lc.b + 'か月分）から、月給（賞与を除く）は約' + lc.mon.toFixed(1) + '万円。<br>出産手当金 約' + fmtN(lc.birth) + '万円 ＋ 育休給付 約' + fmtN(lc.ikuku) + '万円 ＝ <b>約' + fmtN(lc.total) + '万円</b>';

    // ---- 基準: いまの暮らしを続けた場合 ----
    var sumTo = function (a) { var t = 0; for (var k = 0; k <= hi; k++) t += a[k]; return t; };
    var b0 = cur[0];
    var incS = sumTo(b0.inc), costS = sumTo(b0.cost), houseS = sumTo(b0.house), netS = b0.cum[hi];
    var wtxt = n === 0 ? '' : '・妻は' + (p.wifePath === 'part' ? '退職してパート' : '産休・育休のあと復帰');
    $('base-desc').textContent = '埼玉の賃貸（月' + p.rentSai + '万円）に住み、東京の事業会社（年収' + fmtN(p.tokyo) + '万円）で働き続ける（' + kidsTxt + wtxt + '）';
    $('hero-label').textContent = hyr + '年間（2027〜' + (M.YEAR0 + hi) + '年）で、手元の現金は';
    var hn = $('hero-num'); hn.innerHTML = '';
    hn.appendChild(document.createTextNode(sgn(netS)));
    var u = document.createElement('small'); u.textContent = '万円'; hn.appendChild(u);
    $('hero-sub').textContent = netS >= 0 ? 'いまより増える' : 'いまより減る';
    var eqi = function (lab, v, cls) { return '<div class="eq-i ' + (cls || '') + '"><span>' + lab + '</span><b>' + v + '</b></div>'; };
    $('eq').innerHTML = eqi('収入（手取り・児童手当・給付）', fmtN(incS)) + '<i>−</i>' + eqi('住居費（家賃・引っ越し）', fmtN(houseS)) + '<i>−</i>' +
      eqi('生活費・養育費・車・積立投資など', fmtN(costS - houseS)) + '<i>＝</i>' + eqi('差し引き', sgn(netS), 'sum');
    $('hero-base').textContent = 'これが「基準」です。0は2027年のはじめの手元の現金と同じ水準で、マイナスは収入より支出が多く、手元の現金が減ることを表します。下のカードの金額は、この基準との差です。';
    var save = p.save * hyr;
    $('hero-save').innerHTML = '';
    $('hero-save').appendChild(document.createTextNode(sgn(netS + save) + '万円'));
    var s3 = document.createElement('small'); s3.textContent = '支出に入っている積立投資' + fmtN(save) + '万円を貯蓄に回した分を足した値'; $('hero-save').appendChild(s3);
    $('hero-cash').innerHTML = '';
    if (p.cash0 > 0) {
      $('hero-cash').appendChild(document.createTextNode(fmtN(p.cash0 + netS) + '万円'));
      var s4 = document.createElement('small'); s4.textContent = '今の現金' + fmtN(p.cash0) + '万円＋増減（積立投資は含まず）'; $('hero-cash').appendChild(s4);
    } else {
      $('hero-cash').appendChild(document.createTextNode('未入力'));
      var s5 = document.createElement('small'); s5.textContent = '左の「いまの手元の現金」を入れると表示します'; $('hero-cash').appendChild(s5);
    }

    // ---- 別の道のカード ----
    $('paths-yr').textContent = hyr + '年後';
    var yen = function (v) { return fmtN(Math.abs(v)); };
    var rentGap = function (r) { var d = p.rentSai - r; return d >= 0 ? '家賃が月' + d.toFixed(1).replace(/\.0$/, '') + '万円安い' : '家賃が月' + (-d).toFixed(1).replace(/\.0$/, '') + '万円高い'; };
    var SELL = 0.04; // 売却費用（仲介手数料など）は売却額の4%と仮定
    var sellPrice = p.price * p.resalePct / 100;
    var eqVar = sellPrice * (1 - SELL) - res.loanInfo.varBals[hi], eqFix = sellPrice * (1 - SELL) - res.loanInfo.fixBals[hi];
    var sellTxt = '売却額 約' + fmtN(sellPrice) + '万円（購入価格の' + p.resalePct + '%）';
    var buyCost = p.price * 0.07 + 20;
    var INFO = {
      1: { tags: ['埼玉', '賃貸 月' + p.rentSai + '万円', '東京の事業会社＋資格投資'],
           gain: ['年収の上乗せ（' + (p.qualFrom - 3) + '〜' + (p.qualFrom - 1) + '年は半分、' + p.qualFrom + '年以降は最大' + p.qual + '万円）'],
           lose: ['資格の学習費 年' + p.study + '万円（' + p.studyFrom + '〜' + (p.studyFrom + p.studyYears - 1) + '年）と、勉強する時間'] },
      2: { tags: ['東京', '購入 ' + fmtN(p.price) + '万円（変動金利）', '東京の事業会社'], asset: eqVar,
           gain: ['家賃の支払いがなくなる', hyr + '年後に売ると、ローンと売却費用を引いて約' + fmtN(eqVar) + '万円残る（' + sellTxt + '）'],
           lose: ['頭金なしで諸費用約' + fmtN(buyCost) + '万円', '変動金利の上昇リスク（' + p.rate0 + '%から最大' + p.rateCap + '%）'] },
      3: { tags: ['東京', '購入 ' + fmtN(p.price) + '万円（35年固定 ' + p.fixed + '%）', '東京の事業会社'], asset: eqFix,
           gain: ['金利が固定で、返済額が読める', hyr + '年後に売ると、ローンと売却費用を引いて約' + fmtN(eqFix) + '万円残る（' + sellTxt + '）'],
           lose: ['頭金なしで諸費用約' + fmtN(buyCost) + '万円', '金利が高めで、月々の返済が大きい'] },
      4: { tags: ['仙台（名取周辺）', '賃貸 月' + p.rentSen + '万円', '仙台の事業会社 年収' + fmtN(p.sendai) + '万円'],
           gain: [rentGap(p.rentSen)],
           lose: ['年収が東京より' + fmtN(p.tokyo - p.sendai) + '万円低い', '引っ越し' + fmtN(p.movePay) + '万円、暖房など光熱費が年+' + p.senUtil + '万円'] },
      5: { tags: ['仙台（名取周辺）', '賃貸 月' + p.rentSen + '万円', '税理士法人 ' + fmtN(p.taxStart) + '→' + fmtN(p.taxEnd) + '万円'],
           gain: [rentGap(p.rentSen), '登録まで進むと年収が上がる想定（10年目に' + fmtN(p.taxEnd) + '万円）'],
           lose: ['初年の年収が低い（' + fmtN(p.taxStart) + '万円）', '学習費 年' + p.study + '万円、引っ越し' + fmtN(p.movePay) + '万円'] },
      6: { tags: ['関西（奈良・京都）', '賃貸 月' + p.rentKan + '万円', '税理士法人（仙台より年収4%増）'],
           gain: [rentGap(p.rentKan), '登録まで進むと年収が上がる想定（10年目に約' + fmtN(p.taxEnd * 1.04) + '万円）'],
           lose: ['初年の年収が低い（約' + fmtN(p.taxStart * 1.04) + '万円）', '学習費 年' + p.study + '万円、引っ越し' + fmtN(p.movePay) + '万円'] }
    };
    var maxD = 1;
    for (var q = 1; q < M.NAMES.length; q++) maxD = Math.max(maxD, Math.abs(cur[q].cum[hi] - cur[0].cum[hi]));
    var pc = $('pathcards'); pc.innerHTML = '';
    var memos = {};
    try { memos = JSON.parse(localStorage.getItem('hc-memos') || '{}'); } catch (e) {}
    for (var ci = 1; ci < M.NAMES.length; ci++) (function (i) {
      var inf = INFO[i], v = cur[i].cum[hi], d = v - cur[0].cum[hi];
      var w = Math.abs(d) / maxD * 48;
      var cls = Math.abs(d) < 1 ? '' : d > 0 ? 'pos' : 'neg';
      var el = document.createElement('article'); el.className = 'pcard';
      var h = '<h3><span class="chip" style="background:' + M.COLORS[i] + '"></span>' + M.NAMES[i] + '</h3>' +
        '<ul class="tags">' + inf.tags.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>' +
        '<p class="dl">いまのままより</p><p class="dv ' + cls + '">' + sgn(d) + '<small>万円</small></p>' +
        '<p class="dw ' + cls + '">' + (Math.abs(d) < 1 ? 'ほぼ同じ' : d > 0 ? '多く残る' : '少なくなる') + '</p>' +
        '<div class="dbar"><span class="mid"></span><span class="b" style="background:' + M.COLORS[i] + ';width:' + w + '%;left:' + (d >= 0 ? 50 : 50 - w) + '%"></span></div>' +
        '<p class="abs">' + hyr + '年後の現金の増減 ' + sgn(v) + '万円</p>';
      if (inf.asset) {
        var d2 = d + inf.asset;
        h += '<p class="abs">売って現金にすると、いまのままとの差は <b class="' + (d2 >= 0 ? 'pos' : 'neg') + '">' + sgn(d2) + '万円</b></p>';
      }
      h += '<div class="gl"><div><h4>得るもの</h4><ul>' + inf.gain.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul></div>' +
        '<div><h4>手放すもの・負担</h4><ul>' + inf.lose.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul></div></div>' +
        '<label class="memo-l" for="memo-' + i + '">メモ（お金以外：暮らし・仕事・子育て・気持ち）</label><textarea class="memo" id="memo-' + i + '" rows="3" placeholder="例：実家との距離、通勤、子どもの学校…"></textarea>';
      el.innerHTML = h;
      var ta = el.querySelector('textarea'); ta.value = memos[i] || '';
      ta.addEventListener('input', function () {
        var m = {}; try { m = JSON.parse(localStorage.getItem('hc-memos') || '{}'); } catch (e) {}
        m[i] = ta.value; try { localStorage.setItem('hc-memos', JSON.stringify(m)); } catch (e) {}
      });
      pc.appendChild(el);
    })(ci);

    // 推移グラフ
    var labels = []; for (var y = 0; y < M.H; y++) labels.push([String(M.YEAR0 + y), (y + 1) + '年目']);
    var ds = M.NAMES.map(function (nm, i) {
      return { label: nm, data: cur[i].cum.map(Math.round), borderColor: M.COLORS[i], backgroundColor: M.COLORS[i], borderWidth: 2.5, pointRadius: 3, pointHoverRadius: 5, tension: 0.15 };
    });
    if (!chart && window.Chart) {
      chart = new Chart($('cv'), {
        type: 'line', data: { labels: labels, datasets: ds },
        options: {
          responsive: true, maintainAspectRatio: false, animation: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: { position: 'bottom', labels: { color: '#1a1a1a', boxWidth: 12, padding: 16, font: { size: 13 } } },
            tooltip: { callbacks: { label: function (c) { return c.dataset.label + ': ' + sgn(c.parsed.y) + '万円'; } } }
          },
          scales: {
            x: { ticks: { color: '#666b72' }, grid: { display: false } },
            y: { ticks: { color: '#666b72', callback: function (v) { return v.toLocaleString('ja-JP'); } },
                 title: { display: true, text: '2027年のはじめを0とした累計（万円）', color: '#666b72' },
                 grid: { color: function (c) { return c.tick && c.tick.value === 0 ? '#666b72' : '#e3e3df'; } } }
          }
        }
      });
    } else if (chart) {
      chart.data.datasets.forEach(function (d, i) { d.data = ds[i].data; });
      chart.update();
    }

    // 年次の表
    var head = '<thead><tr><th>選び方</th>';
    for (var k = 0; k < M.H; k++) head += '<th>' + (M.YEAR0 + k) + '</th>';
    head += '<th>10年計</th></tr></thead>';
    var body = '<tbody>';
    cur.forEach(function (s, i) {
      body += '<tr><td><span class="chip" style="background:' + M.COLORS[i] + ';margin-right:8px"></span>' + M.NAMES[i] + '</td>';
      s.annual.forEach(function (a) {
        var al = Math.min(0.5, Math.abs(a) / 450 * 0.5);
        var col = a >= 0 ? 'rgba(20,128,90,' + al + ')' : 'rgba(194,59,50,' + al + ')';
        body += '<td style="background:' + col + '">' + sgn(a) + '</td>';
      });
      body += '<td><strong>' + sgn(s.cum[M.H - 1]) + '</strong></td></tr>';
    });
    $('tbl').innerHTML = head + body + '</tbody>';
    // 妻の収入の年表
    var wr = cur[0].wife;
    var wh = '<thead><tr><th>項目</th>';
    for (var wk = 0; wk < M.H; wk++) wh += '<th>' + (M.YEAR0 + wk) + '</th>';
    wh += '<th>10年計</th></tr></thead><tbody>';
    var wsum = function (f) { var s = 0; wr.forEach(function (x) { s += f(x); }); return s; };
    wh += '<tr><td>その年の状態</td>' + wr.map(function (x) { return '<td class="st">' + x.label.split('・').join('<br>') + '</td>'; }).join('') + '<td></td></tr>';
    wh += '<tr><td>働いた分（額面）</td>' + wr.map(function (x) { return '<td>' + fmtN(x.gross) + '</td>'; }).join('') + '<td>' + fmtN(wsum(function (x) { return x.gross; })) + '</td></tr>';
    wh += '<tr><td>給付金（非課税）</td>' + wr.map(function (x) { return '<td>' + (x.ben ? fmtN(x.ben) : '–') + '</td>'; }).join('') + '<td>' + fmtN(wsum(function (x) { return x.ben; })) + '</td></tr>';
    wh += '<tr class="tot"><td>世帯に入る額（手取り＋給付）</td>' + wr.map(function (x) { return '<td><strong>' + fmtN(x.inc) + '</strong></td>'; }).join('') + '<td><strong>' + fmtN(wsum(function (x) { return x.inc; })) + '</strong></td></tr></tbody>';
    $('wtbl').innerHTML = wh;
    writeUrl();
    scheduleLevers();
  }

  // ---- 結果が変わる条件 ----
  var ITEMS = [
    { t: '妻の子育て期の収入', how: '年に+100万円', mod: { wifeKid: 100 }, kids: true },
    { t: '妻の復帰後の年収', how: '年に+100万円', mod: { wifePart: 100 }, kids: true },
    { t: '妻の仕事復帰の年', how: '2年早く', mod: { partFrom: -2 }, kids: true },
    { t: '育休の長さ', how: '+6か月', mod: { lvMonths: 6 }, kids: true },
    { t: '時短勤務の期間', how: '子が+3歳まで', mod: { shortAge: 3 }, kids: true },
    { t: '時短中の給与', how: '+10%', mod: { shortRatio: 10 }, kids: true },
    { t: '妻の今の年収', how: '+100万円', mod: { wife: 100 } },
    { t: '子どもの誕生年', how: '2年遅く', mod: { b1: 2, b2: 2, b3: 2 }, kids: true },
    { t: '東京の事業会社の年収', how: '+100万円', mod: { tokyo: 100 } },
    { t: '東京の年収の伸び', how: '年に+1%', mod: { tokyoGrow: 1 } },
    { t: '仙台の事業会社の年収', how: '+100万円', mod: { sendai: 100 } },
    { t: '税理士法人路線の年収', how: '全期間+100万円', mod: { taxStart: 100, taxEnd: 100 } },
    { t: '税理士法人路線の10年目の年収', how: '+100万円', mod: { taxEnd: 100 } },
    { t: '資格投資の上乗せ', how: '+50万円', mod: { qual: 50 } },
    { t: '埼玉の家賃', how: '月+1万円', mod: { rentSai: 1 } },
    { t: '仙台の家賃', how: '月+1万円', mod: { rentSen: 1 } },
    { t: '関西の家賃', how: '月+1万円', mod: { rentKan: 1 } },
    { t: '東京の購入価格', how: '+500万円', mod: { price: 500 } },
    { t: '変動金利の当初', how: '+0.5%', mod: { rate0: 0.5 } },
    { t: '変動金利の年間上昇', how: '年に+0.1%', mod: { rateStep: 0.1 } },
    { t: '35年固定の金利', how: '+0.5%', mod: { fixed: 0.5 } },
    { t: '積立投資', how: '年に+20万円', mod: { save: 20 } },
    { t: '資格の学習費', how: '年に+10万円', mod: { study: 10 } },
    { t: '引っ越し費用', how: '+50万円', mod: { movePay: 50 } },
    { t: '仙台の暖房など光熱費', how: '年に+5万円', mod: { senUtil: 5 } }
  ];
  var LET = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

  function renderLevers() {
    var p = readParams(), hi = horizon(), hyr = hi + 1;
    var n = p.nKids;
    var sel = function (r) { return r.byN[n]; };
    var kidsTxt = n === 0 ? '子どもなし' : '子ども' + n + '人';
    var withMod = function (mod, abs) {
      var q = {}, k; for (k in p) q[k] = p[k];
      for (k in mod) q[k] = abs ? mod[k] : p[k] + mod[k];
      return q;
    };
    var res0 = M.compute(p, { full: true }), cur = sel(res0);
    $('lev-hint').textContent = '今の設定（' + kidsTxt + '、' + hyr + '年後の累計）から数字を動かしたときの話です。左の前提を変えると、ここも変わります。';

    function solve(mk, lo, hi2, a, b) {
      function f(x) { var r = sel(M.compute(mk(x))); return r[a].cum[hi] - r[b].cum[hi]; }
      var f0 = f(lo), f1 = f(hi2);
      if (f0 >= 0 && f1 >= 0) return { s: 'above' };
      if (f0 <= 0 && f1 <= 0) return { s: 'never' };
      var l = lo, h2 = hi2;
      for (var i = 0; i < 22; i++) {
        var mid = (l + h2) / 2, fm = f(mid);
        if ((fm > 0) === (f0 > 0)) l = mid; else h2 = mid;
      }
      return { s: 'x', x: (l + h2) / 2 };
    }
    var items = [];
    var s1 = solve(function (x) { return withMod({ sendai: x }, true); }, p.sendai, 1500, 4, 0);
    items.push(s1.s === 'x' ? '仙台の事業会社の年収が約' + fmtN(s1.x) + '万円（今は' + fmtN(p.sendai) + '万円）になると、埼玉の賃貸と並びます。' :
      s1.s === 'above' ? '仙台の事業会社は、今の設定ですでに埼玉の賃貸と同じか上回っています。' :
      '仙台の事業会社は、年収を1,500万円にしても埼玉の賃貸と並びません。');
    [[5, '仙台の税理士法人路線'], [6, '関西の税理士法人路線']].forEach(function (t) {
      var s = solve(function (x) { return withMod({ taxStart: p.taxStart + x, taxEnd: p.taxEnd + x }, true); }, 0, 800, t[0], 0);
      items.push(s.s === 'x' ? t[1] + 'は、年収が全期間でおよそ+' + fmtN(s.x) + '万円上がると、埼玉の賃貸と並びます。' :
        s.s === 'above' ? t[1] + 'は、今の設定ですでに埼玉の賃貸と同じか上回っています。' :
        t[1] + 'は、年収を800万円上げても埼玉の賃貸と並びません。');
    });
    var s4 = solve(function (x) { return withMod({ price: x }, true); }, 500, p.price, 2, 0);
    var eq = p.price * p.resalePct / 100 * 0.96 - res0.loanInfo.varBals[hi];
    var diffEq = cur[2].cum[hi] + eq - cur[0].cum[hi];
    items.push('東京で買う（変動）は、' + (s4.s === 'x' ? '価格が約' + fmtN(s4.x) + '万円まで下がると現金の面でも賃貸と並びます。' :
      s4.s === 'above' ? '今の設定で現金の面でも賃貸と同じか上回っています。' : '価格を500万円まで下げても、現金の面では賃貸と並びません。') +
      '売って残るお金（約' + fmtN(eq) + '万円。売却額は購入価格の' + p.resalePct + '%、売却費用4%）を数えると、埼玉の賃貸との差は' + sgn(diffEq) + '万円です。');
    var s5 = solve(function (x) { return withMod({ rentSai: x }, true); }, p.rentSai, 50, 0, 4);
    items.push(s5.s === 'x' ? '埼玉の家賃が月' + s5.x.toFixed(1) + '万円（今は月' + p.rentSai + '万円）を超えると、仙台の事業会社の方が現金は残ります。' :
      s5.s === 'above' ? '埼玉の賃貸は、家賃が月50万円でも仙台の事業会社を上回ります。' :
      '埼玉の賃貸は、今の設定ですでに仙台の事業会社に負けています。');
    var s6 = solve(function (x) { return withMod({ qual: x }, true); }, 0, 300, 1, 0);
    items.push(s6.s === 'x' ? '資格投資が実を結んで年収の上乗せが約' + fmtN(s6.x) + '万円（今は' + fmtN(p.qual) + '万円）になると、埼玉の資格投資は賃貸のままを上回ります。' :
      s6.s === 'above' ? '資格投資は、今の設定ですでに賃貸のままと同じか上回っています。' :
      '資格投資は、上乗せが300万円でも賃貸のままを上回りません。');
    $('be').innerHTML = items.map(function (x) { return '<li>' + x + '</li>'; }).join('');

    var rows = [];
    if (n > 0) rows.push({ t: '子どもの有無', how: 'なし→' + n + '人', vals: M.NAMES.map(function (_, i) { return res0.byN[n][i].cum[hi] - res0.byN[0][i].cum[hi]; }) });
    if (n >= 2) rows.push({ t: '第3子を持つか', how: n === 3 ? '持たない（2人まで）' : '持つ（3人）', vals: M.NAMES.map(function (_, i) { return n === 3 ? res0.byN[2][i].cum[hi] - res0.byN[3][i].cum[hi] : res0.byN[3][i].cum[hi] - res0.byN[2][i].cum[hi]; }) });
    ITEMS.forEach(function (it) {
      if (it.kids && n === 0) return;
      var r2 = sel(M.compute(withMod(it.mod)));
      rows.push({ t: it.t, how: it.how, vals: cur.map(function (b, i) { return r2[i].cum[hi] - b.cum[hi]; }) });
    });
    rows.forEach(function (r) { r.mx = Math.max.apply(null, r.vals.map(Math.abs)); });
    rows = rows.filter(function (r) { return r.mx >= 1; }).sort(function (a, b) { return b.mx - a.mx; });
    $('sens-hint').textContent = '各条件を表のとおり動かしたとき、' + hyr + '年後の累計が何万円増減するか。上にあるほど、結果への影響が大きい条件です。';
    var head = '<thead><tr><th>条件</th><th style="text-align:left">動かし方</th>';
    M.NAMES.forEach(function (nm, i) {
      head += '<th title="' + nm + '"><span class="chip" style="background:' + M.COLORS[i] + ';margin-right:4px"></span>' + LET[i] + '</th>';
    });
    head += '</tr></thead><tbody>';
    var body = '';
    rows.forEach(function (r) {
      body += '<tr><td>' + r.t + '</td><td class="how">' + r.how + '</td>';
      r.vals.forEach(function (v) {
        if (Math.abs(v) < 1) { body += '<td class="dash">–</td>'; return; }
        var al = Math.min(0.5, Math.abs(v) / 700 * 0.5);
        var col = v >= 0 ? 'rgba(20,128,90,' + al + ')' : 'rgba(194,59,50,' + al + ')';
        body += '<td style="background:' + col + '">' + sgn(v) + '</td>';
      });
      body += '</tr>';
    });
    var legend = '</tbody><tfoot><tr><td colspan="9">' + M.NAMES.map(function (nm, i) { return LET[i] + '＝' + nm; }).join('　') + '</td></tr></tfoot>';
    $('sens').innerHTML = head + body + legend;
  }
  var levTimer = null;
  function scheduleLevers() { clearTimeout(levTimer); levTimer = setTimeout(renderLevers, 90); }

  // ---- 操作 ----
  ALL.forEach(function (c) {
    $(c.id).addEventListener('input', function () { setVal(c.id, parseFloat($(c.id).value)); render(); });
    $('n-' + c.id).addEventListener('input', function () {
      var v = parseFloat($('n-' + c.id).value);
      if (isFinite(v)) { $(c.id).value = clamp(v, c); render(); }
    });
    $('n-' + c.id).addEventListener('change', function () { setVal(c.id, parseFloat($('n-' + c.id).value) || D[c.id]); render(); });
  });
  document.querySelectorAll('input[type=radio]').forEach(function (r) { r.addEventListener('change', render); });
  var PRESETS = { '2': { rentSai: 12, rentSen: 8.8, rentKan: 9 }, '3': { rentSai: 14.5, rentSen: 10.6, rentKan: 10 } };
  document.querySelectorAll('[data-preset]').forEach(function (b) {
    b.addEventListener('click', function () {
      var pr = PRESETS[b.getAttribute('data-preset')];
      Object.keys(pr).forEach(function (id) { setVal(id, pr[id]); });
      render();
    });
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-set]');
    if (!b) return;
    var set = JSON.parse(b.getAttribute('data-set'));
    Object.keys(set).forEach(function (id) { setVal(id, set[id]); });
    render();
  });
  $('lv-m').addEventListener('change', render);
  $('lv-b').addEventListener('input', render);
  $('lv-go').addEventListener('click', function () { setVal('wifeLeave', Math.round(leaveCalc(parseFloat($('wife').value)).total / 10) * 10); render(); });
  $('reset').addEventListener('click', function () {
    ALL.forEach(function (c) { setVal(c.id, D[c.id]); });
    $('kids-2').checked = true; $('h-10').checked = true; $('wp-return').checked = true;
    render();
  });
  $('copy').addEventListener('click', function () {
    var b = $('copy');
    var done = function (ok) { b.textContent = ok ? 'コピーしました' : 'URLをコピーしてください'; setTimeout(function () { b.textContent = 'リンクをコピー'; }, 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(function () { done(true); }, function () { done(false); });
    else done(false);
  });

  // 上部ナビ: 今見ているセクションを強調
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav a'));
  var secs = links.map(function (a) { return $(a.getAttribute('href').slice(1)); });
  function spy() {
    var cur = 0, y = window.scrollY + 120;
    secs.forEach(function (s, i) { if (s && s.offsetTop <= y) cur = i; });
    links.forEach(function (a, i) { a.classList.toggle('on', i === cur); });
  }
  window.addEventListener('scroll', spy, { passive: true });

  if (window.Chart) render(); else window.addEventListener('load', render);
  spy();
})();
