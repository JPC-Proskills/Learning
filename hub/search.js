/* =========================================================
   PROSKILLS · TÌM KIẾM Ở TRANG CHỦ (hub/search.js, PS1.4.10)
   Nút kính lúp ở thanh trên (cạnh chuỗi ngày) → tấm Tìm kiếm. Liên kết thẳng: index.html?q=bài thu hoạch
   Tìm được: tính năng ở 3 thẻ trang chủ, mục trong Cài đặt, khóa học, hướng dẫn, thầy cô (email + lịch dạy tuần này),
   thẻ thói quen Shin, lớp và buổi học trong lịch đã phát hành.
   Khớp "mềm": không dấu, không phân biệt hoa thường, số 01 = 1, viết tắt (NGK), từ đồng nghĩa (kw), gõ sai 1–2 chữ, thiếu bớt từ.

   ┌─ CẬP NHẬT KHI THÊM TÍNH NĂNG MỚI (bắt buộc, xem AGENTS.md mục "Tìm kiếm ở trang chủ") ─────────────┐
   │ • Tính năng mới ở trang chủ hoặc Cài đặt: thêm 1 dòng vào ITEMS bên dưới.                              │
   │ • Khóa học, hướng dẫn mới: tự có (đọc config.js MODULES, GUIDES). Thêm từ khóa ở trường `kw` trong config. │
   │ • Thầy cô: tự có (config.js TEACHERS). Thẻ Shin: tự có (ROUTINE_LIB). Lịch: tự có (lich-hoc/student.js). │
   └────────────────────────────────────────────────────────────────────────────────────────────────────────┘
   Mỗi dòng ITEMS: { id, g: nhóm (GROUPS), t: tên hiện, s: mô tả ngắn, ic: biểu tượng PS.icon, kw: 'cách gọi khác, viết tắt, từ HV hay gõ', go }
   go (hub.js chạy, xem PSHub.run): { tab: 'today' | 'course' | 'lich' } · { set: mã hàng Cài đặt (info, tch, rep, av, snd, fs, safe, app, off, reset) }
     · { act: 'streak' | 'ci' | 'cont' | 'hsSend' | 'personal' | 'settings' } · { mod: id khóa } · { href: đường dẫn } · { sched: câu tra cứu lịch, mode }
   ES5.
   ========================================================= */
