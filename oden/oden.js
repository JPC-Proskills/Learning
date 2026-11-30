(function (W, D) {
  'use strict';
  var PS = W.PS;
  var ID = 'oden';
  var ENDPOINT = W.PS_CONFIG.SCHEDULE_ORIGIN + '/teacher/api/oden/submit';
  var names = ['name', 'sid', 'cls', 'clsKtn', 'odenDate', 'topic',
    'question1', 'answer1', 'question2', 'answer2', 'question3', 'answer3'];
  /* PS1.4.12: họ tên, mã học viên, lớp tiếng Nhật chỉ lấy từ hồ sơ (Cài đặt › Thông tin của bạn), học viên không sửa trong bài.
     Lớp kỹ năng nghề và tên chủ đề không bắt buộc. */
  var LOCKED = ['name', 'sid', 'cls'];
  var OPTIONAL = ['clsKtn', 'topic'];
  var KEEP = 30; /* số bài đã nộp giữ đủ nội dung trên máy; bài cũ hơn chỉ giữ ngày, giờ, mã nhận */
  var form = D.getElementById('oden-form');
  var fields = D.getElementById('oden-fields');
  var submit = D.getElementById('oden-submit');
  var newButton = D.getElementById('oden-new');
  var downloadButton = D.getElementById('oden-download');
  var status = D.getElementById('oden-status');
  var backup = D.getElementById('oden-backup');
  var eligibility = D.getElementById('oden-eligibility');
  var saved = D.getElementById('oden-saved');
  var lockNote = D.getElementById('oden-lock');
  var histBox = D.getElementById('oden-history');
  var histList = D.getElementById('oden-hist-list');
  var view = D.getElementById('oden-view');
  var viewBody = D.getElementById('oden-view-body');
  var viewClose = D.getElementById('oden-view-x');
  var Pdf = W.ODENPdf;
  var esc = PS.esc;
  var profile = PS.profile();
  var profileKey = JSON.stringify(profile);
  var owner = String(profile.created) + '/' + profile.sid;
  var previous = PS.load(ID);
  var state = previous && previous.owner === owner ? previous : { owner: owner };
  /* Đổi hồ sơ (ví dụ sửa mã học viên) thì bắt đầu bài mới, nhưng giữ danh sách bài đã nộp và các ngày đã nộp. */
  if (previous && state !== previous) {
    if (previous.history) state.history = previous.history;
    if (previous.submittedDays) state.submittedDays = previous.submittedDays;
  }
  var savedAt = previous ? previous.savedAt : null;
  var base = { name: profile.name, sid: profile.sid, cls: profile.cls, clsKtn: profile.clsKtn };
  var loaded = state.draft || base;
  var locked0 = !!(state.pending || state.receipt);
  /* PS1.4.9: lớp kỹ năng nghề theo hồ sơ hiện tại khi mở lại bản nháp; giữ ô học viên đã tự sửa khác hồ sơ lúc lưu.
     Bài đang gửi hoặc đã nộp giữ nguyên. */
  if (state.draft && !locked0) {
    var was = state.base;
    loaded = JSON.parse(JSON.stringify(state.draft));
    var nowKtn = base.clsKtn || '';
    if (was ? (!loaded.clsKtn || loaded.clsKtn === (was.clsKtn || '')) : nowKtn) loaded.clsKtn = nowKtn;
  }
  if (!locked0) LOCKED.forEach(function (key) { loaded[key] = base[key] || ''; });
  var sending = false, stale = false, touched = !!state.draft;
  var total = Number(state.total) || 0, active = Number(state.active) || 0;
  var timeout = 30000;
  var lastTick = now(), lastAction = lastTick - timeout, visible = !D.hidden;
  var wordPattern;
  try { wordPattern = new RegExp('[\\p{L}\\p{N}]', 'u'); }
  catch (error) { wordPattern = /[0-9A-Za-zÀ-ɏ぀-鿿]/; }

  names.forEach(function (name) { form.elements[name].value = loaded[name] || ''; });
  migrate();

  function now() {
    return W.performance && W.performance.now ? W.performance.now() : Date.now();
  }

  function count(text) {
    return text.trim().split(/\s+/).filter(function (part) { return wordPattern.test(part); }).length;
  }

  function dayKey(sid, day) { return String(sid || '').trim().toLowerCase() + '/' + day; }
  function dmy(iso) { return String(iso || '').split('-').reverse().join('/'); }

  function tick() {
    var time = now();
    if (!state.pending && !state.receipt) {
      total += Math.max(0, time - lastTick);
      if (visible) active += Math.max(0, Math.min(time, lastAction + timeout) - lastTick);
    }
    lastTick = time;
  }

  function activity() {
    tick();
    if (!D.hidden) lastAction = lastTick;
  }

  function readFields() {
    var data = {};
    names.forEach(function (name) { data[name] = form.elements[name].value; });
    if (!state.pending && !state.receipt) LOCKED.forEach(function (key) { data[key] = base[key] || ''; });
    return data;
  }

  function save() {
    if (!touched || stale || W.PS_NOSAVE) return;
    tick();
    if (!matchesStorage()) { stopStale(); return; }
    state.draft = readFields();
    state.base = base;
    state.total = total;
    state.active = active;
    if (PS.save(ID, state) && PS.storageOK) {
      savedAt = state.savedAt;
      saved.textContent = 'Đã lưu bản nháp trên thiết bị này.';
    } else {
      saved.textContent = 'Thiết bị chưa lưu được bản nháp. Hãy giữ trang này mở.';
    }
  }

  function message(value, tone, focus) {
    status.textContent = value;
    status.setAttribute('data-tone', tone || '');
    if (focus) status.focus();
  }

  /* ---------- bài đã nộp (lưu trên máy) ---------- */
  function history() { return state.history || (state.history = []); }

  /* Bài nộp trước PS1.4.12 chỉ còn bản cuối (state.submitted + state.receipt): đưa vào danh sách. */
  function migrate() {
    if (state.receipt && state.submitted && !findEntry(state.submitted.requestId)) {
      history().unshift({ rid: state.submitted.requestId, id: state.receipt.id, day: state.receipt.day,
        attempt: state.receipt.attempt, at: state.receipt.at || state.savedAt || 0, p: state.submitted });
    }
  }

  function findEntry(rid) {
    var list = history();
    for (var i = 0; i < list.length; i++) if (list[i].rid === rid) return list[i];
    return null;
  }

  function addEntry(payload, reply) {
    var list = history().filter(function (e) { return e.rid !== payload.requestId; });
    list.unshift({ rid: payload.requestId, id: reply.id, day: reply.day, attempt: reply.attempt,
      sent: state.pendingAt || Date.now(), at: Date.now(), p: payload });
    list.forEach(function (e, i) { if (i >= KEEP && e.p) { e.sid = e.p.student.sid; e.topic = e.p.topic; delete e.p; } });
    state.history = list;
  }

  function entrySid(e) { return e.p ? e.p.student.sid : (e.sid || ''); }
  function mine(e) { return String(entrySid(e)).trim().toLowerCase() === String(profile.sid).trim().toLowerCase(); }

  /* danh sách hiển thị: bài đang chờ xác nhận, bài đã nhận, ngày đã nộp nhưng máy không còn nội dung */
  function rows() {
    var out = [], days = {};
    if (state.pending) out.push({ wait: 1, p: state.pending, sent: state.pendingAt });
    history().filter(mine).forEach(function (e) { days[dayKey(entrySid(e), e.day)] = 1; out.push(e); });
    var me = String(profile.sid).trim().toLowerCase() + '/';
    Object.keys(state.submittedDays || {}).forEach(function (k) {
      if (k.indexOf(me) === 0 && !days[k]) out.push({ old: 1, day: k.slice(me.length) });
    });
    return out.sort(function (a, b) {
      var da = a.p ? a.p.odenDate : a.day, db = b.p ? b.p.odenDate : b.day;
      return a.wait ? -1 : b.wait ? 1 : da < db ? 1 : da > db ? -1 : (b.at || 0) - (a.at || 0);
    });
  }

  function renderHistory() {
    var list = rows();
    histBox.hidden = !list.length;
    histList.innerHTML = list.map(function (e, i) {
      var day = e.p ? e.p.odenDate : e.day, topic = e.p ? e.p.topic : (e.topic || '');
      var badge, meta;
      if (e.wait) {
        badge = '<span class="oden-tag oden-tag--wait">Chưa có xác nhận</span>';
        meta = 'Bấm “Thử gửi lại” ở trên để Teacher Hub xác nhận.';
      } else if (e.old) {
        badge = '<span class="oden-tag oden-tag--ok">Đã nộp</span>';
        meta = 'Máy này không còn lưu nội dung bài.';
      } else {
        badge = '<span class="oden-tag oden-tag--ok">Teacher Hub đã nhận</span>';
        meta = 'Nộp ' + (e.at ? Pdf.stamp(e.at) : '—') + ' · Mã nhận bài <b>' + esc(Pdf.code(e.id)) + '</b>' + (e.pdf ? ' · Đã tải PDF' : '');
      }
      var open = e.p && !e.wait;
      return '<li><' + (open ? 'button type="button" data-i="' + i + '"' : 'div') + ' class="oden-hrow">' +
        '<span class="oden-hrow__d"><b>' + esc(Pdf.dayText(day)) + '</b>' + (topic ? '<span>' + esc(topic) + '</span>' : '') + '</span>' +
        badge + '<small>' + meta + '</small>' + (open ? '<i aria-hidden="true">›</i>' : '') +
        '</' + (open ? 'button' : 'div') + '></li>';
    }).join('');
    histList.rows = list;
  }

  /* ---------- xem lại bài ngay trong trang ---------- */
  var viewing = null, viewPushed = false;
  function openView(e) {
    var p = e.p, st = p.student, tm = p.timing || {};
    viewing = e;
    viewBody.innerHTML =
      '<span class="oden-code">ODEN</span><h1 id="oden-view-t">' + esc(Pdf.dayText(p.odenDate)) + '</h1>' +
      '<p class="oden-view__ok"><span class="oden-tag oden-tag--ok">Teacher Hub đã nhận</span> Mã nhận bài <b>' + esc(Pdf.code(e.id)) + '</b></p>' +
      '<dl class="oden-card oden-dl">' +
        dl('Họ và tên', st.name) + dl('Mã số học viên', st.sid) + dl('Lớp tiếng Nhật', st.cls) + dl('Lớp kỹ năng nghề', st.clsKtn || '—') +
        dl('Tên chủ đề (hoặc số buổi học)', p.topic || '—', 1) +
        dl('Nộp lúc', e.at ? Pdf.stamp(e.at) : '—') + dl('Thời gian làm bài', Pdf.dur(tm.activeSeconds)) +
      '</dl>' +
      p.responses.map(function (r, i) {
        return '<section class="oden-card oden-question oden-read"><h3>Câu ' + (i + 1) + '</h3><p class="oden-read__q">' + esc(r.question) +
          '</p><div class="oden-read__a">' + esc(r.answer) + '</div><p class="oden-count">' + Pdf.words(r.answer) + ' từ</p></section>';
      }).join('') +
      '<div class="oden-card oden-actions"><p class="oden-tip">Tải bản PDF để giữ một bản sao trên máy (đủ thông tin, câu hỏi, bài viết, ngày giờ nộp).</p>' +
      '<div class="oden-buttons"><button type="button" class="ps-btn oden-pdf" data-v="pdf">Tải bản PDF về máy</button>' +
      '<button type="button" class="ps-btn ps-btn--soft" data-v="json">Tải bản JSON</button></div>' +
      '<p class="oden-view__msg" role="status" aria-live="polite"></p></div>';
    view.hidden = false;
    D.body.classList.add('oden-lock-scroll');
    view.scrollTop = 0;
    try { W.history.pushState({ odenView: 1 }, ''); viewPushed = true; } catch (err) { viewPushed = false; }
    try { viewBody.focus({ preventScroll: true }); } catch (err) { viewBody.focus(); }
    view.scrollTop = 0;
  }
  function dl(k, v, wide) { return '<div' + (wide ? ' class="oden-dl__w"' : '') + '><dt>' + esc(k) + '</dt><dd>' + esc(v) + '</dd></div>'; }
  function closeView(fromPop) {
    if (view.hidden) return;
    view.hidden = true;
    viewing = null;
    D.body.classList.remove('oden-lock-scroll');
    if (viewPushed && !fromPop) { viewPushed = false; try { W.history.back(); } catch (err) {} }
    viewPushed = false;
    renderHistory();
  }

  /* ---------- PDF ---------- */
  function downloadPdf(e, out) {
    var ok = false;
    try { ok = PS.download(Pdf.fileName(e), Pdf.build(e), 'application/pdf'); } catch (err) { ok = false; }
    if (ok) {
      e.pdf = Date.now();
      touched = true;
      save();
      out('Đã tải ' + Pdf.fileName(e) + '. Mở mục Tải về (Downloads) hoặc Tệp để xem.', 'success');
    } else out('Chưa tải được bản PDF. Thử lại, hoặc mở trang bằng Chrome hay Safari.', 'error');
    return ok;
  }

  function showBackup() {
    var e = state.receipt && findEntry(state.receipt.rid || (state.submitted && state.submitted.requestId));
    backup.hidden = !e;
    if (!e) return;
    backup.className = 'oden-tip' + (e.pdf ? ' oden-tip--done' : '');
    backup.textContent = e.pdf ? 'Đã tải bản PDF lúc ' + Pdf.stamp(e.pdf) + '. Có thể tải lại bất cứ lúc nào ở mục Bài đã nộp.' :
      'Nên tải một bản PDF về máy để giữ bản sao bài đã nộp (có thông tin của bạn, câu hỏi, bài viết, ngày giờ nộp).';
  }

  function render() {
    var data = readFields();
    var counts = [count(data.answer1), count(data.answer2), count(data.answer3)];
    counts.forEach(function (words, i) {
      D.getElementById('oden-count' + (i + 1)).textContent = words + ' từ';
    });
    var already = !!(state.submittedDays && state.submittedDays[dayKey(data.sid, data.odenDate)]);
    var locked = !!(state.pending || state.receipt);
    fields.disabled = locked || stale;
    submit.hidden = !!state.receipt;
    submit.disabled = sending || stale || (!state.pending && already);
    submit.textContent = sending ? 'Đang gửi…' : state.pending ? 'Thử gửi lại' : 'Gửi bài cho thầy cô';
    newButton.hidden = !state.receipt || stale;
    downloadButton.hidden = !state.receipt || stale;
    if (already && !state.receipt) eligibility.textContent = 'Bạn đã nộp bài cho ngày này. Mỗi buổi chỉ được nộp một lần.';
    var noSid = !locked && !String(base.sid || '').trim();
    lockNote.className = 'oden-lock' + (noSid ? ' oden-lock--warn' : '');
    lockNote.innerHTML = noSid ?
      'Hồ sơ của bạn chưa có mã số học viên. Thêm ở <a href="../index.html?set=info">Cài đặt › Thông tin của bạn</a>, rồi quay lại trang này.' :
      locked ? 'Thông tin theo bài đã gửi.' :
      'Họ tên, mã số học viên và lớp tiếng Nhật lấy từ hồ sơ của bạn. Muốn sửa: <a href="../index.html?set=info">Cài đặt › Thông tin của bạn</a>.';
    showBackup();
    renderHistory();
  }

  function uuid() {
    if (W.crypto.randomUUID) return W.crypto.randomUUID();
    var bytes = W.crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    return Array.prototype.map.call(bytes, function (byte, i) {
      return ([4, 6, 8, 10].indexOf(i) >= 0 ? '-' : '') + ('0' + byte.toString(16)).slice(-2);
    }).join('');
  }

  function makePayload() {
    tick();
    var data = readFields();
    var limit = 31 * 86400;
    return {
      kind: 'proskills-oden-reflection',
      v: 1,
      requestId: uuid(),
      student: { name: data.name.trim(), sid: data.sid.trim(), cls: data.cls.trim(), clsKtn: data.clsKtn.trim() },
      odenDate: data.odenDate,
      topic: data.topic.trim(),
      responses: [1, 2, 3].map(function (i) {
        return { question: data['question' + i].trim(), answer: data['answer' + i] };
      }),
      timing: { totalSeconds: Math.min(limit, Math.floor(total / 1000)), activeSeconds: Math.min(limit, Math.floor(active / 1000)) }
    };
  }

  function showReceipt() {
    message('Teacher Hub đã nhận bài ngày ' + dmy(state.receipt.day) + '. Mã nhận bài: ' + Pdf.code(state.receipt.id) + '. Mỗi buổi chỉ được nộp một lần.', 'success', true);
  }

  function matchesStorage() {
    if (!PS.storageOK) return true;
    var latest = PS.load(ID);
    return (latest ? latest.savedAt : null) === savedAt;
  }

  function stopStale() {
    stale = true;
    render();
    message('Bài đã thay đổi ở một tab khác. Tải lại trang này để tiếp tục với bản mới nhất.', 'error');
  }

  function markDay(sid, day) {
    if (!state.submittedDays) state.submittedDays = {};
    state.submittedDays[dayKey(sid, day)] = true;
  }

  /* hồ sơ thiếu họ tên, mã học viên hoặc lớp: báo ngay khi bấm gửi (trước khi trình duyệt hỏi các ô trống) */
  function profileMissing() {
    if (state.pending || state.receipt) return false;
    if (!LOCKED.filter(function (name) { return !String(base[name] || '').trim(); }).length) return false;
    eligibility.textContent = 'Hồ sơ của bạn còn thiếu họ tên, mã số học viên hoặc lớp tiếng Nhật. Thêm ở Cài đặt › Thông tin của bạn.';
    lockNote.scrollIntoView({ block: 'center', behavior: 'smooth' });
    return true;
  }
  submit.addEventListener('click', function (event) { if (!sending && !stale && profileMissing()) event.preventDefault(); });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (sending || stale || state.receipt || submit.disabled) return;
    if (!matchesStorage()) { stopStale(); return; }
    if (W.navigator.onLine === false) {
      message('Bạn đang mất mạng. Kết nối lại để gửi bài.', 'error', true);
      return;
    }
    if (!state.pending) {
      var data = readFields();
      if (profileMissing()) return;
      if (!form.reportValidity()) return;
      var blank = names.filter(function (name) { return OPTIONAL.indexOf(name) < 0 && !data[name].trim(); })[0];
      if (blank) {
        eligibility.textContent = 'Điền ngày buổi học và nội dung của cả ba câu.';
        form.elements[blank].focus();
        return;
      }
      var counts = [count(data.answer1), count(data.answer2), count(data.answer3)];
      var longCount = counts.filter(function (n) { return n >= 150; }).length;
      var shortQuestions = counts.map(function (n, i) { return n < 100 ? i + 1 : 0; }).filter(Boolean);
      if (longCount < 2 || shortQuestions.length) {
        eligibility.textContent = (longCount < 2 ? (longCount ? 'Hiện có 1/3 câu đạt 150 từ.' : 'Chưa có câu nào đạt 150 từ.') + ' Cần ít nhất 2 câu đạt 150 từ. ' : '') +
          (shortQuestions.length ? 'Câu ' + shortQuestions.join(', ') + ' cần đạt tối thiểu 100 từ.' : '');
        eligibility.scrollIntoView({ block: 'center', behavior: 'smooth' });
        return;
      }
      try { state.pending = makePayload(); state.pendingAt = Date.now(); }
      catch (error) {
        message('Trình duyệt chưa tạo được mã nộp. Hãy mở trang bằng trình duyệt mới hơn.', 'error', true);
        return;
      }
    }
    var payload = state.pending;
    sending = true;
    touched = true;
    save();
    render();
    message('Đang gửi bài đến Teacher Hub…');

    var request = new XMLHttpRequest();
    function retry(text) {
      sending = false;
      render();
      message(text + ' Bấm “Thử gửi lại” khi sẵn sàng.', 'error', true);
    }
    request.onload = function () {
      var reply;
      try { reply = JSON.parse(request.responseText); } catch (error) { reply = null; }
      if ((request.status === 200 || request.status === 201) && reply && typeof reply.id === 'string' &&
          reply.day === payload.odenDate && typeof reply.attempt === 'number' && reply.attempt >= 1 && Math.floor(reply.attempt) === reply.attempt) {
        addEntry(payload, reply);
        state.receipt = reply;
        state.receipt.rid = payload.requestId;
        markDay(payload.student.sid, payload.odenDate);
        state.submitted = payload;
        delete state.pending;
        delete state.pendingAt;
        sending = false;
        save();
        render();
        showReceipt();
      } else if (request.status === 422 || request.status === 409 || request.status === 413) {
        if (request.status === 409 && reply && /đã nộp bài cho buổi/.test(reply.message || '')) markDay(payload.student.sid, payload.odenDate);
        delete state.pending;
        delete state.pendingAt;
        lastTick = now();
        sending = false;
        save();
        render();
        message(reply && reply.message || 'Dữ liệu chưa hợp lệ. Rà lại bài trước khi gửi.', 'error', true);
      } else {
        retry(reply && reply.message || 'Chưa nhận được xác nhận từ Teacher Hub.');
      }
    };
    request.onerror = request.ontimeout = function () { retry('Chưa nhận được xác nhận từ Teacher Hub.'); };
    try {
      request.open('POST', ENDPOINT);
      request.setRequestHeader('Content-Type', 'application/json');
      request.timeout = 20000;
      request.send(JSON.stringify(payload));
    } catch (error) { retry('Chưa kết nối được Teacher Hub.'); }
  });

  newButton.addEventListener('click', function () {
    if (!matchesStorage()) { stopStale(); return; }
    markDay(state.submitted.student.sid, state.receipt.day);
    delete state.receipt;
    delete state.submitted;
    ['odenDate','topic','question1','answer1','question2','answer2','question3','answer3'].forEach(function (key) { form.elements[key].value = ''; });
    LOCKED.forEach(function (key) { form.elements[key].value = base[key] || ''; });
    form.elements.clsKtn.value = base.clsKtn || form.elements.clsKtn.value;
    fields.disabled = false;
    eligibility.textContent = '';
    total = active = 0;
    lastTick = lastAction = now();
    save();
    render();
    message('Viết bài cho một buổi học khác. Buổi đã nộp không thể nộp lại; xem lại ở mục Bài đã nộp.');
    form.elements.odenDate.focus();
  });

  downloadButton.addEventListener('click', function () {
    var e = state.receipt && findEntry(state.receipt.rid || state.submitted.requestId);
    if (!e) { message('Không tìm thấy bài đã gửi trên máy này.', 'error', true); return; }
    downloadPdf(e, function (text, tone) { message(text, tone, true); });
    showBackup();
    renderHistory();
  });

  histList.addEventListener('click', function (event) {
    var b = PS.closest(event.target, 'button[data-i]');
    if (!b || !histList.rows) return;
    var e = histList.rows[+b.getAttribute('data-i')];
    if (e && e.p) openView(e);
  });
  viewClose.addEventListener('click', function () { closeView(false); });
  viewBody.addEventListener('click', function (event) {
    var b = PS.closest(event.target, 'button[data-v]');
    if (!b || !viewing) return;
    var out = viewBody.querySelector('.oden-view__msg');
    function say(text, tone) { out.textContent = text; out.setAttribute('data-tone', tone || ''); }
    if (b.getAttribute('data-v') === 'pdf') { downloadPdf(viewing, say); showBackup(); }
    else {
      var data = JSON.parse(JSON.stringify(viewing.p));
      data.attempt = viewing.attempt;
      if (PS.download('ODEN_' + data.odenDate + '_lan_' + data.attempt + '.json', JSON.stringify(data, null, 2))) say('Đã tải bản JSON.', 'success');
      else say('Chưa tải được bản JSON. Bạn có thể thử lại.', 'error');
    }
  });
  W.addEventListener('popstate', function () { if (!view.hidden) closeView(true); });
  D.addEventListener('keydown', function (event) { if (event.key === 'Escape' && !view.hidden) closeView(false); });

  [1, 2, 3].forEach(function (i) {
    ['copy', 'cut', 'paste', 'drop'].forEach(function (event) {
      form.elements['answer' + i].addEventListener(event, function (e) { e.preventDefault(); });
    });
  });
  ['click', 'keydown', 'touchstart', 'scroll'].forEach(function (event) { W.addEventListener(event, activity); });
  form.addEventListener('input', function () {
    eligibility.textContent = '';
    touched = true;
    activity();
    save();
    render();
  });
  form.addEventListener('change', function () {
    eligibility.textContent = '';
    touched = true;
    activity();
    save();
    render();
  });
  D.addEventListener('visibilitychange', function () {
    tick();
    visible = !D.hidden;
    if (!visible) save();
  });
  W.addEventListener('pagehide', save);
  W.addEventListener('ps:change', function (event) {
    if (event.detail && event.detail.field === 'beforeBackup') save();
  });
  W.addEventListener('pageshow', function (event) {
    /* quay lại sau khi sửa hồ sơ ở Cài đặt: tải lại để lấy họ tên, mã học viên, lớp mới */
    if (event.persisted && JSON.stringify(PS.profile()) !== profileKey) { W.location.reload(); return; }
    if (!matchesStorage()) stopStale();
    lastTick = now();
  });
  W.addEventListener('storage', function (event) {
    if ((event.key === PS.modKey(ID) || event.key === 'ps.profile') && !stale) stopStale();
  });
  W.setInterval(function () { if (visible && !state.receipt && !state.pending) save(); }, 5000);
  if (Pdf) Pdf.preload();
  render();
  if (state.receipt) showReceipt();
  else if (state.pending) message('Lượt gửi trước chưa được xác nhận. Bấm “Thử gửi lại” để kiểm tra.', 'error');
  else if (!PS.storageOK) saved.textContent = 'Thiết bị chưa lưu được bản nháp. Hãy giữ trang này mở.';
})(window, document);
