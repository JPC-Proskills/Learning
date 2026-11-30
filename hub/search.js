/* =========================================================
   PROSKILLS · TÌM KIẾM Ở TRANG CHỦ (hub/search.js, PS1.4.10 · PS1.4.15 tìm theo ý định, xem AGENTS.md)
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
  var GROUPS = { feat: 'Tính năng', set: 'Cài đặt', course: 'Khóa học', guide: 'Hướng dẫn', teacher: 'Thầy cô', lich: 'Lịch học', shin: 'Shin Routine · Cách làm' };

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
    { id: 'mine', g: 'feat', t: 'Lịch lớp của tôi', s: 'Kỹ năng tuần này và Thể chất cả tháng của lớp bạn', ic: 'calendar', go: { sched: '', mode: 'mine' }, kw: 'lop cua toi, lich cua toi, lich lop minh, lop minh, lich cua em, the chat, gdtc, lich gdtc thang, lich the duc' },
    { id: 'tracuu', g: 'feat', t: 'Tra cứu lịch học', s: 'Tìm theo lớp, giáo viên, chuyên đề, thứ, phòng', ic: 'calendar', go: { sched: '', mode: 'search' }, kw: 'tim lich, tra lich, tim lop, lich lop khac, lich giao vien, lich day' },
    { id: 'week', g: 'feat', t: 'Lịch tuần', s: 'Lịch cả tuần của mọi lớp, lọc Kỹ năng hoặc Thể chất', ic: 'calendar', go: { sched: '', mode: 'week' }, kw: 'lich ca tuan, tuan nay, luoi tuan, toan bo lich, tat ca lop, loc ky nang, loc the chat' },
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

  /* ---------------- PS1.4.15 · tìm theo ý định ----------------
     Chỉ mục nội dung khóa (động tác TC01, luật HP05, thẻ Shin) ở hub/search-index.js, tạo bằng
     node hub/tools/build-search-index.cjs. Từ đồng nghĩa học viên hay gõ thì thêm ở các bảng dưới (không dấu). */
  var IDX = W.PS_SEARCH_INDEX || { ex: [], law: [], qa: [], ais: {}, aiActs: {}, habit: [] };
  /* "học bù", "tìm lớp" → mở thẳng mục Tra cứu của Lịch học */
  var GO_TRACUU = ['hoc bu', 'tim lop', 'tim lop hoc bu', 'lop hoc bu', 'tim lop bu', 'lop bu', 'hoc bu o dau', 'tim buoi hoc bu', 'tim lich hoc bu', 'di hoc bu'];
  /* ODEN · THT: lịch ODEN sắp tới + Viết bài thu hoạch */
  var ODEN_Q = ['od', 'ode', 'oden', 'lich oden', 'buoi oden', 'hoi truong', 'tht', 'lich tht', 'tht chia se', 'chia se tht', 'oden tht', 'lich hoi truong'];
  var EX_KW = {
    pushup: 'chong day, hit dat, push up, nguc, tay', pushknee: 'chong day quy goi, hit dat quy goi, push up goi', kneepush: 'hit dat khuy goi, chong day nu, hit dat nu',
    plank: 'plank, tam van, giu bung, bung', legraise: 'nang chan, gap bung duoi, bung duoi', superman: 'sieu nhan, lung duoi, nam sap nang tay chan',
    lift: 'nang vat, be do, khieng hang, nang hang, nang thung, mang vac', squat: 'squat, ngoi xom, ganh dui, chan mong', squat20: 'squat, ngoi xom',
    lunge: 'lunge, buoc dai, chuong chan', jj: 'jumping jack, bat nhay, dang tay chan', kneehigh: 'chay nang cao dui, nang goi',
    kxuong: 'khoi dong khop, xoay khop', kcobap: 'khoi dong co bap', ktim: 'khoi dong tim mach', warm: 'khoi dong',
    stretch: 'gian co, keo gian, thu gian', preshift: 'truoc ca lam, khoi dong truoc ca', midstretch: 'giua ca, gian co giua ca, moi vai',
    backcare: 'dau lung, cham soc lung, moi lung, cot song', dip: 'dip, chong tay sau, tay sau', crunch: 'gap bung, bung, cuon bung',
    sidelunge: 'lunge ngang, buoc ngang', hinge: 'gap hong, cui nguoi, ban le hong'
  };
  var HABIT_KW = {
    chao: 'chao hoi, loi chao, aisatsu, ohayo, cui chao', som: 'dung gio, di som, tre gio, den muon, dung hen, tre hen', memo: 'ghi chep, so tay, ghi lai, so memo',
    '5s': '5s, don dep, gon gang, ngan nap, sap xep, ve sinh', camon: 'cam on, biet on, arigato', xinloi: 'xin loi, nhan loi, sumimasen, lam sai, mac loi',
    loihua: 'loi hua, giu loi, hua voi ban than', '5phut': 'tan dung thoi gian, 5 phut, thoi gian cho, ranh', gopy: 'gop y, phe binh, bi la, bi mang, bi nhac',
    camxuc: 'cam xuc, buc tuc, nong gian, cang thang, stress, binh tinh, tap tho, lo lang, buon', vandong: 'van dong, tap the duc, the duc, chay bo, di bo',
    anuong: 'an uong, dinh duong, uong nuoc, an sang, an du', ngu: 'ngu som, thuc khuya, mat ngu, ngu du, di ngu', bot: 'bo thoi quen xau, choi game, luot dien thoai, tri hoan, an vat',
    chitieu: 'chi tieu, tiet kiem, tien, tai chinh, quan ly tien, ghi chi tieu', tiengnhat: 'noi tieng nhat, tieng nhat, giao tiep, ngai noi',
    quansat: 'quan sat, dat cau hoi, hoi, tinh y', viecko: 'viec kho, thu thach, xung phong, dam thu', horenso: 'horenso, ho ren so, bao cao, lien lac, ban bac, xac nhan',
    giup: 'giup do, ho tro, dong doi, lam viec nhom'
  };
  /* Từ chung của câu hỏi về luật (bỏ khi khớp nội dung luật, trừ khi chỉ có các từ này) */
  var LAW_FILL = ' quy dinh noi quy luat phap luat nhat ban o co duoc khong bi phat neu thi la gi sao ';
  /* Bài TC01 theo triệu chứng, bữa ăn, nghề (mở ?go=<mã bài>) */
  var BAI_KW = {
    y1: 'choang, ngat, chong mat, xiu, so cuu', y2: 'say nang, nong qua, soc nhiet, so cuu', y3: 'cam, cum, sot, om, benh, ho, so mui',
    y4: 'bong gan, tray xuoc, chan thuong, te nga, vet thuong, chay mau, trat chan, so cuu', y5: 'dau lung, dau co, moi vai, dau vai, nhuc moi',
    y6: 'bao om, xin nghi om, bi om, khong khoe, met', d1: 'an gi, an uong, bua an, dinh duong, thuc don', d2: 'bmi, can nang, beo, gay, uong nuoc, nang luong',
    d3: 'mon nhat, konbini, an o nhat, nau an', d4: 'mi goi, nuoc ngot, bo bua sang, nhin an', d5: 'ca dem, an theo ca, hop com, nang nong',
    d6: 'an toan thuc pham, dau bung, tu lanh, het han, ngo doc', n2: 'khoi dong truoc ca', n3: 'nang hang, be do, khieng, day hang',
    n4: 'dung lau, ngoi lau, moi tay, lam lap lai', n5: 'an toan lao dong, nguy hiem, tai nan', t1: 'test dinh duong, on thi gdtc, de thi the chat',
    t2: 'test suc khoe, on thi gdtc, de thi the chat', t3: 'test tong, on thi gdtc', t4: 'test suc manh', t5: 'test suc ben', r1: 'radio taiso, the duc buoi sang'
  };
  /* "hôm nay học gì", "mai học gì", "thứ 5 học gì", "tuần này học gì" → các ngày cần xem (giờ Việt Nam) */
  var DAYW = { hai: 0, ba: 1, tu: 2, nam: 3, sau: 4, bay: 5, '2': 0, '3': 1, '4': 2, '5': 3, '6': 4, '7': 5 };
  function dayQuery(qn) {
    var Wk = W.PSLichWeeks; if (!Wk) return null;
    var asks = /(^| )(hoc gi|hoc khong|co hoc|lich|hoc mon gi|hoc o dau|hoc phong nao|hoc may gio|hoc)( |$)/.test(qn);
    var today = Wk.today(), mon = Wk.windowFor(today).current, m, d = null, label = '';
    if (/(^| )hom nay( |$)/.test(qn)) { d = [today]; label = 'Hôm nay'; }
    else if (/(^| )(ngay mai|mai)( |$)/.test(qn)) { d = [Wk.addDays(today, 1)]; label = 'Ngày mai'; }
    else if (/(^| )(ngay kia|mot)( |$)/.test(qn)) { d = [Wk.addDays(today, 2)]; label = 'Ngày kia'; }
    else if ((m = /(^| )(?:thu|t) ?(hai|ba|tu|nam|sau|bay|[2-7])( |$)/.exec(qn)) || /(^| )(chu nhat|cn)( |$)/.test(qn)) {
      var x = Wk.addDays(mon, m ? DAYW[m[2]] : 6); if (x < today) x = Wk.addDays(x, 7); d = [x]; label = '';
    } else if (/(^| )tuan nay( |$)/.test(qn)) { d = []; for (var i = 0; i < 7; i++) { var y = Wk.addDays(mon, i); if (y >= today) d.push(y); } label = 'Tuần này'; }
    else if (/(^| )tuan (sau|toi)( |$)/.test(qn)) { d = []; for (var j = 7; j < 14; j++) d.push(Wk.addDays(mon, j)); label = 'Tuần sau'; }
    if (!d || (!asks && qn.split(' ').length > 3)) return null;
    return { dates: d, label: label };
  }
  function intentOf(qn) {
    if (GO_TRACUU.indexOf(qn) >= 0) return 'tracuu';
    if (/(^| )(xin nghi|xin phep|nghi hoc|di tre|den tre|den muon|di muon|vang mat|xin vang|nghi om|xin ve som|ve som|bao nghi)( |$)/.test(qn)) return 'leave';
    if (/(^| )(chua nop|con thieu|thieu bai|bai con do|chua lam|con no|chua xong|viec can lam|con bai nao|bai chua lam|chua hoan thanh)( |$)/.test(qn)) return 'todo';
    if (ODEN_Q.indexOf(qn) >= 0 || /(^| )(oden|hoi truong)( |$)/.test(qn) || /(^| )tht chia se/.test(qn)) return 'oden';
    if (/(^| )(kiem tra|lich thi|di thi|thi cuoi khoa|bai thi|kiem tra cuoi khoa)( |$)/.test(qn) || qn === 'thi' || qn === 'test') return 'test';
    if (/^(dong tac|cach tap|huong dan tap|bai tap)( |$)/.test(qn)) return 'ex';
    if (dayQuery(qn)) return 'day';
    return '';
  }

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
    /* PS1.4.15: thẻ Shin khớp theo tên, việc nhỏ, các bước và từ đồng nghĩa (HABIT_KW); chạm là mở thẳng Cách làm. */
    if (PS.routineOn()) {
      var lib = PS.routineLib(), had = {};
      IDX.habit.forEach(function (h) {
        had[h.id] = 1;
        a.push({ id: 'r-' + h.id, g: 'shin', t: lib[h.id] || h.t, s: 'Cách làm · ' + (h.act || h.s), ic: 'flame', go: { href: 'routine/index.html?how=' + encodeURIComponent(h.id) },
          kw: [h.t, h.s, HABIT_KW[h.id] || '', h.how].join(', '), w: 0.9 });
      });
      for (var k in lib) if (lib.hasOwnProperty(k) && !had[k]) a.push({ id: 'r-' + k, g: 'shin', t: lib[k], s: 'Thẻ thói quen · mở trong Shin Routine', ic: 'flame', go: { href: PS.routineURL(k, '') }, kw: 'the shin, thoi quen', w: 0.8 });
    }
    return a;
  }

  /* ---------------- tìm ---------------- */
  /* câu gửi sang tra cứu lịch: bỏ chữ đệm (lịch, lớp, buổi, học, dạy…) để "Lịch lớp E695", "lịch học hôm nay" vẫn khớp */
  var SCHED_FILL = ' lich hoc lop buoi cua tkb xem tim day thoi khoa bieu giao vien gv thay co toi minh em gi nao ';
  function schedQuery(q) {
    return String(q || '').split(/\s+/).filter(function (w) { var p = plain(w); return p && SCHED_FILL.indexOf(' ' + p + ' ') < 0; }).join(' ');
  }
  /* Động tác TC01: khớp tên, động tác con, từ đồng nghĩa. */
  function findEx(qn, intent) {
    var q = intent === 'ex' ? qn.replace(/^(dong tac|cach tap|huong dan tap|bai tap)( |$)/, '').replace(/^(cach |lam |tap )+/, '') : qn;
    if (!q) return intent === 'ex' ? IDX.ex.filter(function (e) { return e.yt && e.act; }).slice(0, 6) : [];
    return IDX.ex.map(function (e) {
      return { e: e, s: score(e._it || (e._it = { t: e.n, kw: [EX_KW[e.id] || (/^rt/.test(e.id) ? 'radio taiso, the duc buoi sang' : ''), e.sub].join(', '), s: e.bai }), q) };
    }).filter(function (r) { return r.s >= (intent === 'ex' ? 40 : 76); }).sort(function (a, b) { return b.s - a.s; })
      .slice(0, 4).map(function (r) { return r.e; });
  }
  /* Luật HP05: mọi từ (bỏ từ chung) phải có trong tiêu đề + lời giải thích; ưu tiên khớp ở tiêu đề. */
  function lawWords(x) { return x._w || (x._w = (' ' + plain(x.t || x.q) + ' ' + plain((x.p || []).join(' ') + ' ' + (x.a || '')) + ' ')); }
  function findLaw(qn) {
    qn = (' ' + qn + ' ').replace(/ ky tuc xa /g, ' ktx ').replace(/ can cuoc | the cu tru /g, ' the cu tru ').trim();
    var toks = qn.split(' '), keep = toks.filter(function (t) { return LAW_FILL.indexOf(' ' + t + ' ') < 0; });
    if (keep.length) toks = keep;
    if (!toks.some(function (t) { return t.length >= 3 || /\d/.test(t); })) return [];
    var phrase = ' ' + toks.join(' ');
    function sc(x) {
      var head = ' ' + plain(x.t || x.q) + ' ', all = lawWords(x), s = 0, inHead = 0;
      for (var i = 0; i < toks.length; i++) {
        if (head.indexOf(' ' + toks[i]) >= 0) { s += 2; inHead++; } else if (all.indexOf(' ' + toks[i]) >= 0) s += 1; else return 0;
      }
      /* cần trùng cả cụm, hoặc ít nhất một từ nằm ở tiêu đề / câu hỏi */
      if (all.indexOf(phrase) >= 0) s += 3; else if (!inHead) return 0;
      return s;
    }
    var seen = {};
    return IDX.law.filter(function (l) { return l.by === 'tan'; }).concat(IDX.qa).map(function (x) { return { x: x, s: sc(x) }; })
      .filter(function (r) { var k = plain(r.x.t || r.x.q); if (!r.s || seen[k]) return false; seen[k] = 1; return true; })
      .sort(function (a, b) { return b.s - a.s; }).slice(0, 4).map(function (r) { return r.x; });
  }
  function findBai(qn) {
    var q = qn.replace(/^(bai|bai hoc|huong dan|cach)( |$)/, '');
    if (!q) return [];
    return IDX.tcBai.map(function (b) { return { b: b, s: score(b._it || (b._it = { t: b.t, kw: BAI_KW[b.id] || '', s: b.sub }), q) }; })
      .filter(function (r) { return r.s >= 76; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 3).map(function (r) { return r.b; });
  }
  /* Câu tiếng Nhật (thẻ Shin, Radio Taiso): gõ romaji (ohayo, sumimasen), chữ Nhật, hoặc "… tiếng Nhật". */
  function findJp(q, qn) {
    var raw = String(q || '').replace(/\s+/g, ''), kana = /[\u3040-\u30ff\u4e00-\u9fff]/.test(raw);
    var ask = /(^| )(tieng nhat|nihongo|noi the nao|tieng nhat la gi)( |$)/.test(qn);
    var toks = qn.replace(/(^| )(tieng nhat|nihongo|noi the nao|la gi|cau|noi|the nao)(?= |$)/g, ' ').split(' ').filter(Boolean);
    return IDX.jp.filter(function (x) {
      if (kana) return x.j.replace(/\s+/g, '').indexOf(raw) >= 0 || x.r.indexOf(raw) >= 0;
      var r = ' ' + plain(x.r) + ' ', rc = r.replace(/ /g, ''), v = ' ' + plain(x.v) + ' ';
      if (!toks.length) return false;
      var romaji = toks.every(function (t) { return t.length >= 3 && (r.indexOf(' ' + t) >= 0 || rc.indexOf(t) >= 0); }) && toks.join('').length >= 5;
      return romaji || (ask && toks.every(function (t) { return v.indexOf(' ' + t) >= 0; }));
    }).slice(0, 4);
  }
  function find(q) {
    var qn = plain(q); if (!qn) return { items: [], lessons: [], topics: [], ex: [], law: [], intent: '' };
    var intent = intentOf(qn);
    var res = allItems().map(function (it) { return { it: it, s: score(it, qn) }; }).filter(function (r) { return r.s >= 25; })
      .sort(function (a, b) { return b.s - a.s; });
    /* bỏ mục chung chung khi đã có mục khớp rất rõ */
    if (res.length && res[0].s >= 80) res = res.filter(function (r) { return r.s >= 50; });
    /* ý định rõ (lịch theo ngày, xin nghỉ, việc còn dở): bỏ các mục khớp lỏng; xin nghỉ gợi thêm thẻ Shin Báo cáo */
    if (/^(day|leave|todo)$/.test(intent)) res = res.filter(function (r) { return r.s >= 76; });
    var items = res.slice(0, 10).map(function (r) { return r.it; });
    if (intent === 'leave') items = allItems().filter(function (it) { return it.id === 'r-horenso'; }).concat(items.filter(function (it) { return it.id !== 'r-horenso'; }));
    var lift = intent === 'tracuu' ? 'tracuu' : intent === 'oden' ? 'g-oden' : '';
    if (lift) items = allItems().filter(function (it) { return it.id === lift; }).concat(items.filter(function (it) { return it.id !== lift; }));
    var S = W.PSOfficialSchedule, lessons = [], topics = [], sq = schedQuery(q);
    try {
      if (S && intent === 'oden' && S.upcoming) lessons = S.upcoming('oden');
      else if (intent === 'day' || intent === 'leave' || intent === 'todo') lessons = [];
      else if (S && intent === 'test' && S.topics) topics = S.topics('kiem tra');
      else if (S && intent !== 'tracuu') {
        if (S.topics && intent !== 'ex') topics = S.topics(sq);
        var sp = plain(sq); /* từ quá ngắn ("ăn") khớp gần hết lịch: bỏ qua, trừ mã có số (E695, 5S) */
        if (!topics.length && S.find && (sp.length >= 3 || /\d/.test(sp) && sp.length >= 2)) lessons = S.find(sq);
        /* "động tác bóng chuyền": không có buổi ghi đủ cụm thì tìm theo phần sau "động tác" */
        var rest = intent === 'ex' ? plain(sq).replace(/^(dong tac|cach tap|huong dan tap|bai tap)( |$)/, '') : '';
        if (!lessons.length && rest.length >= 3) lessons = S.find(rest);
      }
    } catch (e) { lessons = []; topics = []; }
    var plainIntent = !intent || intent === 'ex';
    return { items: items, top: res.length ? res[0].s : 0, lessons: lessons, topics: topics, intent: intent, q: q, qn: qn,
      ex: plainIntent ? findEx(qn, intent) : [], bai: plainIntent ? findBai(qn) : [],
      law: intent ? [] : findLaw(qn), jp: intent ? [] : findJp(q, qn) };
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
  /* Chuyên đề (tìm lớp học bù) hoặc lịch kiểm tra: buổi đã xếp từ hôm nay + tuần dự kiến. */
  function topicsHTML(groups, q, test) {
    if (!groups.length) return '';
    var head = test ? 'Lịch kiểm tra' : 'Chuyên đề · tìm lớp học bù';
    return '<div class="srh-sec"><div class="srh-h"><b>' + head + '</b><small>' + groups.length + ' chuyên đề</small></div>' +
      groups.slice(0, 3).map(function (g) {
        var ss = g.sessions.slice(0, 4), pl = g.planned.slice(0, Math.max(2, 5 - ss.length));
        return '<div class="srh-tp"><b class="srh-tp__t">' + esc(g.title) + '</b><small class="srh-tp__p">' + esc(g.program || '') + '</small>' +
          ss.map(function (l) {
            return '<button type="button" class="srh-ls k-' + esc(l.kind) + '" data-srh="lesson" data-v="' + esc(l.id) + '"><span class="srh-ls__t"><b>' + esc(l.when) + '</b><small>' + (l.isToday ? 'Hôm nay' : 'Đã xếp lịch') + '</small></span>' +
              '<span class="srh-tx"><b>' + esc(l.className) + '</b><span>' + esc([l.teacherName, l.place].filter(Boolean).join(' · ')) + '</span></span>' + icon('next', 16) + '</button>';
          }).join('') + (g.sessions.length > ss.length ? '<p class="srh-more">+ ' + (g.sessions.length - ss.length) + ' buổi khác</p>' : '') +
          pl.map(function (p) {
            return '<div class="srh-plan"><span class="srh-ls__t"><b>Tuần ' + esc(p.label.replace(/\/\d{4}/g, '')) + '</b><small>Dự kiến' + (p.offset > 0 ? ' · ' + p.offset + ' tuần nữa' : '') + '</small></span>' +
              '<span class="srh-tx"><b>' + esc(p.className) + '</b><span>' + esc([p.teacherName, p.campus].filter(Boolean).join(' · ') || 'Chưa có giờ cụ thể') + '</span></span></div>';
          }).join('') + (g.planned.length > pl.length ? '<p class="srh-more">+ ' + (g.planned.length - pl.length) + ' lớp dự kiến khác</p>' : '') + '</div>';
      }).join('') + (groups.length > 3 ? '<p class="srh-more">+ ' + (groups.length - 3) + ' chuyên đề khác, gõ cụ thể hơn để thu hẹp.</p>' : '') +
      '<button type="button" class="srh-all" data-srh="sched" data-v="' + esc(test ? 'kiểm tra' : schedQuery(q)) + '">' + icon('calendar', 16) + 'Mở Tra cứu lịch học</button>' +
      '<p class="ps-small srh-tip">Lịch dự kiến có thể đổi. Hỏi thầy cô trước khi đến học bù hoặc dự kiểm tra.</p></div>';
  }
  function exHTML(list, bai) {
    if (!list.length && !(bai && bai.length)) return '';
    return '<div class="srh-sec"><div class="srh-h"><b>Huấn luyện thể chất · TC01</b></div>' + baiHTML(bai || []) + list.map(function (e) {
      var href = PS.url('tc01/index.html' + (e.act ? '?go=' + encodeURIComponent(e.act) + '&ex=' + encodeURIComponent(e.id) : ''));
      return '<div class="srh-ex"><a class="srh-ex__go" href="' + esc(href) + '"><span class="srh-ic" style="--sc:#348A5F">' + icon('dumbbell', 20) + '</span><span class="srh-tx"><small>' + esc(e.bai || 'Động tác') + '</small><b>' + esc(e.n) + '</b><span>' + esc(e.key || e.who) + '</span></span>' + icon('next', 16) + '</a>' +
        (e.yt ? '<a class="srh-btn" href="https://www.youtube.com/watch?v=' + esc(e.yt) + '" target="_blank" rel="noopener">' + PLAY + 'Xem video hướng dẫn</a>' : '') + '</div>';
    }).join('') + '</div>';
  }
  /* Luật HP05: hiện lời giải thích của chú Tanaka khi học viên đã/đang học ải đó; chưa tới thì chỉ hiện tên và ải sẽ học. */
  function tkReached(ai) {
    var st = PS.load('tk') || {}, done = st.done || {}, acts = IDX.aiActs || {};
    var any = function (n) { return (acts[n] || []).some(function (id) { return !!done[id]; }); };
    var all = function (n) { return (acts[n] || []).length && acts[n].every(function (id) { return !!done[id]; }); };
    return any(ai) || (ai > 1 ? all(ai - 1) : !!(done.s1 || done.s2));
  }
  function lawHTML(list) {
    if (!list.length) return '';
    return '<div class="srh-sec"><div class="srh-h"><b>Quy định ở Nhật · HP05 Du Ký</b></div>' + list.map(function (x, i) {
      var open = tkReached(x.ai), where = 'Ải ' + x.ai + (IDX.ais[x.ai] ? ' · ' + IDX.ais[x.ai] : '');
      var title = x.t || x.q;
      if (!open) return '<div class="srh-law is-lock"><b>' + esc(title) + '</b><span>' + icon('lock', 14) + 'Chú Tanaka giải thích ở ' + esc(where) + '. Học tới đó để mở.</span>' +
        '<a class="srh-btn" href="' + esc(PS.url('tk/index.html')) + '">Mở Nhật Bản Du Ký</a></div>';
      var body = x.p ? x.p.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') : '<p>' + esc(x.a) + '</p>';
      return '<details class="srh-law"' + (i === 0 ? ' open' : '') + '><summary>' + esc(title) + '</summary><small class="srh-law__by">Chú Tanaka giải thích</small>' + body +
        ((x.src || x.s) ? '<small class="srh-law__src">' + esc(x.src || x.s) + '</small>' : '') +
        '<a class="srh-btn" href="' + esc(PS.url('tk/index.html' + (x.act ? '?go=' + encodeURIComponent(x.act) : ''))) + '">' + icon('scroll', 15) + (x.act ? 'Học lại chặng này' : 'Mở Nhật Bản Du Ký') + '</a></details>';
    }).join('') + '</div>';
  }
  /* ---- PS1.4.15b · lịch của lớp mình theo ngày ---- */
  var WDN = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'];
  function mineAll() { var S = W.PSOfficialSchedule; try { return S && S.mine ? S.mine() : []; } catch (e) { return []; } }
  function dmy(d) { return d.slice(8, 10) + '/' + d.slice(5, 7); }
  function dayName(d) { return WDN[(new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7]; }
  function lessonBtn(l, sub) {
    return '<button type="button" class="srh-ls k-' + esc(l.kind) + (l.past ? ' is-past' : '') + '" data-srh="lesson" data-v="' + esc(l.id) + '"><span class="srh-ls__t"><b>' + esc(sub || l.when) + '</b><small>' + esc(l.kindLabel) + (l.period ? ' · Tiết ' + esc(l.period) : '') + '</small></span>' +
      '<span class="srh-tx"><b>' + esc(l.title) + '</b><span>' + esc([l.teacherName, l.place].filter(Boolean).join(' · ')) + '</span></span>' + icon('next', 16) + '</button>';
  }
  function dayHTML(qn) {
    var dq = dayQuery(qn), p = PS.profile(); if (!dq) return '';
    var all = mineAll(), S = W.PSOfficialSchedule, out = '';
    var head = dq.label ? dq.label + (dq.dates.length === 1 ? ' · ' + dayName(dq.dates[0]) + ' ' + dmy(dq.dates[0]) : '') : dayName(dq.dates[0]) + ' ' + dmy(dq.dates[0]);
    dq.dates.forEach(function (d) {
      var ls = all.filter(function (l) { return l.date === d; });
      if (!ls.length) return;
      out += (dq.dates.length > 1 ? '<p class="srh-day">' + esc(dayName(d) + ' · ' + dmy(d)) + '</p>' : '') +
        ls.map(function (l) { return lessonBtn(l, l.time ? l.time.split(' – ')[0] : l.when); }).join('');
    });
    var known = all.some(function (l) { return l.date >= dq.dates[0]; }) || (S && S.ready && S.ready());
    if (!out) out = '<p class="srh-empty">' + (all.length || known ? 'Lớp ' + esc(p.cls || 'của bạn') + ' không có buổi học ' + (dq.dates.length > 1 ? 'nào trong khoảng này' : 'ngày này') + ' trong lịch đã phát hành.' : 'Đang tải lịch…') + '</p>';
    return '<div class="srh-sec"><div class="srh-h"><b>Lịch lớp bạn · ' + esc(head) + '</b><small>' + esc([p.cls, p.clsKtn].filter(Boolean).join(', ')) + '</small></div>' + out +
      '<button type="button" class="srh-all" data-srh="mine">' + icon('calendar', 16) + 'Mở Lịch của tôi</button></div>';
  }
  /* ---- xin nghỉ, đến trễ: buổi gần nhất của lớp, thầy cô dạy, mẫu tin Hō-Ren-Sō ---- */
  function teacherEmail(name) {
    var n = plain(bareName(name)); if (!n) return null;
    var t = PS.teachers().filter(function (x) { var c = plain(bareName(x[0])); return c && (n.indexOf(c) >= 0 || c.indexOf(n) >= 0); })[0];
    return t ? t[1] : '';
  }
  function leaveHTML(qn) {
    var p = PS.profile(), late = /(di tre|den tre|den muon|di muon)/.test(qn), early = /ve som/.test(qn), sick = /(om|benh|khong khoe|met)/.test(qn);
    var now = mineAll().filter(function (l) { return !l.ended; });
    var l = now[0];
    var who = l ? (/^\s*thầy/i.test(l.teacherName) ? 'thầy' : 'cô') : 'thầy cô';
    var tname = l && l.teacherName && l.teacherName !== 'Chưa cập nhật' ? l.teacherName.replace(/^\s*(thầy|cô)\s+/i, '') : '';
    var act = late ? 'đến trễ' : early ? 'về sớm' : 'nghỉ';
    var msg = 'Em chào ' + who + (tname ? ' ' + tname : '') + '. Em là ' + (p.name || '[họ tên]') + ', lớp ' + (p.cls || '[lớp]') + '. ' +
      'Em xin phép ' + act + (l ? ' buổi “' + l.title + '” ' + dayName(l.date).toLowerCase() + ' ' + dmy(l.date) + ' (tiết ' + l.period + ')' : ' buổi học [ngày, tiết]') +
      ' vì ' + (sick ? 'em bị [triệu chứng]' : '[lý do]') + '. ' + (late ? 'Em dự kiến đến lớp lúc [giờ].' : 'Em sẽ xem lại bài và hỏi ' + who + ' về buổi học bù.') + ' Em cảm ơn ' + who + ' ạ.';
    var mail = l ? teacherEmail(l.teacherName) : '';
    LEAVE = msg;
    return '<div class="srh-sec"><div class="srh-h"><b>Xin phép ' + act + '</b></div>' +
      (l ? lessonBtn(l) : '<p class="srh-empty">Chưa thấy buổi học sắp tới của lớp ' + esc(p.cls || 'bạn') + ' trong lịch đã phát hành.</p>') +
      '<div class="srh-msg"><small>Mẫu tin nhắn · sửa phần trong [ ] trước khi gửi</small><p>' + esc(msg) + '</p><div class="srh-acts srh-acts--msg">' +
      '<button type="button" class="srh-btn srh-btn--go" data-srh="copyleave">' + icon('edit', 15) + 'Chép tin nhắn</button>' +
      (mail ? '<a class="srh-btn" href="mailto:' + esc(mail) + '?subject=' + encodeURIComponent('Xin phép ' + act + ' · ' + (p.cls || '')) + '&body=' + encodeURIComponent(msg) + '">' + icon('send', 15) + 'Gửi email</a>' : '') +
      '</div></div><p class="ps-small srh-tip">Báo càng sớm càng tốt, trước giờ học. Nhắn qua Teams hoặc gọi điện nếu gấp. Sau đó tìm lớp học bù: gõ tên chuyên đề.</p></div>';
  }
  /* ---- việc còn dở: khóa học, bài thu hoạch ODEN, hồ sơ chưa gửi ---- */
  function todoHTML() {
    var rows = [], lastSum = 0;
    PS.modules().forEach(function (m) {
      if (m.state !== 'ready' || m.kind === 'routine') return;
      var s = PS.summary(m.id) || {};
      if (s.last > lastSum) lastSum = s.last;
      if (!PS.isUnlocked(m.id)) return;
      if (s.total && s.done < s.total) rows.push({ t: m.code + ' · ' + m.title, s: (s.done || 0) + '/' + s.total + ' hoạt động · còn ' + (s.total - s.done), go: 'mod', v: m.id, ic: m.icon, c: m.color });
    });
    var od = PS.load('oden') || {}, hist = od.history || [];
    if (od.pending) rows.unshift({ t: 'Bài thu hoạch chưa gửi được', s: 'Mở lại và bấm Thử gửi lại', go: 'href', v: 'oden/index.html', ic: 'send', c: '#B5402F' });
    else if (od.draft && JSON.stringify(od.draft).length > 200) rows.push({ t: 'Bài thu hoạch đang viết dở', s: 'Viết tiếp và gửi cho thầy cô', go: 'href', v: 'oden/index.html', ic: 'send', c: '#347858' });
    var Wk = W.PSLichWeeks, today = Wk ? Wk.today() : '', sentDays = {};
    hist.forEach(function (e) { if (e.day) sentDays[e.day] = 1; });
    mineAll().filter(function (l) { return l.kind === 'oden' && l.date <= today && !sentDays[l.date]; }).forEach(function (l) {
      rows.unshift({ t: 'Chưa nộp bài thu hoạch ODEN ' + dmy(l.date), s: l.title, go: 'href', v: 'oden/index.html', ic: 'send', c: '#2F6FD0' });
    });
    var lr = PS.prefs().lastReport || 0;
    if (lastSum && lastSum > lr) rows.push({ t: lr ? 'Có bài làm mới chưa gửi thầy cô' : 'Chưa gửi hồ sơ cho thầy cô lần nào', s: lr ? 'Gửi lần trước: ' + PS.fmtDate(lr).slice(0, 5) : 'Gửi bài làm các khóa và Shin Routine', go: 'act', v: 'hsSend', ic: 'send', c: '#1F5FCB' });
    TODO = rows;
    return '<div class="srh-sec"><div class="srh-h"><b>Việc còn dở</b><small>' + (rows.length ? rows.length + ' việc' : '') + '</small></div>' +
      (rows.length ? rows.map(function (r, i) {
        return '<button type="button" class="srh-it" data-srh="todo" data-i="' + i + '"><span class="srh-ic" style="--sc:' + esc(r.c) + '">' + icon(r.ic || 'check', 20) + '</span><span class="srh-tx"><b>' + esc(r.t) + '</b><span>' + esc(r.s) + '</span></span>' + icon('next', 16) + '</button>';
      }).join('') : '<p class="srh-empty">Bạn đã làm xong hết các khóa đang mở và đã gửi hồ sơ. Giỏi lắm!</p>') + '</div>';
  }
  function baiHTML(list) {
    return list.map(function (b) {
      return '<div class="srh-ex"><a class="srh-ex__go" href="' + esc(PS.url('tc01/index.html?go=' + encodeURIComponent(b.id))) + '"><span class="srh-ic" style="--sc:#348A5F">' + icon('book', 20) + '</span><span class="srh-tx"><small>Bài TC01</small><b>' + esc(b.t) + '</b><span>' + esc(b.sub) + '</span></span>' + icon('next', 16) + '</a></div>';
    }).join('');
  }
  function jpHTML(list) {
    if (!list.length) return '';
    return '<div class="srh-sec"><div class="srh-h"><b>Câu tiếng Nhật</b></div>' + list.map(function (x) {
      var href = x.h ? 'routine/index.html?how=' + encodeURIComponent(x.h) : 'tc01/index.html?go=' + encodeURIComponent(x.act || 'r1') + '&ex=' + encodeURIComponent(x.ex);
      return '<a class="srh-jp" href="' + esc(PS.url(href)) + '"><b lang="ja">' + esc(x.j) + '</b><span>' + esc(x.r) + '</span><small>' + esc(x.v) + '</small></a>';
    }).join('') + '</div>';
  }
  var LAST = [], AUTO = null, LEAVE = '', TODO = [];
  var PLAY = '<svg class="ps-ic" width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>';
  function draw() {
    var box = OV && OV.querySelector('#srhRes'); if (!box) return;
    var q = Q.trim();
    clearTimeout(AUTO);
    if (!q) { box.innerHTML = emptyHTML(); LAST = []; return; }
    var r = find(q); LAST = r.items;
    var items = r.items.length ? '<div class="srh-sec">' + r.items.map(itemHTML).join('') + '</div>' : '';
    var lessons = r.intent === 'oden' && !r.lessons.length ? '<div class="srh-sec"><div class="srh-h"><b>Buổi học trong lịch</b></div><p class="ps-small">Chưa có buổi ODEN · THT nào sắp tới trong lịch đã phát hành.</p></div>' : lessonsHTML(r.lessons, r.intent === 'oden' ? 'ODEN' : q);
    var extra = exHTML(r.ex, r.bai) + jpHTML(r.jp) + lawHTML(r.law);
    var none = !r.items.length && !r.lessons.length && !r.topics.length && !extra && !/^(day|leave|todo)$/.test(r.intent) ? '<div class="srh-none"><b>Chưa tìm thấy “' + esc(q) + '”</b><p>Thử từ khác ngắn hơn, ví dụ: lịch, nộp bài, đổi lớp, CD01.</p>' +
      '<div class="srh-chips">' + suggestions().map(function (x) { return chip(x); }).join('') + '</div></div>' : '';
    var html;
    if (r.intent === 'tracuu') html = '<p class="srh-auto">' + icon('calendar', 16) + 'Đang mở Tra cứu lịch học…</p>' + items;
    else if (r.intent === 'day') html = dayHTML(r.qn) + items;
    else if (r.intent === 'leave') html = leaveHTML(r.qn) + items;
    else if (r.intent === 'todo') html = todoHTML() + items;
    else if (r.intent === 'oden') html = lessons + items;
    /* chuyên đề: 90% là tìm lớp học bù → ra trước, trừ khi gõ đúng tên một tính năng */
    else if (r.topics.length && (r.intent === 'test' || r.top < 96)) html = topicsHTML(r.topics, q, r.intent === 'test') + extra + items;
    else {
      /* Lịch học ra trước khi khớp lớp/ngày, khi tìm động tác hay quy định (PS1.4.15), hoặc không có mục nào khác */
      var lessonsFirst = r.lessons.length && (!r.items.length || r.intent === 'ex' || r.law.length || r.ex.length ||
        /\d/.test(q) && r.items[0].g !== 'course');
      var mid = extra && r.top < 80 ? extra + items : items + extra; /* động tác, quy định khớp rõ thì ra trước các mục chung */
      html = r.topics.length ? items + topicsHTML(r.topics, q, false) + extra :
        lessonsFirst ? lessons + mid : r.top >= 96 ? items + lessons + extra : lessons + mid;
    }
    /* thầy cô chép liên kết của kết quả này để gửi lớp (mở index.html?q=…) */
    var share = none ? '' : '<button type="button" class="srh-share" data-srh="share">' + icon('send', 14) + 'Chép liên kết kết quả này để gửi lớp</button>';
    box.innerHTML = html + none + share;
    /* "học bù", "tìm lớp": dừng gõ một chút là mở thẳng Tra cứu */
    if (r.intent === 'tracuu') AUTO = setTimeout(function () { if (Q.trim() === q) run({ sched: '', mode: 'search' }, q); }, 900);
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
      else if (a === 'copyleave') copy(LEAVE, 'Đã chép tin nhắn. Mở Teams hoặc Zalo, dán và sửa phần trong [ ] rồi gửi.');
      else if (a === 'share') copy(location.href.split(/[?#]/)[0] + '?q=' + encodeURIComponent(Q.trim()), 'Đã chép liên kết. Học viên mở là thấy ngay kết quả này.');
      else if (a === 'mine') run({ sched: '', mode: 'mine' });
      else if (a === 'todo') { var t = TODO[+b.getAttribute('data-i')]; if (t) run(t.go === 'mod' ? { mod: t.v } : t.go === 'act' ? { act: t.v } : { href: t.v }); }
    });
    setQ(q || '', !q);
    if (W.PSSheetPush) W.PSSheetPush();
    var S = W.PSOfficialSchedule;
    if (S && S.load) { try { var p = S.load(); if (p && p.then) p.then(function () { draw(); }, function () {}); } catch (e) {} }
  }
  function copy(v, msg) {
    function ok() { PS.toast(msg ? esc(msg) : 'Đã chép <b>' + esc(v) + '</b>'); }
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