(function (W, D) {
  'use strict';
  var PS = W.PS, CFG = PS.cfg, esc = PS.esc, icon = PS.icon;
  var GROUPS = { feat: 'Tính năng', set: 'Cài đặt', course: 'Khóa học', guide: 'Hướng dẫn', teacher: 'Thầy cô', lich: 'Lịch học', shin: 'Thẻ Shin Routine' };

  var ITEMS = [
    /* --- Thẻ Hôm nay --- */
    { id: 'today', g: 'feat', t: 'Hôm nay', s: 'Lời chào, Shin Routine, Học tiếp', ic: 'home', go: { tab: 'today' }, kw: 'trang chu, man hinh chinh, home, trang dau' },
    { id: 'cont', g: 'feat', t: 'Học tiếp', s: 'Mở đúng bài đang học dở', ic: 'next', go: { act: 'cont' }, kw: 'tiep tuc, hoc tiep, bai dang hoc, bai do, khoa gan nhat, hoc lai, vao hoc' },
    { id: 'ci', g: 'feat', t: 'Check-in Shin hôm nay', s: 'Ghi nhận thói quen buổi tối', ic: 'check', go: { act: 'ci' }, kw: 'check in, checkin, diem danh, ghi nhan, dong dau, giu lua, buoi toi, thoi quen hom nay' },
    { id: 'streak', g: 'feat', t: 'Chuỗi ngày học', s: 'Lịch các ngày mở app và thời gian học', ic: 'flame', go: { act: 'streak' }, kw: 'streak, chuoi, chuoi ngay, ngon lua, ngay hoc lien tiep, lich su hoc, thong ke, thoi gian hoc, so phut hoc, ky luc' },
    /* --- Thẻ Khóa học --- */
    { id: 'course', g: 'feat', t: 'Khóa học của bạn', s: 'Danh sách khóa, tổng XP, Insight, phút học', ic: 'book', go: { tab: 'course' }, kw: 'danh sach khoa, cac khoa, module, mon hoc, xp, diem, tong diem, insight, tien do' },
    { id: 'rep', g: 'feat', t: 'Gửi hồ sơ cho thầy cô', s: 'Nộp bài làm các khóa và Shin Routine', ic: 'send', go: { act: 'hsSend' }, kw: 'bao cao, bao cao thay co, nop bai, nop ho so, gui bai, gui bao cao, gui ho so, ho so hoc tap, minh chung, report, teams, nop cho co, gui co' },
    { id: 'unlock', g: 'feat', t: 'Mở khóa khóa học', s: 'Nhập câu trả lời thầy cô đọc trên lớp', ic: 'lock', go: { tab: 'course' }, kw: 'mat khau, mo khoa, cong, password, ma khoa, nhap mat khau' },
    /* --- Thẻ Lịch học --- */
    { id: 'lich', g: 'feat', t: 'Lịch học', s: 'Lịch Giáo vụ phát hành, lọc theo lớp của bạn', ic: 'calendar', go: { tab: 'lich' }, kw: 'thoi khoa bieu, tkb, lich, lich lop, buoi hoc, lich tuan nay, schedule, hoc gi, mai hoc gi' },
    { id: 'mine', g: 'feat', t: 'Lịch lớp của tôi', s: 'Các buổi học của lớp trong hồ sơ', ic: 'calendar', go: { sched: '', mode: 'mine' }, kw: 'lop cua toi, lich cua toi, lich lop minh, lop minh, lich cua em' },
    { id: 'tracuu', g: 'feat', t: 'Tra cứu lịch học', s: 'Tìm theo lớp, giáo viên, chuyên đề, thứ, phòng', ic: 'calendar', go: { sched: '', mode: 'search' }, kw: 'tim lich, tra lich, tim lop, lich lop khac, lich giao vien, lich day' },
    { id: 'week', g: 'feat', t: 'Lịch tuần', s: 'Lịch cả tuần của mọi lớp', ic: 'calendar', go: { sched: '', mode: 'week' }, kw: 'lich ca tuan, tuan nay, luoi tuan, toan bo lich, tat ca lop' },
    { id: 'personal', g: 'feat', t: 'Giờ tự học và nhắc lịch cá nhân', s: 'Đặt giờ tự học, lời nhắc riêng', ic: 'bell', go: { act: 'personal' }, kw: 'nhac nho, bao thuc, tu hoc, nhac lich, reminder, gio hoc rieng, lich ca nhan, hen gio' },
    /* --- Sổ tay › Cài đặt --- */
    { id: 'settings', g: 'set', t: 'Sổ tay · Cài đặt', s: 'Hồ sơ, thầy cô, âm thanh, cỡ chữ, sao lưu', ic: 'user', go: { act: 'settings' }, kw: 'so tay, cai dat, settings, tuy chinh, thiet lap, ca nhan' },
    { id: 's-info', g: 'set', t: 'Thông tin của bạn', s: 'Đổi lớp, diện; sửa họ tên, năm sinh, mã HV', ic: 'user', go: { set: 'info' }, kw: 'doi lop, chuyen lop, sua ten, ho ten, nam sinh, ma hoc vien, ma hv, lop tieng nhat, lop ktn, kien thuc nghe, dien, tts, ky nang dac dinh, ikusei, ho so ca nhan, profile' },
    { id: 's-tch', g: 'set', t: 'Thầy cô hướng dẫn', s: 'Chọn hoặc đổi thầy cô của lớp', ic: 'people', go: { set: 'tch' }, kw: 'doi thay co, doi giao vien, giao vien chu nhiem, gvcn, chon thay co, co chu nhiem' },
    { id: 's-av', g: 'set', t: 'Ảnh đại diện', s: 'Chọn hình hoặc chữ cái', ic: 'smile', go: { set: 'av' }, kw: 'avatar, hinh dai dien, doi anh, anh, hinh' },
    { id: 's-snd', g: 'set', t: 'Âm thanh', s: 'Bật hoặc tắt tiếng trong mọi khóa', ic: 'sound', go: { set: 'snd' }, kw: 'tieng, am luong, tat tieng, bat tieng, im lang, sound, mute, loa' },
    { id: 's-fs', g: 'set', t: 'Cỡ chữ', s: 'Chữ Vừa hoặc Lớn cho mọi khóa', ic: 'text', go: { set: 'fs' }, kw: 'chu to, chu lon, phong chu, font, co chu, kho doc, chu nho, phong to' },
    { id: 's-safe', g: 'set', t: 'Sao lưu và khôi phục', s: 'Tải tập tin giữ bài, mở lại khi đổi máy', ic: 'shield', go: { set: 'safe' }, kw: 'backup, sao luu, luu bai, tai sao luu, khoi phuc, doi may, chuyen may, restore, mat bai, doi dien thoai' },
    { id: 's-app', g: 'set', t: 'Cài ứng dụng, toàn màn hình', s: 'Thêm Proskills vào màn hình chính', ic: 'phone', go: { set: 'app' }, kw: 'cai app, tai app, cai dat ung dung, them vao man hinh chinh, pwa, toan man hinh, install, ung dung' },
    { id: 's-off', g: 'set', t: 'Học khi không có internet', s: 'Tải các khóa về máy', ic: 'check', go: { set: 'off' }, kw: 'offline, mat mang, khong co mang, khong internet, tai ve may, wifi, 4g, ngoai tuyen' },
    { id: 's-reset', g: 'set', t: 'Xóa toàn bộ dữ liệu', s: 'Xóa thông tin và bài làm trên máy này', ic: 'trash', go: { set: 'reset' }, kw: 'xoa du lieu, lam lai tu dau, reset, xoa het, dang xuat' }
  ];
  /* Gợi ý khi ô trống (tối đa 3, cùng lịch lớp của học viên nếu có). Thêm/đổi ở đây. */
  var SUGGEST = ['Viết bài thu hoạch', 'Gửi hồ sơ cho thầy cô', 'Lịch học hôm nay'];
  var STOP = ' cua cho va voi la o toi minh em ban nao gi the sao dau muon can xem mo tim kiem trong ve di ra hay giup ';
  var RECENT_KEY = 'ps.srch', RECENT_MAX = 6;

  /* ---------------- chuẩn hóa, khớp mềm ---------------- */
  function plain(s) {
    s = String(s || ''); if (s.normalize) s = s.normalize('NFD');
    return s.replace(/[̀-ͯ]/g, '').toLowerCase().replace(/đ/g, 'd')
      .replace(/[^a-z0-9]+/g, ' ').replace(/\d+/g, function (n) { return String(+n); }).replace(/^ +| +$/g, '');
  }
  function initials(p) { var w = p.split(' '); return w.length > 1 ? w.map(function (x) { return x.charAt(0); }).join('') : ''; }
  function lev(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev = [], cur, i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i]; var lo = i;
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
        if (cur[j] < lo) lo = cur[j];
      }
      if (lo > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }
  function prep(it) {
    if (it._p) return it._p;
    var T = plain(it.t), K = String(it.kw || '').split(',').map(plain).filter(Boolean), S = plain(it.s);
    var words = {}, ini = {};
    (T + ' ' + K.join(' ') + ' ' + S).split(' ').forEach(function (w) { if (w) words[w] = 1; });
    [T].concat(K).forEach(function (p) { var x = initials(p); if (x.length > 1) ini[x] = 1; });
    it._p = { T: T, K: K, S: S, words: Object.keys(words), ini: ini, all: (T + ' ' + K.join(' ')).replace(/ /g, '') };
    return it._p;
  }
  function tokenScore(tok, P) {
    var best = 0, i, w;
    for (i = 0; i < P.words.length; i++) {
      w = P.words[i];
      if (w === tok) return 1;
      if (tok.length >= 2 && w.indexOf(tok) === 0) best = Math.max(best, 0.85);
      else if (tok.length >= 5 && w.length >= 4) { /* gõ sai: 1 chữ (từ ≥ 5 chữ), 2 chữ (từ ≥ 8 chữ); từ ngắn tiếng Việt quá dễ trùng nên không đoán */
        var mx = tok.length >= 8 ? 2 : 1, d = lev(tok, w.length > tok.length + 1 ? w.slice(0, tok.length) : w, mx);
        if (d <= mx) best = Math.max(best, d === 1 ? 0.62 : 0.5);
      }
    }
    if (!best && tok.length >= 3 && /\d/.test(tok) && P.all.indexOf(tok) >= 0) best = 0.5; /* CD02 ~ cd 02 */
    return best;
  }
  /* điểm 0–100; ≥ 25 là hiện */
  function score(it, q) {
    var P = prep(it), qc = q.replace(/ /g, ''), b = 0;
    [P.T].concat(P.K).forEach(function (p, i) {
      var w = i ? 0.92 : 1, s = 0;
      if (p === q) s = 100;
      else if (p.replace(/ /g, '') === qc) s = 96;
      else if (p.indexOf(q) === 0) s = 86;
      else if ((' ' + p).indexOf(' ' + q) >= 0) s = 76;
      else if (q.length >= 4 && p.indexOf(q) >= 0) s = 58;
      else if (p.length >= 4 && (' ' + q + ' ').indexOf(' ' + p + ' ') >= 0) s = 56;
      if (s * w > b) b = s * w;
    });
    if (qc.length >= 2 && P.ini[qc]) b = Math.max(b, 84);
    if (P.S && q.length >= 3 && (' ' + P.S).indexOf(' ' + q) >= 0) b = Math.max(b, 44);
    var toks = q.split(' '), keep = toks.filter(function (t) { return STOP.indexOf(' ' + t + ' ') < 0; });
    if (keep.length) toks = keep;
    var sum = 0, hit = 0;
    toks.forEach(function (t) { var s = tokenScore(t, P); if (s) { hit++; sum += s; } });
    if (hit && hit === toks.length) b = Math.max(b, 30 + 40 * sum / toks.length + (toks.length > 1 ? 4 : 0));
    else if (toks.length >= 3 && hit >= toks.length - 1) b = Math.max(b, 26 + 24 * sum / toks.length);
    return b * (it.w || 1);
  }

  /* ---------------- danh sách mục: cố định + tự sinh ---------------- */
  function bareName(n) { return String(n || '').replace(/\(.*?\)/g, '').replace(/^\s*(thầy|cô|thay|co|gv\.?)\s+/i, '').trim(); }
  function allItems() {
    var a = ITEMS.slice();
    PS.modules().forEach(function (m) {
      if (m.state === 'hidden') return;
      a.push({ id: 'm-' + m.id, g: 'course', t: m.title, s: (m.kind === 'routine' ? 'Rèn luyện mỗi ngày' : m.code) + ' · ' + m.sub, ic: m.icon, color: m.color,
        go: { mod: m.id }, kw: [m.code, m.kw || ''].join(', '), w: 1.02 });
    });
    (CFG.GUIDES || []).forEach(function (g) {
      a.push({ id: 'g-' + g.id, g: 'guide', t: g.title, s: (g.state === 'ready' ? '' : 'Sắp có · ') + g.sub, ic: g.icon, color: g.color,
        go: g.state === 'ready' ? { href: g.href } : { soon: g.title }, kw: [g.code, g.kw || ''].join(', '), w: 1.02 });
    });
    var seen = {};
    PS.teachers().forEach(function (t) {
      var core = bareName(t[0]); seen[plain(core)] = 1;
      a.push({ id: 't-' + t[1], g: 'teacher', t: t[0], s: t[1], ic: 'people', teacher: { name: t[0], core: core, email: t[1] },
        kw: core + ', ' + String(t[1]).split('@')[0] + ', giao vien, thay co, gv', w: 1.01 });
    });
    var S = W.PSOfficialSchedule;
    if (S && S.teacherNames) S.teacherNames().forEach(function (n) {
      var core = bareName(n); if (!core || seen[plain(core)]) return; seen[plain(core)] = 1;
      a.push({ id: 'tl-' + core, g: 'teacher', t: n.replace(/\s*\(.*?\)\s*/g, ' ').trim(), s: 'Giáo viên trong lịch học', ic: 'people', teacher: { name: n, core: core, email: '' }, kw: core + ', giao vien, gv' });
    });
    var lib = PS.routineOn() ? PS.routineLib() : {};
    for (var k in lib) if (lib.hasOwnProperty(k)) a.push({ id: 'r-' + k, g: 'shin', t: lib[k], s: 'Thẻ thói quen · mở trong Shin Routine', ic: 'flame', go: { href: PS.routineURL(k, '') }, kw: 'the shin, thoi quen', w: 0.8 });
    return a;
  }

  /* ---------------- tìm ---------------- */
  /* câu gửi sang tra cứu lịch: bỏ chữ đệm (lịch, lớp, buổi, học, dạy…) để "Lịch lớp E695", "lịch học hôm nay" vẫn khớp */
  var SCHED_FILL = ' lich hoc lop buoi cua tkb xem tim day thoi khoa bieu giao vien gv thay co toi minh em ';
  function schedQuery(q) {
    return String(q || '').split(/\s+/).filter(function (w) { var p = plain(w); return p && SCHED_FILL.indexOf(' ' + p + ' ') < 0; }).join(' ');
  }
  function find(q) {
    var qn = plain(q); if (!qn) return { items: [], lessons: [] };
    var res = allItems().map(function (it) { return { it: it, s: score(it, qn) }; }).filter(function (r) { return r.s >= 25; })
      .sort(function (a, b) { return b.s - a.s; });
    /* bỏ mục chung chung khi đã có mục khớp rất rõ */
    if (res.length && res[0].s >= 80) res = res.filter(function (r) { return r.s >= 50; });
    var S = W.PSOfficialSchedule, lessons = [], sq = schedQuery(q);
    if (S && S.find && plain(sq).length >= 2) { try { lessons = S.find(sq); } catch (e) { lessons = []; } }
    return { items: res.slice(0, 10).map(function (r) { return r.it; }), lessons: lessons };
  }

  /* ---------------- giao diện ---------------- */
  var OV = null, Q = '', T = null;
  var GLASS = '<svg class="ps-ic" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>';
  function recent() { var r = PS.get(RECENT_KEY, []); return Array.isArray(r) ? r : []; }
  function remember(q) {
    q = String(q || '').trim(); if (!q || q.length > 60) return;
    var r = recent().filter(function (x) { return plain(x) !== plain(q); }); r.unshift(q);
    PS.set(RECENT_KEY, r.slice(0, RECENT_MAX));
  }
  function suggestions() {
    var p = PS.profile(), s = [];
    if (p.cls) s.push('Lịch lớp ' + p.cls);
    SUGGEST.forEach(function (x) { if (s.length < 3) s.push(x); });
    return s;
  }
  function chip(q, kind) {
    return '<button type="button" class="srh-chip' + (kind ? ' srh-chip--' + kind : '') + '" data-srh="q" data-q="' + esc(q) + '">' + (kind === 'rec' ? icon('clock', 15) : GLASS.replace(/20/g, '15')) + '<span>' + esc(q) + '</span></button>';
  }
  function emptyHTML() {
    var r = recent();
    return (r.length ? '<div class="srh-sec"><div class="srh-h"><b>Tìm gần đây</b><button type="button" class="srh-clr" data-srh="clr">Xóa</button></div><div class="srh-chips">' + r.map(function (x) { return chip(x, 'rec'); }).join('') + '</div></div>' : '') +
      '<div class="srh-sec"><div class="srh-h"><b>Gợi ý cho bạn</b></div><div class="srh-chips">' + suggestions().map(function (x) { return chip(x); }).join('') + '</div></div>' +
      '<p class="ps-small srh-tip">Gõ tên khóa (CD02, Du ký), lớp (E695), thầy cô, hoặc việc muốn làm (nộp bài, đổi lớp, chữ to…). Không cần gõ dấu, gõ sai một chút vẫn ra.</p>';
  }
  function lessonCount(core) { var S = W.PSOfficialSchedule; if (!S || !S.find || !core) return []; try { return S.find(core); } catch (e) { return []; } }
  function itemHTML(it, i) {
    var sub = esc(it.s || ''), extra = '';
    if (it.teacher) {
      var ls = lessonCount(it.teacher.core), nx = ls.filter(function (l) { return !l.past; })[0];
      extra = '<div class="srh-acts">' +
        (it.teacher.email ? '<a class="srh-btn" href="mailto:' + esc(it.teacher.email) + '">' + icon('send', 15) + 'Gửi email</a><button type="button" class="srh-btn" data-srh="copy" data-v="' + esc(it.teacher.email) + '">' + icon('edit', 15) + 'Chép email</button>' : '') +
        '<button type="button" class="srh-btn srh-btn--go" data-srh="tsched" data-v="' + esc(it.teacher.core) + '">' + icon('calendar', 15) + 'Lịch dạy tuần này' + (ls.length ? ' (' + ls.length + ')' : '') + '</button></div>' +
        (nx ? '<p class="srh-next">Buổi gần nhất: <b>' + esc(nx.when) + '</b> · ' + esc(nx.className) + '</p>' : '');
    }
    var ic = '<span class="srh-ic"' + (it.color ? ' style="--sc:' + esc(it.color) + '"' : '') + '>' + icon(it.ic || 'spark', 20) + '</span>';
    var head = '<span class="srh-tx"><small>' + esc(GROUPS[it.g] || '') + '</small><b>' + esc(it.t) + '</b>' + (sub ? '<span>' + sub + '</span>' : '') + '</span>';
    if (it.teacher) return '<div class="srh-it srh-it--t' + (i === 0 ? ' is-first' : '') + '"><div class="srh-row" data-srh="go" data-i="' + i + '">' + ic + head + '</div>' + extra + '</div>';
    return '<button type="button" class="srh-it' + (i === 0 ? ' is-first' : '') + '" data-srh="go" data-i="' + i + '">' + ic + head + icon('next', 16) + '</button>';
  }
  function lessonsHTML(ls, q) {
    if (!ls.length) return '';
    var show = ls.slice(0, 4);
    return '<div class="srh-sec"><div class="srh-h"><b>Buổi học trong lịch</b><small>' + ls.length + ' buổi</small></div>' + show.map(function (l) {
      return '<button type="button" class="srh-ls k-' + esc(l.kind) + (l.past ? ' is-past' : '') + '" data-srh="lesson" data-v="' + esc(l.id) + '"><span class="srh-ls__t"><b>' + esc(l.when) + '</b><small>' + esc(l.kindLabel) + (l.isToday ? ' · Hôm nay' : (l.past ? ' · Đã qua' : '')) + '</small></span>' +
        '<span class="srh-tx"><b>' + esc(l.title) + '</b><span>' + esc([l.className, l.teacherName].filter(Boolean).join(' · ')) + '</span></span>' + icon('next', 16) + '</button>';
    }).join('') + '<button type="button" class="srh-all" data-srh="sched" data-v="' + esc(q) + '">' + icon('calendar', 16) + 'Xem ' + (ls.length > show.length ? 'tất cả ' + ls.length + ' buổi' : 'trong Lịch học') + '</button></div>';
  }
  var LAST = [];
  function draw() {
    var box = OV && OV.querySelector('#srhRes'); if (!box) return;
    var q = Q.trim();
    if (!q) { box.innerHTML = emptyHTML(); LAST = []; return; }
    var r = find(q); LAST = r.items;
    var lessonsFirst = r.lessons.length && (!r.items.length || /\d/.test(q) && (!r.items.length || r.items[0].g !== 'course'));
    var items = r.items.length ? '<div class="srh-sec">' + r.items.map(itemHTML).join('') + '</div>' : '';
    var none = !r.items.length && !r.lessons.length ? '<div class="srh-none"><b>Chưa tìm thấy “' + esc(q) + '”</b><p>Thử từ khác ngắn hơn, ví dụ: lịch, nộp bài, đổi lớp, CD01.</p>' +
      '<div class="srh-chips">' + suggestions().map(function (x) { return chip(x); }).join('') + '</div></div>' : '';
    box.innerHTML = (lessonsFirst ? lessonsHTML(r.lessons, q) + items : items + lessonsHTML(r.lessons, q)) + none;
  }
  function setQ(q, focus) {
    Q = q; var inp = OV && OV.querySelector('#srhIn'); if (inp && inp.value !== q) inp.value = q;
    if (OV) OV.classList.toggle('has-q', !!q.trim());
    draw(); if (focus && inp) inp.focus();
  }
  function run(go, q) {
    remember(q || Q);
    if (W.PSHub) W.PSHub.run(go);
  }
  function open(q) {
    if (OV && D.body.contains(OV)) { setQ(q || '', true); return; }
    OV = D.createElement('div'); OV.className = 'sheet sheet--srh'; OV.setAttribute('role', 'dialog'); OV.setAttribute('aria-label', 'Tìm kiếm');
    OV.innerHTML = '<div class="sheet__in"><form class="srh-bar" role="search" id="srhForm"><label class="srh-q">' + GLASS + '<span class="psc-sr">Tìm trong Proskills</span>' +
      '<input id="srhIn" type="search" placeholder="Tìm tính năng, khóa, lớp, thầy cô…" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></label>' +
      '<button type="button" class="srh-x" data-srh="clear" aria-label="Xóa chữ">' + icon('close', 16, 2.4) + '</button>' +
      '<button type="button" class="srh-cancel" data-act="closeSet">Đóng</button></form><div id="srhRes" class="srh-res" aria-live="polite"></div></div>';
    D.body.appendChild(OV); D.body.classList.add('ps-lock');
    var inp = OV.querySelector('#srhIn');
    inp.addEventListener('input', function () { clearTimeout(T); var v = inp.value; T = setTimeout(function () { setQ(v); }, 90); });
    OV.querySelector('#srhForm').addEventListener('submit', function (e) {
      e.preventDefault(); clearTimeout(T); setQ(inp.value);
      if (LAST[0] && !LAST[0].teacher) run(LAST[0].go, inp.value);
      else { remember(inp.value); inp.blur(); }
    });
    OV.addEventListener('click', function (e) {
      var b = PS.closest(e.target, '[data-srh]'); if (!b) return;
      var a = b.getAttribute('data-srh'), v = b.getAttribute('data-v');
      if (a === 'q') setQ(b.getAttribute('data-q'), false);
      else if (a === 'clear') setQ('', true);
      else if (a === 'clr') { PS.set(RECENT_KEY, []); draw(); }
      else if (a === 'go') { var it = LAST[+b.getAttribute('data-i')]; if (!it) return; if (it.teacher) { setQ(it.t); return; } run(it.go); }
      else if (a === 'tsched') run({ sched: v, mode: 'search' });
      else if (a === 'sched') run({ sched: v, mode: 'search' });
      else if (a === 'lesson') { remember(Q); if (W.PSOfficialSchedule) W.PSOfficialSchedule.showLesson(v); }
      else if (a === 'copy') copy(v);
    });
    setQ(q || '', !q);
    if (W.PSSheetPush) W.PSSheetPush();
    var S = W.PSOfficialSchedule;
    if (S && S.load) { try { var p = S.load(); if (p && p.then) p.then(function () { draw(); }, function () {}); } catch (e) {} }
  }
  function copy(v) {
    function ok() { PS.toast('Đã chép <b>' + esc(v) + '</b>'); }
    try { if (W.navigator.clipboard && W.navigator.clipboard.writeText) { W.navigator.clipboard.writeText(v).then(ok, fallback); return; } } catch (e) {}
    fallback();
    function fallback() {
      var t = D.createElement('textarea'); t.value = v; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0'; D.body.appendChild(t); t.select();
      try { D.execCommand('copy'); ok(); } catch (e) { PS.toast(esc(v)); }
      D.body.removeChild(t);
    }
  }
  W.addEventListener('ps:schedule', function () { if (OV && D.body.contains(OV)) draw(); });

  W.PSSearch = { open: open, find: find, plain: plain, items: allItems, ITEMS: ITEMS };
})(window, document);
