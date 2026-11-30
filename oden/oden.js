(function (W, D) {
  'use strict';
  var PS = W.PS;
  var ID = 'oden';
  var ENDPOINT = W.PS_CONFIG.SCHEDULE_ORIGIN + '/teacher/api/oden/submit';
  var names = ['name', 'sid', 'cls', 'clsKtn', 'odenDate', 'topic',
    'question1', 'answer1', 'question2', 'answer2', 'question3', 'answer3'];
  var form = D.getElementById('oden-form');
  var fields = D.getElementById('oden-fields');
  var submit = D.getElementById('oden-submit');
  var newButton = D.getElementById('oden-new');
  var downloadButton = D.getElementById('oden-download');
  var status = D.getElementById('oden-status');
  var eligibility = D.getElementById('oden-eligibility');
  var saved = D.getElementById('oden-saved');
  var profile = PS.profile();
  var owner = String(profile.created) + '/' + profile.sid;
  var previous = PS.load(ID);
  var state = previous && previous.owner === owner ? previous : { owner: owner };
  var savedAt = previous ? previous.savedAt : null;
  var base = { name: profile.name, sid: profile.sid, cls: profile.cls, clsKtn: profile.clsKtn };
  var loaded = state.draft || base;
  /* PS1.4.9: họ tên, mã học viên, lớp theo hồ sơ hiện tại khi mở lại bản nháp (đổi lớp trong Cài đặt thì bài tự đổi theo).
     Giữ ô học viên đã tự sửa khác hồ sơ lúc lưu. Bài đang gửi hoặc đã nộp giữ nguyên. */
  if (state.draft && !state.pending && !state.receipt) {
    var was = state.base;
    loaded = JSON.parse(JSON.stringify(state.draft));
    ['name', 'sid', 'cls', 'clsKtn'].forEach(function (key) {
      var now = base[key] || '';
      if (was ? (!loaded[key] || loaded[key] === (was[key] || '')) : now) loaded[key] = now;
    });
  }
  var sending = false, stale = false, touched = !!state.draft;
  var total = Number(state.total) || 0, active = Number(state.active) || 0;
  var timeout = 30000;
  var lastTick = now(), lastAction = lastTick - timeout, visible = !D.hidden;
  var wordPattern;
  try { wordPattern = new RegExp('[\\p{L}\\p{N}]', 'u'); }
  catch (error) { wordPattern = /[0-9A-Za-z\u00c0-\u024f\u3040-\u9fff]/; }

  names.forEach(function (name) { form.elements[name].value = loaded[name] || ''; });

  function now() {
    return W.performance && W.performance.now ? W.performance.now() : Date.now();
  }

  function count(text) {
    return text.trim().split(/\s+/).filter(function (part) { return wordPattern.test(part); }).length;
  }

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

  function render() {
    var data = readFields();
    var counts = [count(data.answer1), count(data.answer2), count(data.answer3)];
    counts.forEach(function (words, i) {
      D.getElementById('oden-count' + (i + 1)).textContent = words + ' từ';
    });
    var dayKey = data.sid.trim().toLowerCase() + '/' + data.odenDate;
    var already = !!(state.submittedDays && state.submittedDays[dayKey]);
    var locked = !!(state.pending || state.receipt);
    fields.disabled = locked || stale;
    submit.hidden = !!state.receipt;
    submit.disabled = sending || stale || (!state.pending && already);
    submit.textContent = sending ? 'Đang gửi…' : state.pending ? 'Thử gửi lại' : 'Gửi bài cho thầy cô';
    newButton.hidden = !state.receipt || stale;
    downloadButton.hidden = !state.receipt || stale;
    if (already && !state.receipt) eligibility.textContent = 'Bạn đã nộp bài cho ngày này. Mỗi buổi chỉ được nộp một lần.';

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
    message('Teacher Hub đã nhận bài ngày ' + state.receipt.day.split('-').reverse().join('/') + '. Mỗi buổi chỉ được nộp một lần.', 'success', true);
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

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (sending || stale || state.receipt || submit.disabled) return;
    if (!matchesStorage()) { stopStale(); return; }
    if (W.navigator.onLine === false) {
      message('Bạn đang mất mạng. Kết nối lại để gửi bài.', 'error', true);
      return;
    }
    if (!state.pending) {
      if (!form.reportValidity()) return;
      var data = readFields();
      var blank = names.filter(function (name) { return name !== 'clsKtn' && !data[name].trim(); })[0];
      if (blank) {
        eligibility.textContent = 'Điền đủ thông tin và nội dung của cả ba câu.';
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
      try { state.pending = makePayload(); }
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
        state.receipt = reply;
        if (!state.submittedDays) state.submittedDays = {};
        state.submittedDays[payload.student.sid.trim().toLowerCase() + '/' + payload.odenDate] = true;
        state.submitted = payload;
        delete state.pending;
        sending = false;
        save();
        render();
        showReceipt();
      } else if (request.status === 422 || request.status === 409 || request.status === 413) {
        if (request.status === 409 && reply && /đã nộp bài cho buổi/.test(reply.message || '')) {
          if (!state.submittedDays) state.submittedDays = {};
          state.submittedDays[payload.student.sid.trim().toLowerCase() + '/' + payload.odenDate] = true;
        }
        delete state.pending;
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
    if (!state.submittedDays) state.submittedDays = {};
    state.submittedDays[state.submitted.student.sid.trim().toLowerCase() + '/' + state.receipt.day] = true;
    delete state.receipt;
    delete state.submitted;
    ['odenDate','topic','question1','answer1','question2','answer2','question3','answer3'].forEach(function (key) { form.elements[key].value = ''; });
    fields.disabled = false;
    eligibility.textContent = '';
    total = active = 0;
    lastTick = lastAction = now();
    save();
    render();
    message('Viết bài cho một buổi học khác. Buổi đã nộp không thể nộp lại.');
    form.elements.odenDate.focus();
  });

  downloadButton.addEventListener('click', function () {
    var data = JSON.parse(JSON.stringify(state.submitted));
    data.attempt = state.receipt.attempt;
    if (!PS.download('ODEN_' + data.odenDate + '_lan_' + data.attempt + '.json', JSON.stringify(data, null, 2))) {
      message('Chưa tải được bản sao JSON. Bạn có thể thử lại.', 'error', true);
    }
  });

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
  W.addEventListener('pageshow', function () {
    if (!matchesStorage()) stopStale();
    lastTick = now();
  });
  W.addEventListener('storage', function (event) {
    if ((event.key === PS.modKey(ID) || event.key === 'ps.profile') && !stale) stopStale();
  });
  W.setInterval(function () { if (visible && !state.receipt && !state.pending) save(); }, 5000);
  render();
  if (state.receipt) showReceipt();
  else if (state.pending) message('Lượt gửi trước chưa được xác nhận. Bấm “Thử gửi lại” để kiểm tra.', 'error');
  else if (!PS.storageOK) saved.textContent = 'Thiết bị chưa lưu được bản nháp. Hãy giữ trang này mở.';
})(window, document);
