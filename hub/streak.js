/* =========================================================
   PROSKILLS · BẢNG CHUỖI NGÀY (hub/streak.js, PS1.4.10)
   Chạm nút chuỗi ngày (ngọn lửa) ở thanh trên trang chủ → tấm "Chuỗi ngày học":
   - Lịch tháng: mỗi ô một ngày. Ô trắng = không mở app; xanh rất nhạt = có mở app nhưng chưa học;
     học càng nhiều phút thì xanh càng đậm (phổ xanh dương, ngưỡng ở LV). Chạm một ngày để xem chi tiết.
   - Cả năm: 12 tháng nhỏ (2 cột), chạm tháng để xem tháng đó.
   Dữ liệu chỉ đọc, không ghi gì mới:
     ps.days (phút học từng khóa tự báo, PS.allDays) + ps.trk (lõi tự ghi từ PS1.4.0: d[ngày] = {o giây mở, a giây có thao tác, n lần vào học, m {mod: [o, a]}}).
     Phút học một ngày = tổng theo từng khóa của số lớn hơn giữa ps.days và giây có thao tác trong khóa (ps.trk, bỏ 'home').
   Mở bằng PSStreak.open(); đóng bằng nút data-act="closeSet" hoặc Back (hub.js lo).
   ES5.
   ========================================================= */
