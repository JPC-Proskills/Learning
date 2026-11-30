/* =========================================================
   PROSKILLS · BÀI THU HOẠCH ODEN · BẢN PDF (oden/pdf.js, PS1.4.12)
   Dựng từng trang A4 trên canvas (phông của trang, nên tiếng Việt, tiếng Nhật hiện đúng),
   rồi ghép các ảnh trang thành tệp PDF ngay trên máy. Không cần mạng, không cần thư viện ngoài.
   Chữ trong PDF là ảnh: đủ để đọc, in và lưu làm bản sao; không chọn chép chữ được.
   ODENPdf.build(entry) → Uint8Array · ODENPdf.fileName(entry) · ODENPdf.preload()
   entry = { p: payload đã gửi, id, day, at (lúc Teacher Hub nhận, ms) }
   ========================================================= */
(function (W, D) {
  'use strict';
  var PW = 1240, PH = 1754;            /* A4 ở 150 dpi */
  var ML = 112, MR = 112, MT = 150, MB = 150;
  var CW = PW - ML - MR;
  var F = '"Be Vietnam Pro", "Noto Sans", "Segoe UI", Roboto, Arial, sans-serif';
  var FH = 'Nunito, ' + F;
  var INK = '#23252B', INK2 = '#565A66', MUTED = '#7D7F88', LINE = '#E3DED1', C = '#347858', CD = '#22553D', CT = '#E9F3ED';
  var DAYS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dmy(t) { var d = new Date(t); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear(); }
  function hm(t) { var d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function stamp(t) { return t ? hm(t) + ' · ' + dmy(t) : '—'; }
  function isoDay(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], m[2] - 1, +m[3]) : null; }
  function dayText(s) { var d = isoDay(s); return d ? DAYS[d.getDay()] + ', ' + dmy(d) : (s || '—'); }
  function dur(sec) {
    var m = Math.round((Number(sec) || 0) / 60);
    if (m < 1) return 'dưới 1 phút';
    return m >= 60 ? Math.floor(m / 60) + ' giờ ' + pad(m % 60) + ' phút' : m + ' phút';
  }
  var wordRe;
  try { wordRe = new RegExp('[\\p{L}\\p{N}]', 'u'); } catch (e) { wordRe = /[0-9A-Za-zÀ-ɏ぀-鿿]/; }
  function words(t) { return String(t || '').trim().split(/\s+/).filter(function (w) { return wordRe.test(w); }).length; }
  function code(id) { return String(id || '').slice(0, 8); }

  /* bỏ dấu, giữ chữ hoa: "Nguyễn Văn Á" → "Nguyen_Van_A" */
  function slug(s) {
    s = String(s || '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
    if (s.normalize) s = s.normalize('NFD').replace(/[̀-ͯ]/g, '');
    return s.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60) || 'Hoc_vien';
  }
  /* ODEN_2026-11-30_Nguyen_Van_A.pdf: ngày học trước (năm-tháng-ngày) để tệp tự xếp theo thứ tự buổi */
  function fileName(e) {
    var p = e.p || {};
    return 'ODEN_' + (p.odenDate || e.day || 'bai') + '_' + slug(p.student && p.student.name) + '.pdf';
  }

  /* ---------- đo và ngắt dòng ---------- */
  var mctx = null;
  function ctx2() { if (!mctx) mctx = D.createElement('canvas').getContext('2d'); return mctx; }
  function wrap(text, font, maxW) {
    var c = ctx2(), out = [];
    c.font = font;
    function fits(s) { return c.measureText(s).width <= maxW; }
    String(text == null ? '' : text).replace(/\r\n?/g, '\n').split('\n').forEach(function (para) {
      var line = '';
      if (!para.trim()) { out.push(''); return; }
      para.split(/( +)/).forEach(function (w) {
        if (!w) return;
        var space = /^ +$/.test(w);
        if (space && !line) return;                       /* không để khoảng trắng đầu dòng */
        if (fits(line + w)) { line += w; return; }
        if (space) { out.push(line); line = ''; return; }
        if (line) out.push(line.replace(/ +$/, ''));
        line = '';
        for (var i = 0; i < w.length; i++) {              /* từ dài hơn cả dòng: cắt theo chữ */
          if (line && !fits(line + w.charAt(i))) { out.push(line); line = ''; }
          line += w.charAt(i);
        }
      });
      out.push(line.replace(/ +$/, ''));
    });
    return out;
  }

  /* ---------- dàn trang: tạo danh sách lệnh vẽ cho từng trang ---------- */
  function layout(e) {
    var p = e.p || {}, st = p.student || {}, tm = p.timing || {};
    var pages = [], ops = null, y = 0;
    function page() { ops = []; pages.push(ops); y = MT; }
    function room(h) { if (y + h > PH - MB) { page(); return true; } return false; }
    function text(x, yy, s, font, col, align) { ops.push({ t: 'x', x: x, y: yy, s: s, f: font, c: col, a: align }); }
    function rect(x, yy, w, h, col, r, stroke) { ops.push({ t: 'r', x: x, y: yy, w: w, h: h, c: col, r: r || 0, s: stroke }); }
    /* đoạn chữ nhiều dòng, sang trang khi hết chỗ */
    function para(s, font, lh, col, x, w) {
      wrap(s, font, w).forEach(function (ln) {
        room(lh);
        if (ln) text(x, y + lh * 0.74, ln, font, col);
        y += lh;
      });
    }

    page();
    /* tiêu đề */
    text(ML, y + 20, 'PROSKILLS · ODEN', '700 22px ' + F, C);
    text(ML, y + 82, 'Bài thu hoạch ODEN', '900 54px ' + FH, INK);
    text(ML, y + 128, 'Ngày học: ' + dayText(p.odenDate), '600 27px ' + F, INK2);
    y += 168;

    /* khung thông tin */
    var rows = [
      [['Họ và tên', st.name], ['Mã số học viên', st.sid]],
      [['Lớp tiếng Nhật', st.cls], ['Lớp kỹ năng nghề', st.clsKtn || '—']],
      [['Tên chủ đề (hoặc số buổi học)', p.topic || '—']],
      [['Nộp lúc', e.at ? stamp(e.at) : 'Chưa có xác nhận'], ['Mã nhận bài', e.id ? code(e.id) : '—']],
      [['Thời gian làm bài', dur(tm.activeSeconds) + ' (mở bài ' + dur(tm.totalSeconds) + ')'], ['Tải bản PDF lúc', stamp(Date.now())]]
    ];
    var pad0 = 30, colW = (CW - pad0 * 2 - 40) / 2, lab = '500 21px ' + F, val = '600 26px ' + F, top = y, inner = [];
    var yy = top + pad0;
    rows.forEach(function (r, ri) {
      var h = 0, w = r.length === 1 ? CW - pad0 * 2 : colW;
      r.forEach(function (cell, ci) {
        var lines = wrap(cell[1] || '—', val, w), x = ML + pad0 + ci * (colW + 40);
        inner.push({ t: 'x', x: x, y: yy + 22, s: cell[0], f: lab, c: MUTED });
        lines.forEach(function (ln, li) { inner.push({ t: 'x', x: x, y: yy + 62 + li * 36, s: ln, f: val, c: INK }); });
        h = Math.max(h, 40 + lines.length * 36);
      });
      yy += h + (ri < rows.length - 1 ? 22 : 0);
    });
    var boxH = yy - top + pad0 - 8;
    rect(ML, top, CW, boxH, '#FBFAF6', 22, LINE);
    inner.forEach(function (o) { ops.push(o); });
    y = top + boxH + 50;

    /* ba câu */
    (p.responses || []).forEach(function (r, i) {
      var n = words(r.answer);
      room(64 + 40 * 2);
      rect(ML, y, 250, 46, C, 23);
      text(ML + 22, y + 32, 'Câu ' + (i + 1) + ' · ' + n + ' từ', '800 24px ' + FH, '#FFFFFF');
      y += 66;
      para(r.question, '700 27px ' + F, 40, CD, ML, CW);
      y += 12;
      para(r.answer, '400 26px ' + F, 42, INK, ML, CW);
      y += 46;
    });

    room(80);
    rect(ML, y, CW, 2, LINE);
    y += 20;
    para('Bản sao do học viên tải từ Proskills để lưu. Bài chính thức là bài Teacher Hub đã nhận' + (e.id ? ' (mã nhận bài ' + code(e.id) + ').' : '.'), '400 21px ' + F, 32, MUTED, ML, CW);

    /* đầu trang và chân trang */
    var head = (st.name || '') + ' · ' + (st.sid || '') + ' · ODEN ' + (isoDay(p.odenDate) ? dmy(isoDay(p.odenDate)) : '');
    pages.forEach(function (o, k) {
      o.unshift({ t: 'r', x: ML, y: 96, w: CW, h: 2, c: LINE });
      o.unshift({ t: 'x', x: PW - MR, y: 78, s: head, f: '500 20px ' + F, c: MUTED, a: 'right' });
      o.unshift({ t: 'x', x: ML, y: 78, s: 'Bài thu hoạch ODEN', f: '800 20px ' + FH, c: C });
      o.push({ t: 'r', x: ML, y: PH - 104, w: CW, h: 2, c: LINE });
      o.push({ t: 'x', x: ML, y: PH - 66, s: 'Tải về lúc ' + stamp(Date.now()), f: '400 20px ' + F, c: MUTED });
      o.push({ t: 'x', x: PW - MR, y: PH - 66, s: 'Trang ' + (k + 1) + '/' + pages.length, f: '600 20px ' + F, c: MUTED, a: 'right' });
    });
    return pages;
  }

  function roundRect(c, x, y, w, h, r) {
    r = Math.min(r, h / 2, w / 2);
    c.beginPath();
    c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.arcTo(x + w, y, x + w, y + r, r);
    c.lineTo(x + w, y + h - r); c.arcTo(x + w, y + h, x + w - r, y + h, r);
    c.lineTo(x + r, y + h); c.arcTo(x, y + h, x, y + h - r, r);
    c.lineTo(x, y + r); c.arcTo(x, y, x + r, y, r);
    c.closePath();
  }
  function paint(ops) {
    var cv = D.createElement('canvas'); cv.width = PW; cv.height = PH;
    var c = cv.getContext('2d');
    c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, PW, PH);
    c.textBaseline = 'alphabetic';
    ops.forEach(function (o) {
      if (o.t === 'r') {
        roundRect(c, o.x, o.y, o.w, o.h, o.r);
        c.fillStyle = o.c; c.fill();
        if (o.s) { c.strokeStyle = o.s; c.lineWidth = 2; c.stroke(); }
      } else {
        c.font = o.f; c.fillStyle = o.c; c.textAlign = o.a || 'left';
        c.fillText(o.s, o.x, o.y);
      }
    });
    var url = cv.toDataURL('image/jpeg', 0.8);
    cv.width = cv.height = 0;
    return W.atob(url.slice(url.indexOf(',') + 1));
  }

  /* ---------- ghép PDF 1.4: mỗi trang một ảnh JPEG phủ kín khổ A4 ---------- */
  function utf16hex(s) {
    var h = 'FEFF';
    for (var i = 0; i < s.length; i++) h += ('000' + s.charCodeAt(i).toString(16)).slice(-4).toUpperCase();
    return '<' + h + '>';
  }
  function pdf(jpegs, title) {
    var out = '%PDF-1.4\n%âãÏÓ\n', offs = [], n = 3 + jpegs.length * 3;
    function obj(i, body) { offs[i] = out.length; out += i + ' 0 obj\n' + body + '\nendobj\n'; }
    var kids = jpegs.map(function (j, k) { return (4 + k * 3) + ' 0 R'; }).join(' ');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Kids [' + kids + '] /Count ' + jpegs.length + ' >>');
    obj(3, '<< /Title ' + utf16hex(title) + ' /Producer (Proskills) /CreationDate (D:' + new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14) + 'Z) >>');
    jpegs.forEach(function (j, k) {
      var pg = 4 + k * 3, cs = pg + 1, im = pg + 2;
      var stream = 'q 595.28 0 0 841.89 0 0 cm /Im' + k + ' Do Q';
      obj(pg, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im' + k + ' ' + im + ' 0 R >> >> /Contents ' + cs + ' 0 R >>');
      obj(cs, '<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream');
      obj(im, '<< /Type /XObject /Subtype /Image /Width ' + PW + ' /Height ' + PH + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + j.length + ' >>\nstream\n' + j + '\nendstream');
    });
    var x = out.length;
    out += 'xref\n0 ' + (n + 1) + '\n0000000000 65535 f \n';
    for (var i = 1; i <= n; i++) out += ('000000000' + offs[i]).slice(-10) + ' 00000 n \n';
    out += 'trailer\n<< /Size ' + (n + 1) + ' /Root 1 0 R /Info 3 0 R >>\nstartxref\n' + x + '\n%%EOF\n';
    var bytes = new Uint8Array(out.length);
    for (var b = 0; b < out.length; b++) bytes[b] = out.charCodeAt(b) & 255;
    return bytes;
  }

  function build(e) {
    var p = e.p || {};
    var jpegs = layout(e).map(paint);
    return pdf(jpegs, 'Bài thu hoạch ODEN · ' + ((p.student && p.student.name) || '') + ' · ' + (p.odenDate || ''));
  }

  /* nạp sẵn phông (kèm bảng chữ tiếng Việt) để lúc bấm tải là vẽ ngay, giữ thao tác tải trong cùng lần chạm */
  function preload() {
    if (!D.fonts || !D.fonts.load) return;
    var s = 'Aăâđêôơư Ạỹ';
    ['400 26px "Be Vietnam Pro"', '500 26px "Be Vietnam Pro"', '600 26px "Be Vietnam Pro"', '700 26px "Be Vietnam Pro"', '800 26px Nunito', '900 54px Nunito']
      .forEach(function (f) { try { D.fonts.load(f, s)['catch'](function () {}); } catch (err) {} });
  }

  W.ODENPdf = { build: build, fileName: fileName, preload: preload, dur: dur, dayText: dayText, stamp: stamp, code: code, words: words };
})(window, document);
