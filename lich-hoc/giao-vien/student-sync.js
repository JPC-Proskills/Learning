/* Drafts stay in this browser. The schedule server receives only the approved snapshot. */
const acceptedFeed = null;
function syncScheduleRole() {}

function publicWeek() {
  return { ...C.studentWeeks({ weeks: [] }, todayVN())[0], entries: [], greetings: [] };
}

function publicUpdateText() { return ''; }

async function scheduleRequest(action, data = {}) {
  const response = await fetch('../api/' + action, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(20000)
  }).catch(() => { throw Error('Chưa kết nối được máy chủ Lịch học. Hãy thử lại.'); });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    const error = new Error(result?.message || 'Chưa kết nối được máy chủ Lịch học.');
    error.status = response.status;
    throw error;
  }
  return result;
}

function setStudentWeek() {
  if (!requireTeacher()) return;
  const selected = week();
  const { current, next } = PSLichWeeks.windowFor(todayVN());
  const demoArchive = window.PSLichIsDemo && window.SEED.weeks.some(item => item.start === selected.start);
  if (!demoArchive && selected.start !== current && selected.start !== next) {
    toast('Chọn tuần hiện tại hoặc tuần kế tiếp để phát hành.');
    return;
  }
  modal('Phát hành lịch cho học viên', `<p>Tuần <b>${esc(StudentCore.weekLabel(selected.start))}</b> sẽ cập nhật trên trang Lịch học của Proskills.</p>
    <div id="publish-error" class="error" role="alert"></div>
    <div class="form-actions"><button type="button" class="button" id="cancel-publish">Hủy</button>
    <button type="button" class="button primary" id="confirm-publish">Phát hành</button></div>`);
  $('#cancel-publish').onclick = close;
  $('#confirm-publish').onclick = async event => {
    const button = event.currentTarget;
    button.disabled = true;
    $('#cancel-publish').disabled = true;
    button.textContent = 'Đang phát hành…';
    try {
      await scheduleRequest('publish', StudentFeed.create(db, selected.id));
      close();
      toast('Đã phát hành lịch tuần ' + StudentCore.weekLabel(selected.start) + '.');
    } catch (error) {
      if (error.status === 401) {
        role = 'student';
        init();
        switchRole();
        $('#login-error').textContent = error.message;
        return;
      }
      const message = $('#publish-error');
      if (message) {
        message.textContent = error.message;
        $('#cancel-publish').disabled = false;
        button.disabled = false;
        button.textContent = 'Phát hành';
      } else toast(error.message);
    }
  };
}