(function (W, D) {
  'use strict';
  var PS = W.PS, esc = PS.esc, icon = PS.icon;
  var WD = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
  var WD_LONG = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'];
  /* ngưỡng phút cho 4 mức xanh: < 10, 10–19, 20–39, ≥ 40 */
  var LV = [10, 20, 40];
  var LV_TXT = ['Chưa mở app', 'Mở app, chưa học', 'Dưới 10 phút', '10–19 phút', '20–39 phút', 'Từ 40 phút'];
  var ST = { y: 0, m: 0, view: 'month', sel: '' };

  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function key(y, m, d) { return y + '-' + p2(m + 1) + '-' + p2(d); }
  function todayKey() { var d = new Date(); return key(d.getFullYear(), d.getMonth(), d.getDate()); }
  function modName(id) {
    if (id === 'routine') return 'Shin Routine';
    var m = PS.mod(id); return m ? (m.code && m.code !== m.title ? m.code + ' ' : '') + m.title : id;
  }

  /* gom dữ liệu theo ngày: {ngày: {min, n, open, mods: {id: phút}}} */
  function collect() {
    var log = PS.get('ps.days', {}) || {}, trk = PS.trk ? PS.trk() : { d: {} }, out = {}, k, id;
    function day(k) { return out[k] || (out[k] = { min: 0, n: 0, open: 0, mods: {} }); }
    for (k in log) if (log.hasOwnProperty(k)) for (id in log[k]) if (log[k].hasOwnProperty(id) && +log[k][id] > 0) {
      var e = day(k); e.mods[id] = Math.max(e.mods[id] || 0, +log[k][id]);
    }
    var td = (trk && trk.d) || {};
    for (k in td) if (td.hasOwnProperty(k)) {
      var t = td[k] || {}, f = day(k);
      f.n = t.n || 0; f.open = Math.round((t.o || 0) / 60);
      for (id in (t.m || {})) if (t.m.hasOwnProperty(id) && id !== 'home') {
        var a = (t.m[id] && t.m[id][1]) || 0;
        if (a >= 60) f.mods[id] = Math.max(f.mods[id] || 0, a / 60);
      }
      if (!f.n && (t.o || t.a)) f.n = 1;
    }
    for (k in out) if (out.hasOwnProperty(k)) {
      var s = 0, o = out[k];
      for (id in o.mods) if (o.mods.hasOwnProperty(id)) { o.mods[id] = Math.round(o.mods[id]); s += o.mods[id]; }
      o.min = s;
      if (s > 0 && !o.n) o.n = 1;
    }
    return out;
  }
  function level(x) {
    if (!x || (!x.n && !x.min)) return 0;
    if (x.min < 1) return 1;
    return x.min < LV[0] ? 2 : (x.min < LV[1] ? 3 : (x.min < LV[2] ? 4 : 5));
  }
  function best(all) {
    var ks = Object.keys(all).filter(function (k) { return all[k] > 0; }).sort(), b = 0, run = 0, prev = null;
    ks.forEach(function (k) {
      var d = new Date(k + 'T12:00:00');
      if (prev && Math.round((d - prev) / 864e5) === 1) run++; else run = 1;
      if (run > b) b = run; prev = d;
    });
    return b;
  }
  function firstMonth(data) {
    var ks = Object.keys(data).sort(), t = new Date();
    if (!ks.length) return [t.getFullYear(), t.getMonth()];
    return [+ks[0].slice(0, 4), +ks[0].slice(5, 7) - 1];
  }
  function cmpYM(a, b) { return a[0] * 12 + a[1] - (b[0] * 12 + b[1]); }

  /* lưới một tháng: big = lịch tháng có số ngày, nhỏ = ô trong cả năm */
  function gridHTML(data, y, m, big) {
    var first = new Date(y, m, 1), lead = (first.getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate(), tk = todayKey(), h = '', i;
    for (i = 0; i < lead; i++) h += '<i class="stk-c stk-c--pad" aria-hidden="true"></i>';
    for (i = 1; i <= n; i++) {
      var k = key(y, m, i), x = data[k], lv = level(x), fut = k > tk;
      var lab = WD_LONG[(lead + i - 1) % 7] + ' ' + i + '/' + (m + 1) + ': ' + (fut ? 'chưa tới' : (x && x.min ? 'học ' + x.min + ' phút' : LV_TXT[lv]));
      var cls = 'stk-c stk-l' + lv + (k === tk ? ' is-today' : '') + (fut ? ' is-fut' : '') + (big && k === ST.sel ? ' is-sel' : '');
      h += big ? '<button type="button" class="' + cls + '" data-stk="day" data-k="' + k + '" aria-label="' + esc(lab) + '"' + (fut ? ' disabled' : '') + '><span>' + i + '</span></button>' :
        '<i class="' + cls + '" title="' + esc(lab) + '"></i>';
    }
    return '<div class="stk-g' + (big ? ' stk-g--big' : '') + '">' + h + '</div>';
  }
  function wdHTML() { return '<div class="stk-wd" aria-hidden="true">' + WD.map(function (w) { return '<span>' + w + '</span>'; }).join('') + '</div>'; }
  function legendHTML() {
    return '<div class="stk-leg"><span><i class="stk-c stk-l0"></i>Chưa mở</span><span><i class="stk-c stk-l1"></i>Mở app</span>' +
      '<span class="stk-leg__sc">Ít <i class="stk-c stk-l2"></i><i class="stk-c stk-l3"></i><i class="stk-c stk-l4"></i><i class="stk-c stk-l5"></i> Nhiều</span></div>';
  }
  function dayHTML(data, k) {
    var x = data[k], d = new Date(k + 'T12:00:00'), wd = WD_LONG[(d.getDay() + 6) % 7];
    var head = '<b>' + wd + ', ' + d.getDate() + '/' + (d.getMonth() + 1) + (k === todayKey() ? ' · Hôm nay' : '') + '</b>';
    if (!x || (!x.n && !x.min)) return '<div class="stk-day">' + head + '<p>' + (k === todayKey() ? 'Hôm nay chưa học. Học vài phút để giữ chuỗi nhé!' : 'Không mở Proskills ngày này.') + '</p></div>';
    var mods = Object.keys(x.mods).filter(function (id) { return x.mods[id] > 0; }).sort(function (a, b) { return x.mods[b] - x.mods[a]; });
    var line = (x.min ? 'Học <b>' + x.min + ' phút</b>' : 'Có mở app, chưa học') + (x.n ? ' · Mở app ' + x.n + ' lần' : '');
    return '<div class="stk-day">' + head + '<p>' + line + '</p>' + (mods.length ? '<ul>' + mods.map(function (id) {
      return '<li><span>' + esc(modName(id)) + '</span><b>' + x.mods[id] + ' phút</b></li>';
    }).join('') + '</ul>' : '') + '</div>';
  }
  function monthStats(data, y, m) {
    var n = new Date(y, m + 1, 0).getDate(), st = { days: 0, min: 0, open: 0 };
    for (var i = 1; i <= n; i++) { var x = data[key(y, m, i)]; if (!x) continue; if (x.min > 0) { st.days++; st.min += x.min; } if (x.n || x.min) st.open++; }
    return st;
  }

  function bodyHTML() {
    var data = collect(), all = PS.allDays(), streak = PS.streak(), b = Math.max(best(all), streak), t = new Date(), now = [t.getFullYear(), t.getMonth()];
    var tk = todayKey(), tx = data[tk], start = firstMonth(data);
    var hero = '<div class="stk-hero"><span class="stk-hero__f">' + icon('flame', 30, 2) + '</span><div><b>' + streak + ' ngày</b><small>' +
      (streak ? 'liên tiếp có học' : 'Bắt đầu chuỗi mới từ hôm nay nhé') + ' · Kỷ lục ' + b + ' ngày</small><small>' +
      (tx && tx.min ? 'Hôm nay đã học ' + tx.min + ' phút' : 'Hôm nay chưa học') + '</small></div></div>';
    var seg = '<div class="stk-seg" role="tablist"><button type="button" role="tab" data-stk="view" data-v="month" aria-selected="' + (ST.view === 'month') + '">Tháng</button>' +
      '<button type="button" role="tab" data-stk="view" data-v="year" aria-selected="' + (ST.view === 'year') + '">Cả năm</button></div>';
    var body;
    if (ST.view === 'year') {
      var y = ST.y, ms = '';
      for (var m = 0; m < 12; m++) {
        var fut = cmpYM([y, m], now) > 0;
        ms += '<button type="button" class="stk-mini' + (fut ? ' is-fut' : '') + '" data-stk="month" data-m="' + m + '"' + (fut ? ' disabled' : '') + '><small>Tháng ' + (m + 1) + '</small>' + gridHTML(data, y, m, false) + '</button>';
      }
      var st = { days: 0, min: 0 };
      for (m = 0; m < 12; m++) { var s = monthStats(data, y, m); st.days += s.days; st.min += s.min; }
      body = '<div class="stk-nav"><button type="button" class="stk-arr" data-stk="prev" aria-label="Năm trước"' + (y <= start[0] ? ' disabled' : '') + '>' + icon('back', 18, 2.4) + '</button>' +
        '<h3>Năm ' + y + '</h3><button type="button" class="stk-arr" data-stk="next" aria-label="Năm sau"' + (y >= now[0] ? ' disabled' : '') + '>' + icon('next', 18, 2.4) + '</button></div>' +
        '<p class="stk-sum">' + st.days + ' ngày học · ' + st.min + ' phút</p>' + wdHTML().replace('stk-wd', 'stk-wd stk-wd--sm') + '<div class="stk-year">' + ms + '</div>';
    } else {
      var ms2 = monthStats(data, ST.y, ST.m);
      body = '<div class="stk-nav"><button type="button" class="stk-arr" data-stk="prev" aria-label="Tháng trước"' + (cmpYM([ST.y, ST.m], start) <= 0 ? ' disabled' : '') + '>' + icon('back', 18, 2.4) + '</button>' +
        '<h3>Tháng ' + (ST.m + 1) + ', ' + ST.y + '</h3><button type="button" class="stk-arr" data-stk="next" aria-label="Tháng sau"' + (cmpYM([ST.y, ST.m], now) >= 0 ? ' disabled' : '') + '>' + icon('next', 18, 2.4) + '</button></div>' +
        '<div class="stk-stats"><div><b>' + ms2.days + '</b><small>Ngày có học</small></div><div><b>' + ms2.min + '</b><small>Phút học</small></div><div><b>' + ms2.open + '</b><small>Ngày mở app</small></div></div>' +
        wdHTML() + gridHTML(data, ST.y, ST.m, true) + (ST.sel ? dayHTML(data, ST.sel) : '');
    }
    return hero + seg + body + legendHTML() +
      '<p class="ps-small stk-note">Ô càng xanh đậm là ngày học càng nhiều phút. Chuỗi ngày tính những ngày liên tiếp có học trong các khóa và Shin Routine.</p>';
  }
  function draw() { var b = D.getElementById('stkBody'); if (b) b.innerHTML = bodyHTML(); }

  function open() {
    var t = new Date(); ST.y = t.getFullYear(); ST.m = t.getMonth(); ST.view = 'month'; ST.sel = todayKey();
    var ov = D.createElement('div'); ov.className = 'sheet sheet--stk'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Chuỗi ngày học');
    ov.innerHTML = '<div class="sheet__in"><div class="sheet__top"><h2>Chuỗi ngày học</h2><button type="button" class="sheet__x" data-act="closeSet" aria-label="Đóng">' + icon('close', 20) + '</button></div><div id="stkBody"></div></div>';
    D.body.appendChild(ov); D.body.classList.add('ps-lock');
    draw();
    ov.addEventListener('click', function (e) {
      var b = PS.closest(e.target, '[data-stk]'); if (!b || b.disabled) return;
      var a = b.getAttribute('data-stk');
      if (a === 'day') ST.sel = ST.sel === b.getAttribute('data-k') ? '' : b.getAttribute('data-k');
      else if (a === 'view') ST.view = b.getAttribute('data-v');
      else if (a === 'month') { ST.m = +b.getAttribute('data-m'); ST.view = 'month'; ST.sel = ''; }
      else if (a === 'prev' || a === 'next') {
        var s = a === 'next' ? 1 : -1;
        if (ST.view === 'year') ST.y += s;
        else { ST.m += s; if (ST.m < 0) { ST.m = 11; ST.y--; } if (ST.m > 11) { ST.m = 0; ST.y++; } ST.sel = ''; }
      }
      draw();
    });
    if (W.PSSheetPush) W.PSSheetPush();
  }

  W.PSStreak = { open: open, collect: collect, level: level };
})(window, document);
