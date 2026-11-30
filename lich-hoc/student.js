/* Official timetable views inside Proskills Hub. Personal reminders stay in hub/lich.js. */
(function (window, document) {
  'use strict';
  const PS = window.PS;
  const Weeks = window.PSLichWeeks;
  const storageKey = 'ps.lich.da-phat-hanh.v1:' + new URL('./', location.href).pathname;
  const serviceRoot = PS.cfg.SCHEDULE_ORIGIN ? new URL('/', PS.cfg.SCHEDULE_ORIGIN) : new URL('./', location.href);
  const endpoint = new URL('lich-hoc/api/schedule', serviceRoot);
  /* PS1.4.14: lịch GDTC cả tháng (Teacher Hub). Mỗi feed là một tuần, chỉ gồm mục GDTC thuộc tháng đó. */
  const monthEndpoint = new URL('lich-hoc/api/physical-month', serviceRoot);
  const monthKey = 'ps.lich.gdtc-thang.v1:' + new URL('./', location.href).pathname;
  const weekdays = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'];
  const shortDays = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
  /* Loại lịch chỉ để tô màu, đoán từ tên bài, chương trình và lớp; dữ liệu máy chủ giữ nguyên. */
  const kinds = { kn: 'Kỹ năng', tc: 'Thể chất', oden: 'ODEN · THT' };
  const listIcon = '<svg class="ps-ic" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">' +
    '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2" fill="currentColor" stroke="none"/><circle cx="4.5" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="4.5" cy="18" r="1.2" fill="currentColor" stroke="none"/></svg>';
  const starts = ['08:00', '08:45', '10:00', '10:45', '13:15', '14:00', '15:15', '16:00', '17:45', '18:30', '19:45', '20:30'];
  const ends = ['08:45', '09:30', '10:45', '11:30', '14:00', '14:45', '16:00', '16:45', '18:30', '19:15', '20:30', '21:15'];
  const modes = { mine: 'Lớp của tôi', search: 'Tra cứu', week: 'Lịch tuần' };
  const relationNames = { current: 'Tuần hiện tại', next: 'Tuần kế tiếp' };
  /* Lịch tuần: lọc nhanh theo môn. ODEN · THT tính vào Kỹ năng. */
  const filters = { all: 'Tất cả lịch', kn: 'Kỹ năng', tc: 'Thể chất' };
  const collator = new Intl.Collator('vi', { numeric: true, sensitivity: 'base' });
  const esc = PS.esc;
  let mode = 'mine', filter = 'all', weekView = 'list', search = '';
  /* selected: tuần đang xem (ngày thứ Hai). chosen: học viên đã tự chọn ở ô Chọn tuần, giữ tuần đó qua các lần tải lại. */
  let data = null, status = 'loading', selected = '', chosen = false, renderedDay = '', request = null;
  let rows = [], activeFeed = null;
  /* month: tháng GDTC đang xem (YYYY-MM, giờ Việt Nam). months[m] = { data, status: loading|ready|error, at }. */
  let month = Weeks.today().slice(0, 7), monthChosen = false;
  const months = {}, monthRequests = {};
  try { data = decode(JSON.parse(localStorage.getItem(storageKey))); } catch (_) {}
  try {
    const saved = JSON.parse(localStorage.getItem(monthKey)) || {};
    for (const m of Object.keys(saved)) try { months[m] = { data: decodeMonth(saved[m], m), status: 'saved', at: 0 }; } catch (_) {}
  } catch (_) {}

  const validFeed = feed => feed?.format === 'proskills-student-schedule-v1' &&
    typeof feed.publishedAt === 'string' && feed.data?.weeks?.length === 1 &&
    /^\d{4}-\d\d-\d\d$/.test(Weeks.start(feed)) &&
    Array.isArray(feed.data.weeks[0].entries) && ['classes', 'teachers', 'programs']
      .every(key => Array.isArray(feed.data[key]));

  function decode(value) {
    if (!value || !Array.isArray(value.feeds) || (!value.demo && value.feeds.length > 2) ||
        !value.feeds.every(validFeed)) throw Error('Lịch không hợp lệ.');
    return value;
  }

  /* { month, published, feeds, demo } của /lich-hoc/api/physical-month. Tuần đầu có thể bắt đầu ở tháng trước (30/11 cho tháng 12). */
  function decodeMonth(value, m) {
    if (!value || value.month !== m || typeof value.published !== 'boolean' || !Array.isArray(value.feeds) ||
        !value.feeds.every(validFeed)) throw Error('Lịch GDTC không hợp lệ.');
    return value;
  }

  function addMonths(m, count) {
    const index = Number(m.slice(0, 4)) * 12 + Number(m.slice(5, 7)) - 1 + count;
    return Math.floor(index / 12) + '-' + String(index % 12 + 1).padStart(2, '0');
  }
  const monthLabel = m => m.slice(5, 7) + '/' + m.slice(0, 4);

  /* Tải lịch GDTC một tháng. Lỗi mạng giữ bản đã lưu (nếu có) và báo để thử lại. */
  function loadMonth(m, force) {
    const entry = months[m];
    if (monthRequests[m]) return monthRequests[m];
    if (!force && entry && entry.status !== 'saved' && entry.status !== 'error' && Date.now() - entry.at < 60000) return Promise.resolve();
    if (!entry || (force && !entry.data)) {
      months[m] = { data: null, status: 'loading', at: 0 };
      if (m === month) draw();
    }
    const url = new URL(monthEndpoint);
    url.searchParams.set('month', m);
    monthRequests[m] = (async () => {
      const snapshot = () => months[m].status + JSON.stringify(months[m].data);
      const before = snapshot();
      try {
        const response = await fetch(url, { credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(12000) });
        if (!response.ok) throw Error('Chưa lấy được lịch GDTC.');
        months[m] = { data: decodeMonth(await response.json(), m), status: 'ready', at: Date.now() };
        saveMonths();
      } catch (_) { months[m] = { data: months[m]?.data || null, status: 'error', at: Date.now() }; }
      if (m === month && before !== snapshot()) draw();
    })();
    return monthRequests[m].finally(() => { delete monthRequests[m]; });
  }

  /* Giữ bản lưu của 3 tháng gần nhất đã tải (xem lại khi mất mạng). */
  function saveMonths() {
    const keep = Object.keys(months).filter(m => months[m].data).sort((a, b) => months[b].at - months[a].at).slice(0, 3);
    try { localStorage.setItem(monthKey, JSON.stringify(Object.fromEntries(keep.map(m => [m, months[m].data])))); } catch (_) {}
  }

  /* Các buổi GDTC của tháng m (lấy mọi tuần API trả về, kể cả tuần ngoài hai tuần đang mở). */
  function monthRows(m) {
    const value = months[m]?.data;
    if (!value) return [];
    const seen = new Set();
    return value.feeds.flatMap(feed => mapRows(feed).map(row => ({ ...row, psKind: 'tc', feed })))
      .filter(row => row.date.slice(0, 7) === m && !seen.has(rowKey(row)) && seen.add(rowKey(row)))
      .sort(byDate);
  }

  function root() { return document.getElementById('ps-official-schedule'); }
  function dateLabel(day) { return day.slice(8, 10) + '/' + day.slice(5, 7); }
  function weekLabel(day) {
    const end = Weeks.addDays(day, 6), year = day.slice(0, 4), endYear = end.slice(0, 4);
    return dateLabel(day) + (year === endYear ? '' : '/' + year) + ' – ' + dateLabel(end) + '/' + endYear;
  }

  /* force: tải cả khi tab Lịch học chưa mở (ô Tìm kiếm ở trang chủ, PS1.4.10). */
  async function refresh(force) {
    if ((!root() && force !== true) || request) return request;
    request = (async () => {
      const before = JSON.stringify(data);
      const previousStatus = status;
      try {
        const response = await fetch(endpoint, { cache: 'no-store', signal: AbortSignal.timeout(12000) });
        if (!response.ok) throw Error('Chưa lấy được lịch.');
        data = decode(await response.json());
        status = 'ready';
        try { localStorage.setItem(storageKey, JSON.stringify(data)); } catch (_) {}
      } catch (_) { status = 'unavailable'; }
      if (before !== JSON.stringify(data) || previousStatus !== status || renderedDay !== Weeks.today()) draw();
      if (before !== JSON.stringify(data)) window.dispatchEvent(new CustomEvent('ps:schedule'));
      if (root()) loadMonth(month);
    })();
    try { await request; } finally { request = null; }
  }

  const rowKey = row => row.id + '@' + row.date;
  const byDate = (a, b) => a.date.localeCompare(b.date) || a.start - b.start || collator.compare(a.className, b.className);
  const inWeek = (row, feed) => !!feed && row.date >= Weeks.start(feed) && row.date <= Weeks.addDays(Weeks.start(feed), 6);
  const rowClassNames = row => [row.classAlias, ...row.aliasNames].filter(Boolean);
  const belongsTo = (row, ids) => ids.has(row.classId) || row.memberIds.some(id => ids.has(id));

  function mapRows(feed) {
    const week = feed.data.weeks[0];
    const teachers = new Map(feed.data.teachers.map(item => [item.id, item.name]));
    const classes = new Map(feed.data.classes.map(item => [item.id, item]));
    const programs = new Map(feed.data.programs.map(item => [item.id, item.name]));
    const shared = new Set();
    return week.entries.filter(item => item.status !== 'cancelled')
      .map(item => {
        const classInfo = classes.get(item.classId);
        const memberIds = Array.isArray(item.linkedClassIds) ? item.linkedClassIds : [];
        const aliasNames = Array.isArray(item.linkedClassNames) ? item.linkedClassNames : memberIds.map(id => classes.get(id)?.name).filter(Boolean);
        if (item.classAlias && !aliasNames.length && classInfo?.name && classInfo.name !== item.classAlias)
          aliasNames.push(classInfo.name);
        const groupEvent = item.classAlias && memberIds.length && item.sharedEvent ? item.sharedEvent : '';
        if (groupEvent && shared.has(groupEvent)) return null;
        if (groupEvent) shared.add(groupEvent);
        return {
          ...item, memberIds, aliasNames, topicLabel: (item.title || '').split('\n')[0], date: Weeks.addDays(week.start, item.day),
          className: item.classAlias ? [item.classAlias, aliasNames.join(', ')].filter(Boolean).join(' - ') : classInfo?.name || 'Chưa rõ lớp',
          teacherName: teachers.get(item.teacherId) || 'Chưa cập nhật',
          audience: programs.get(classInfo?.programId) || 'Chưa cập nhật',
          topic: item.title || 'Chưa cập nhật',
          time: (item.startTime || starts[item.start - 1]) + ' – ' + (item.endTime || ends[item.end - 1]),
          period: item.start === item.end ? String(item.start) : item.start + '–' + item.end
        };
      }).filter(Boolean).sort((a, b) => a.day - b.day || a.start - b.start || collator.compare(a.className, b.className));
  }

  const plain = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/đ/g, 'd');

  function kindOf(row) {
    if (row.psKind) return row.psKind;
    const text = plain([row.topic, row.audience, row.className].join(' '));
    if (/(^|[^a-z])gdtc|the chat/.test(text)) return 'tc';
    if (/(^|[^a-z])(oden|tht)([^a-z]|$)/.test(text)) return 'oden';
    return 'kn';
  }

  /* Tách lời dặn "(*Mặc quần thể dục)" khỏi tên bài và bỏ tiền tố GDTC_ (đã có nhãn Thể chất). */
  function titleParts(row) {
    let title = row.topic.split('\n')[0];
    let hint = '';
    title = title.replace(/\(\s*\*+\s*([^)]*)\)/, (_, text) => { hint = text.trim(); return ''; });
    title = title.replace(/^\s*GDTC\s*[_:-]\s*/i, '').replace(/[\s.,;:–-]+$/, '').trim() || row.topic.split('\n')[0];
    return { title, hint };
  }

  function legendHTML(items) {
    const present = Object.keys(kinds).filter(kind => items.some(row => kindOf(row) === kind));
    return present.length > 1 ? '<div class="psc-legend" aria-label="Chú thích màu">' +
      present.map(kind => '<span class="k-' + kind + '">' + kinds[kind] + '</span>').join('') + '</div>' : '';
  }

  function rowHTML(item) {
    const kind = kindOf(item), today = Weeks.today();
    const { title, hint } = titleParts(item);
    const [from, to] = item.time.split(' – ');
    const meta = [item.className, item.teacherName, place(item)].filter(Boolean);
    return '<button type="button" class="psc-row k-' + kind + (item.date < today ? ' is-past' : item.date === today ? ' is-today' : '') +
      '" data-ps-sched-lesson="' + esc(rowKey(item)) + '">' +
      '<span class="psc-time"><b>' + esc(from) + '</b><span>' + esc(to || '') + '</span><small>Tiết ' + esc(item.period) + '</small></span>' +
      '<span class="psc-info"><span class="psc-tag">' + kinds[kind] + '</span><b>' + esc(title) + '</b>' +
      (hint ? '<span class="psc-hint">' + PS.icon('info', 14) + esc(hint) + '</span>' : '') +
      '<span class="psc-meta">' + meta.map(text => '<span>' + esc(text) + '</span>').join('') + '</span></span>' +
      PS.icon('next', 16) + '</button>';
  }

  function place(row) { return row.locationText || [row.campus, row.room && (/^phòng/i.test(row.room) ? row.room : 'Phòng ' + row.room)].filter(Boolean).join(' · '); }

  /* strip: hiện hàng T2…CN của tuần đang xem (tắt với danh sách GDTC theo tháng). */
  function schedule(items, grouping, empty, strip = true) {
    if (!items.length) return '<p class="psc-empty" role="status">' + esc(empty) + '</p>';
    const sections = new Map();
    for (const item of items) {
      const label = weekdays[item.day] + ' · ' + dateLabel(item.date);
      const key = grouping === 'day' ? label : item[grouping] || 'Chưa cập nhật';
      if (!sections.has(key)) sections.set(key, []);
      sections.get(key).push(item);
    }
    const ordered = Array.from(sections);
    if (grouping !== 'day') ordered.sort((a, b) => collator.compare(a[0], b[0]));
    const today = Weeks.today();
    return (grouping === 'day' && strip ? stripHTML(items) : '') + legendHTML(items) +
      ordered.map(([key, entries]) => {
        const date = entries[0].date, isToday = grouping === 'day' && date === today;
        return '<section class="psc-day' + (isToday ? ' is-today' : '') + (grouping === 'day' && date < today ? ' is-past' : '') + '"' +
          (grouping === 'day' && strip ? ' id="psc-d-' + date + '"' : '') + '><h3>' + esc(key) +
          (isToday ? '<span class="psc-now">Hôm nay</span>' : '') + '</h3>' +
          entries.map(row => (grouping === 'day' ? '' :
            '<small class="psc-day-label">' + weekdays[row.day] + ' · ' + dateLabel(row.date) + '</small>') +
            rowHTML(row)).join('') + '</section>';
      }).join('');
  }

  /* Hàng T2…CN: chấm màu theo loại lịch, chạm để cuộn đến ngày đó. */
  function stripHTML(items) {
    if (!activeFeed) return '';
    const start = Weeks.start(activeFeed), today = Weeks.today();
    return '<div class="psc-strip" role="group" aria-label="Các ngày trong tuần">' + shortDays.map((name, day) => {
      const date = Weeks.addDays(start, day);
      const found = items.filter(row => row.date === date);
      const dots = Object.keys(kinds).filter(kind => found.some(row => kindOf(row) === kind))
        .map(kind => '<i class="k-' + kind + '"></i>').join('');
      const cls = 'psc-strip__d' + (date === today ? ' is-today' : '') + (date < today ? ' is-past' : '') + (found.length ? ' has' : '');
      const label = weekdays[day] + ' ' + dateLabel(date) + (found.length ? ', ' + found.length + ' buổi' : ', không có buổi học');
      return found.length ?
        '<button type="button" class="' + cls + '" data-ps-sched-day="' + date + '" aria-label="' + label + '"><small>' + name + '</small><b>' + date.slice(8, 10) + '</b><span>' + dots + '</span></button>' :
        '<span class="' + cls + '" aria-label="' + label + '"><small>' + name + '</small><b>' + date.slice(8, 10) + '</b><span></span></span>';
    }).join('') + '</div>';
  }

  /* Ô tra cứu thông minh (PS1.4.9): một ô tìm theo lớp, giáo viên, chuyên đề, thứ, ngày, giờ, tiết, cơ sở, phòng, đối tượng.
     Cách khớp nằm ở Weeks.matchesLessonSearch (có kiểm thử); lớp vẫn tìm linh hoạt như trước (695 → E695, ESU 695). */
  function lessonIndex(row) {
    return {
      names: [row.className, ...rowClassNames(row)],
      text: [row.className, row.teacherName, row.topic, row.campus, row.room, row.locationText, row.audience, place(row), kinds[kindOf(row)]].join(' '),
      day: row.day, date: row.date, start: row.start, end: row.end, time: row.time
    };
  }

  /* Tra cứu (PS1.4.14): lịch tuần đang xem (Kỹ năng, ODEN, Thể chất) và lịch GDTC cả tháng đang chọn. */
  function searchPool() {
    return rows.concat(monthRows(month).filter(row => !inWeek(row, activeFeed))).sort(byDate);
  }

  function searchScope() {
    const entry = months[month];
    const gdtc = entry?.data ? (entry.data.published ? 'lịch Thể chất tháng ' + monthLabel(month) : 'lịch Thể chất tháng ' + monthLabel(month) + ' (chưa phát hành)') :
      entry?.status === 'error' ? 'lịch Thể chất tháng ' + monthLabel(month) + ' (chưa tải được)' : 'lịch Thể chất tháng ' + monthLabel(month) + ' (đang tải)';
    return '<p class="psc-scope">Tìm trong lịch tuần ' + (activeFeed ? weekLabel(selected) : '') + ' và ' + esc(gdtc) + '.</p>';
  }

  function searchResults(query) {
    if (!String(query).trim()) return '<p class="psc-empty">Gõ bất kỳ thông tin nào của buổi học: lớp, giáo viên, chuyên đề, thứ, ngày, tiết, cơ sở, phòng… <b>Tìm lớp học bù:</b> gõ tên chuyên đề bạn vắng, ví dụ “5S”, “tài chính”.</p>';
    const today = Weeks.today();
    const found = searchPool().filter(row => Weeks.matchesLessonSearch(lessonIndex(row), query, today));
    return '<p class="psc-count" role="status">' + (found.length ? 'Tìm thấy ' + found.length + ' buổi học' : 'Không tìm thấy buổi học phù hợp.') + '</p>' +
      (found.length ? view(found, 'day', '') : '');
  }

  function searchHTML() {
    return '<form id="ps-schedule-search" class="psc-search" role="search">' +
      '<label class="psc-q"><span class="psc-sr">Tra cứu lịch học</span><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m16 16 4 4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' +
      '<input type="search" name="q" placeholder="Lớp, giáo viên, chuyên đề, thứ, cơ sở…" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" value="' + esc(search) + '"></label></form>' +
      searchScope() + '<div id="ps-schedule-results" class="psc-results">' + searchResults(search) + '</div>';
  }

  /* Danh sách hoặc lưới tuần, theo nút ở góc phải trên. Buổi ngoài tuần đang xem (GDTC theo tháng) luôn hiện dạng danh sách. */
  function view(items, grouping, empty) {
    if (weekView !== 'grid' || !items.length) return schedule(items, grouping, empty);
    const inside = items.filter(row => inWeek(row, activeFeed)), outside = items.filter(row => !inWeek(row, activeFeed));
    return (inside.length ? gridHTML(inside, activeFeed.data.weeks[0]) : '') +
      (outside.length ? '<h4 class="psc-sub">Các tuần khác</h4>' + schedule(outside, 'day', '', false) : '');
  }

  /* Lưới tuần trên điện thoại: cuộn ngang sẵn đến cột hôm nay (cột Ca học dính bên trái). */
  function scrollToToday() {
    root()?.querySelectorAll('.psc-grid-wrap').forEach(wrap => {
      const cell = wrap.querySelector('thead th.is-today');
      const first = wrap.querySelector('thead th');
      if (cell && first && wrap.scrollWidth > wrap.clientWidth) wrap.scrollLeft = Math.max(0, cell.offsetLeft - first.offsetWidth);
    });
  }

  function updatedLabel(feed) {
    const date = new Date(feed?.publishedAt || '');
    if (isNaN(date)) return 'Lịch do Giáo vụ phát hành';
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit',
      day: '2-digit', month: '2-digit', year: 'numeric', hour12: false }).formatToParts(date).map(part => [part.type, part.value]));
    return 'Cập nhật lúc ' + parts.hour + ':' + parts.minute + ' · ' + parts.day + '/' + parts.month + '/' + parts.year;
  }

  function greetingsHTML(feed) {
    const greetings = feed.data.weeks[0].greetings || [];
    if (!greetings.length) return '';
    const teachers = new Map(feed.data.teachers.map(item => [item.id, item.name]));
    return '<details class="psc-greetings"><summary>Lịch chào thứ Sáu</summary><ul>' +
      [...greetings].sort((a, b) => a.startTime.localeCompare(b.startTime)).map(g =>
        '<li>' + esc([g.startTime + '–' + g.endTime, g.campus, teachers.get(g.teacherId)].filter(Boolean).join(' · ')) + '</li>').join('') +
      '</ul></details>';
  }

  /* Lớp trong hồ sơ → các lớp của lịch. Tìm trong danh mục lớp trước, rồi trong tên lớp liên kết của từng buổi
     (VD: E695 chỉ ghi trong buổi KN/TL ghép lớp). Trả về [{ value, label, ids, names }] cho lớp tiếng Nhật và lớp KTN. */
  function profileClasses(feed) {
    if (!feed) return [];
    const profile = PS.profile();
    const classes = feed.data.classes;
    const linked = [...new Set(mapRows(feed).flatMap(rowClassNames))].map(name => ({ id: '@' + name, name }));
    return [[profile.cls, false], [profile.clsKtn, true]].map(([value, ktn]) => {
      if (!value) return null;
      let found = Weeks.matchProfileClasses(classes, value, ktn);
      const fromLinked = !found.length;
      if (fromLinked) found = Weeks.matchProfileClasses(linked, value, ktn);
      return {
        value, label: found[0]?.name || value, found: found.length > 0,
        ids: new Set(fromLinked ? [] : found.map(item => item.id)),
        names: new Set(found.map(item => item.name))
      };
    }).filter(Boolean);
  }

  const mineHas = (row, match) => belongsTo(row, match.ids) || rowClassNames(row).some(name => match.names.has(name));
  /* Lọc theo lớp trong hồ sơ, khớp theo danh mục lớp của chính feed chứa buổi học (cả lớp liên kết). */
  function mineOf(items, feed) {
    const cache = new Map();
    const matchesFor = source => {
      if (!cache.has(source)) cache.set(source, profileClasses(source).filter(match => match.found));
      return cache.get(source);
    };
    return items.filter(row => matchesFor(feed || row.feed).some(match => mineHas(row, match)));
  }

  const isSkill = row => kindOf(row) !== 'tc';

  /* Lớp của tôi · Thể chất theo tháng: bộ chọn tháng và các trạng thái tải, lỗi, chưa phát hành, không có buổi. */
  function monthSection() {
    const entry = months[month] || { status: 'loading' };
    const isCurrent = month === Weeks.today().slice(0, 7);
    const which = isCurrent ? 'tháng này' : 'tháng ' + monthLabel(month);
    const retry = '<button type="button" class="ps-btn ps-btn--soft" data-ps-sched-month-retry>Thử lại</button>';
    let body;
    if (!entry.data) {
      if (entry.status === 'error') {
        const fallback = mineOf(Weeks.available(data?.feeds || [], Weeks.today(), data?.demo)
          .flatMap(feed => mapRows(feed).filter(row => kindOf(row) === 'tc' && row.date.slice(0, 7) === month)
            .map(row => ({ ...row, feed }))), null).sort(byDate);
        body = '<p class="psc-empty" role="status">Chưa tải được lịch GDTC ' + which + '. Kiểm tra kết nối rồi thử lại.</p>' + retry +
          (fallback.length ? '<h4 class="psc-sub">Từ lịch tuần đã phát hành</h4>' + schedule(fallback, 'day', '', false) : '');
      } else body = '<p class="psc-empty" role="status">Đang tải lịch GDTC ' + which + '…</p>';
    } else if (!entry.data.published) {
      body = '<p class="psc-empty" role="status">Lịch GDTC ' + which + ' chưa được phát hành.</p>';
    } else {
      const items = mineOf(monthRows(month), null);
      body = items.length ? schedule(items, 'day', '', false) :
        '<p class="psc-empty" role="status">Lớp của bạn không có lịch GDTC trong ' + which + '.</p>';
    }
    const stale = entry.data && entry.status === 'error' ?
      '<p class="psc-note" role="status">Đang xem lịch GDTC đã lưu. Chưa kiểm tra được cập nhật.</p>' + retry : '';
    return '<section class="psc-block k-tc" aria-label="Lịch Thể chất theo tháng"><div class="psc-block__head"><h3>Thể chất · ' +
      (isCurrent ? 'Tháng này' : 'Tháng ' + monthLabel(month)) + '</h3>' +
      '<div class="psc-monthnav" role="group" aria-label="Chọn tháng"><button type="button" data-ps-sched-month="-1" aria-label="Tháng trước">' + PS.icon('back', 18) + '</button>' +
      '<span id="ps-schedule-month">' + monthLabel(month) + '</span>' +
      '<button type="button" data-ps-sched-month="1" aria-label="Tháng sau">' + PS.icon('next', 18) + '</button></div></div>' +
      stale + body + '</section>';
  }

  function gridHTML(items, week) {
    const days = [...new Set([0, 1, 2, 3, 4,
      ...items.map(item => item.day), ...(week.notices || []).map(item => item.day)])].sort();
    const today = Weeks.today();
    const todayCls = day => Weeks.addDays(week.start, day) === today ? ' class="is-today"' : '';
    const headers = days.map(day => '<th scope="col"' + todayCls(day) + '>' + weekdays[day] +
      '<small>' + dateLabel(Weeks.addDays(week.start, day)) + '</small></th>').join('');
    const blocks = Array.from({ length: 6 }, (_, index) => {
      const start = index * 2 + 1;
      return '<tr><th scope="row">Tiết ' + start + '–' + (start + 1) +
        '<small>' + starts[start - 1] + ' – ' + ends[start] + '</small></th>' +
        days.map(day => '<td' + todayCls(day) + '>' + items.filter(item => item.day === day && Math.ceil(item.start / 2) === index + 1)
          .map(rowHTML).join('') + '</td>').join('') + '</tr>';
    }).join('');
    return legendHTML(items) + '<div class="psc-grid-wrap" tabindex="0" aria-label="Lịch theo ngày và tiết, có thể cuộn ngang">' +
      '<table class="psc-grid"><thead><tr><th scope="col">Ca học</th>' + headers +
      '</tr></thead><tbody>' + blocks + '</tbody></table></div>';
  }

  function noticesHTML(week) {
    return (week.notices || []).map(notice => '<p class="psc-note">' + esc(weekdays[notice.day] +
      ' · ' + dateLabel(Weeks.addDays(week.start, notice.day)) + ' · ' + notice.text) + '</p>').join('');
  }

  function draw() {
    const container = root();
    if (!container) return;
    renderedDay = Weeks.today();
    if (!monthChosen) month = renderedDay.slice(0, 7);
    /* PS1.4.13: tuần hiện tại và tuần kế tiếp đã phát hành đều xem được. Mặc định tuần hiện tại;
       tuần học viên đã chọn được giữ khi Hub tự tải lịch mới, miễn là tuần đó vẫn còn trong dữ liệu. */
    const feeds = Weeks.available(data?.feeds || [], renderedDay, data?.demo);
    if (!chosen || !feeds.some(feed => Weeks.start(feed) === selected)) {
      selected = Weeks.defaultWeek(feeds, renderedDay);
      chosen = false;
    }
    activeFeed = feeds.find(feed => Weeks.start(feed) === selected);
    const label = activeFeed ? weekLabel(selected) : 'Lịch đã phát hành';
    const weekPicker = feeds.length > 1 ? '<label class="psc-picker">Chọn tuần <select id="ps-schedule-week">' +
      feeds.map(feed => {
        const day = Weeks.start(feed), name = relationNames[Weeks.relation(day, renderedDay)];
        return '<option value="' + day + '"' + (day === selected ? ' selected' : '') +
          '>' + (name ? name + ' · ' : '') + weekLabel(day) + '</option>';
      }).join('') + '</select></label>' : '';
    const relation = activeFeed ? relationNames[Weeks.relation(selected, renderedDay)] : '';
    const controls = '<div class="psc-switch" aria-label="Cách xem lịch">' +
      Object.entries(modes).map(([key, name]) => '<button type="button" data-ps-sched-mode="' + key +
        '" aria-pressed="' + (mode === key) + '">' + name + '</button>').join('') + '</div>';
    const offline = status === 'unavailable' && activeFeed ?
      '<p class="psc-note" role="status">Đang xem lịch đã lưu. Chưa kiểm tra được cập nhật.</p>' : '';
    let body;
    if (!activeFeed) {
      rows = [];
      const message = status === 'loading' ? 'Đang tải lịch học…' : status === 'unavailable' ?
        'Chưa kết nối được máy chủ lịch.' : 'Chưa có lịch học được phát hành.';
      body = '<p class="psc-empty" role="status">' + message + '</p>' +
        (status === 'unavailable' ? '<button type="button" class="ps-btn ps-btn--soft" data-ps-sched-refresh>Thử lại</button>' : '') +
        (status !== 'loading' ? monthSection() : '');
    } else {
      rows = mapRows(activeFeed);
      if (mode === 'search') body = searchHTML();
      else if (mode === 'mine') {
        /* PS1.4.14: Kỹ năng (gồm ODEN · THT) của tuần đang xem + Thể chất cả tháng. */
        const matches = profileClasses(activeFeed);
        const ok = matches.filter(match => match.found);
        const unresolved = matches.filter(match => !match.found).map(match => match.value);
        const weekName = relation ? relation : 'Tuần ' + weekLabel(selected);
        body = '<div class="psc-classes">' + matches.map(match => '<span' + (match.found ? '' : ' class="is-miss"') + '>' +
          esc(match.label) + '</span>').join('') + '</div>' +
          '<section class="psc-block k-kn" aria-label="Lịch Kỹ năng trong tuần"><div class="psc-block__head"><h3>Kỹ năng · ' + esc(weekName) + '</h3></div>' +
          (ok.length ? view(rows.filter(row => isSkill(row) && ok.some(match => mineHas(row, match))), 'day', 'Lớp của bạn chưa có buổi Kỹ năng trong tuần này.' +
            (feeds.length > 1 ? ' Xem tuần khác ở ô Chọn tuần.' : '')) : '') +
          (unresolved.length ? '<p class="psc-empty">Chưa tìm thấy lớp ' + esc(unresolved.join(', ')) + ' trong lịch tuần này. Thử mục Tra cứu.</p>' : '') +
          (!ok.length ? '<button type="button" class="ps-btn ps-btn--soft" data-ps-sched-mode="search">Mở Tra cứu</button>' : '') +
          '</section>' + monthSection();
      } else {
        const chips = '<div class="psc-filter" role="group" aria-label="Lọc theo môn">' + Object.entries(filters).map(([key, name]) =>
          '<button type="button" data-ps-sched-kind="' + key + '" aria-pressed="' + (filter === key) + '"' +
          (key === 'all' ? '' : ' class="k-' + key + '"') + '>' + name + '</button>').join('') + '</div>';
        const shown = filter === 'all' ? rows : rows.filter(row => (filter === 'tc') === !isSkill(row));
        body = chips + noticesHTML(activeFeed.data.weeks[0]) +
          view(shown, 'day', filter === 'all' ? 'Tuần đang xem chưa có buổi học.' : 'Tuần đang xem chưa có buổi ' + filters[filter] + '.') +
          greetingsHTML(activeFeed);
      }
    }
    const typing = document.activeElement?.name === 'q' && root().contains(document.activeElement) ? document.activeElement.selectionStart : null;
    const grid = weekView === 'grid';
    const toggle = activeFeed ? '<button type="button" class="psc-viewbtn" data-ps-sched-view aria-label="' +
      (grid ? 'Đang xem lịch tuần. Chuyển sang danh sách' : 'Đang xem danh sách. Chuyển sang lịch tuần') + '">' +
      '<span>' + (grid ? listIcon : PS.icon('calendar', 22)) + '</span><small>' + (grid ? 'Danh sách' : 'Lịch tuần') + '</small></button>' : PS.icon('calendar', 24);
    container.innerHTML = '<div class="psc-heading"><div><p>' + (relation ? relation + ' · ' : '') + (data?.demo ? 'Bản thử · Lịch kỹ năng' : esc(updatedLabel(activeFeed))) +
      '</p><h2>' + label + '</h2></div>' + toggle + '</div>' + weekPicker +
      controls + offline + body;
    if (grid) scrollToToday();
    if (typing !== null) {
      const input = root().querySelector('input[name="q"]');
      input?.focus({ preventScroll: true });
      try { input?.setSelectionRange(typing, typing); } catch (_) {}
    }
  }

  function calendarText(items) {
    const value = input => String(input).replace(/\\/g, '\\\\').replace(/\r\n|\n|\r/g, '\\n').replace(/[,;]/g, '\\$&');
    const stamp = date => date.toISOString().replace(/[-:]|\.\d{3}/g, '');
    const now = stamp(new Date());
    const events = items.flatMap(row => {
      const time = raw => stamp(new Date(row.date + 'T' + raw + ':00+07:00'));
      return ['BEGIN:VEVENT', 'UID:' + encodeURIComponent(row.id) + '-' + row.date + '@proskills',
        'DTSTAMP:' + now, 'DTSTART:' + time(row.startTime || starts[row.start - 1]), 'DTEND:' + time(row.endTime || ends[row.end - 1]),
        'SUMMARY:' + value(row.className + ' · ' + row.topicLabel), 'LOCATION:' + value(place(row)),
        'DESCRIPTION:' + value([row.topic, row.teacherName, row.lessonNote].filter(Boolean).join('\n')),
        'BEGIN:VALARM', 'TRIGGER:-PT15M', 'ACTION:DISPLAY', 'DESCRIPTION:' + value(row.topicLabel),
        'END:VALARM', 'END:VEVENT'];
    });
    const encoder = new TextEncoder();
    function fold(line) {
      let used = 0, result = '';
      for (const char of line) {
        const size = encoder.encode(char).length;
        if (used + size > 75) { result += '\r\n '; used = 1; }
        result += char;
        used += size;
      }
      return result;
    }
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Proskills//Lich hoc//VI', 'CALSCALE:GREGORIAN',
      ...events, 'END:VCALENDAR', ''].map(fold).join('\r\n');
  }

  function downloadCalendar(items) {
    if (!items.length) { PS.toast('Chưa có buổi học của lớp để thêm vào lịch.'); return false; }
    if (!PS.download('Lich-hoc-Proskills.ics', calendarText(items), 'text/calendar;charset=utf-8')) {
      PS.toast('Chưa tải được lịch. Vui lòng thử lại.');
      return false;
    }
    return true;
  }

  function nextTopics(row) {
    const scheduled = [], seen = new Set();
    const candidates = Weeks.available(data?.feeds || [], Weeks.today(), data?.demo).flatMap(mapRows)
      .concat(monthRows(row.date.slice(0, 7)), monthRows(addMonths(row.date.slice(0, 7), 1)));
    for (const other of candidates) {
      if (seen.has(rowKey(other))) continue;
      seen.add(rowKey(other));
      const sameGroup = row.classAlias ? other.classAlias === row.classAlias : other.classId === row.classId;
      if (!sameGroup || other.date < row.date ||
          (other.date === row.date && other.start <= row.end)) continue;
      scheduled.push({ title: other.topicLabel, date: other.date, day: other.day, time: other.time, start: other.start });
    }
    scheduled.sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start);
    if (scheduled.length >= 3) return scheduled.slice(0, 3);
    const last = scheduled.at(-1);
    const base = last ? data.feeds.find(feed => {
      const start = Weeks.start(feed);
      return last.date >= start && last.date <= Weeks.addDays(start, 6);
    }) : activeFeed;
    const topics = new Map(base?.data.programs.flatMap(program => program.lessons)
      .map(item => [item.id, item.title.split('\n')[0]]) || []);
    for (const estimate of base?.estimates || []) {
      if (estimate.classId !== row.classId || !estimate.topics?.length) continue;
      const title = estimate.topics.map(id => topics.get(id)).filter(Boolean).join(' / ');
      if (title) scheduled.push({ title, offset: estimate.offset });
      if (scheduled.length === 3) break;
    }
    return scheduled;
  }

  /* key = mã buổi@ngày (mã buổi cũ vẫn nhận). Tìm trong lịch tuần đang xem rồi đến lịch GDTC tháng đang chọn. */
  function lesson(key) {
    const pool = rows.concat(monthRows(month));
    const row = pool.find(item => rowKey(item) === key) || pool.find(item => item.id === key);
    if (!row) return;
    const next = nextTopics(row);
    const facts = [
      ['calendar', 'Ngày học', weekdays[row.day] + ' · ' + dateLabel(row.date)],
      ['clock', 'Giờ học', row.time + ' · Tiết ' + row.period],
      ['user', 'Giáo viên', row.teacherName],
      ['map', 'Cơ sở / phòng', place(row) || 'Chưa ghi trong lịch']
    ];
    const detail = facts.map(([icon, label, value]) => '<div>' + PS.icon(icon, 18) +
      '<dt>' + label + '</dt><dd>' + esc(value) + '</dd></div>').join('');
    const timeline = next.length ? '<ol class="psc-timeline">' + next.map(item => '<li><small>' +
      esc(item.date ? weekdays[item.day] + ' · ' + dateLabel(item.date) + ' · ' + item.time :
        'Dự kiến · Tuần +' + item.offset) + '</small><b>' + esc(item.title) + '</b></li>').join('') + '</ol>' :
      '<p class="psc-empty">Chưa có thông tin về buổi kế tiếp.</p>';
    PS.dialog({
      title: 'Chi tiết buổi học',
      wide: true,
      html: '<div class="psc-lesson k-' + kindOf(row) + '"><div class="psc-lesson-hero"><span class="psc-tag">' + kinds[kindOf(row)] + '</span><p>' + esc(row.className) +
        '</p><h4 class="psc-topic">' + esc(row.topic) + '</h4></div><dl class="psc-facts">' + detail +
        '</dl>' + (row.lessonNote ? '<p class="psc-note">' + esc(row.lessonNote) + '</p>' : '') +
        '<h4 class="psc-next">Các buổi học kế tiếp</h4>' + timeline + '</div>',
      buttons: [{ t: 'Thêm vào Calendar', cls: 'ps-btn--go', fn: () => downloadCalendar([row]) },
        { t: 'Đóng', cls: 'ps-btn--soft' }]
    });
  }

  function exportClassCalendar() {
    const matches = activeFeed ? profileClasses(activeFeed).filter(match => match.found) : [];
    return downloadCalendar(rows.filter(row => matches.some(match => mineHas(row, match))));
  }

  function mount() {
    if (!root()) return;
    draw();
    refresh();
    loadMonth(month);
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if ('psSchedExport' in button.dataset) { exportClassCalendar(); return; }
    if (!root()?.contains(button)) return;
    if (button.dataset.psSchedMode) {
      mode = button.dataset.psSchedMode;
      draw();
      root().querySelector('.psc-switch [aria-pressed="true"]')?.focus({ preventScroll: true });
    } else if ('psSchedView' in button.dataset) {
      weekView = weekView === 'grid' ? 'list' : 'grid';
      draw();
      root().querySelector('[data-ps-sched-view]')?.focus({ preventScroll: true });
    } else if (button.dataset.psSchedKind) {
      filter = button.dataset.psSchedKind;
      draw();
      root().querySelector('[data-ps-sched-kind="' + filter + '"]')?.focus({ preventScroll: true });
    } else if (button.dataset.psSchedMonth) {
      month = addMonths(month, Number(button.dataset.psSchedMonth));
      monthChosen = month !== Weeks.today().slice(0, 7);
      draw();
      loadMonth(month);
      root().querySelector('[data-ps-sched-month="' + button.dataset.psSchedMonth + '"]')?.focus({ preventScroll: true });
    } else if ('psSchedMonthRetry' in button.dataset) loadMonth(month, true);
    else if ('psSchedLesson' in button.dataset) lesson(button.dataset.psSchedLesson);
    else if ('psSchedRefresh' in button.dataset) { refresh(); loadMonth(month, true); }
    else if (button.dataset.psSchedDay) {
      const target = document.getElementById('psc-d-' + button.dataset.psSchedDay);
      if (target) {
        const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      }
    }
  });
  document.addEventListener('input', event => {
    if (event.target.name !== 'q' || event.target.form?.id !== 'ps-schedule-search') return;
    search = event.target.value;
    const box = document.getElementById('ps-schedule-results');
    if (box) { box.innerHTML = searchResults(search); if (weekView === 'grid') scrollToToday(); }
  });
  document.addEventListener('change', event => {
    const { id, value } = event.target;
    if (id === 'ps-schedule-week') {
      selected = value;
      chosen = true;
      draw();
      document.getElementById(id)?.focus({ preventScroll: true });
    }
  });
  document.addEventListener('submit', event => {
    if (event.target.id !== 'ps-schedule-search') return;
    event.preventDefault();
    search = event.target.elements.q.value;
    document.getElementById('ps-schedule-results').innerHTML = searchResults(search);
    if (weekView === 'grid') scrollToToday();
    event.target.elements.q.blur();
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  window.addEventListener('online', refresh);
  window.addEventListener('ps:change', event => { if (event.detail?.field === 'profile' && root()) draw(); });
  setInterval(() => { if (!document.hidden) refresh(); }, 15000);
  /* ---- Cho ô Tìm kiếm ở trang chủ (hub/search.js, PS1.4.10). Chỉ đọc lịch đã lưu; không đổi API lịch. ---- */
  function allRows() {
    const feeds = Weeks.available(data?.feeds || [], Weeks.today(), data?.demo);
    const extra = monthRows(Weeks.today().slice(0, 7)).filter(row => !feeds.some(feed => inWeek(row, feed)));
    return feeds.flatMap(feed => mapRows(feed).map(row => ({ ...row, feed }))).concat(extra).sort(byDate);
  }
  /* Buổi học khớp câu tìm (cùng cách khớp với mục Tra cứu), buổi sắp tới trước, buổi đã qua sau. */
  function find(query) {
    const today = Weeks.today();
    const found = allRows().filter(row => Weeks.matchesLessonSearch(lessonIndex(row), query, today));
    return found.filter(row => row.date >= today).concat(found.filter(row => row.date < today)).map(row => ({
      id: rowKey(row), date: row.date, day: row.day, past: row.date < today, isToday: row.date === today,
      when: weekdays[row.day] + ' ' + dateLabel(row.date) + ' · ' + row.time.split(' – ')[0],
      title: titleParts(row).title, className: row.className, teacherName: row.teacherName, place: place(row),
      kind: kindOf(row), kindLabel: kinds[kindOf(row)]
    }));
  }
  /* Tên giáo viên trong lịch (để gợi ý lịch dạy khi tìm tên thầy cô). */
  function teacherNames() {
    const names = new Set();
    for (const feed of Weeks.available(data?.feeds || [], Weeks.today(), data?.demo))
      for (const item of feed.data.teachers) if (item.name) names.add(item.name);
    return [...names];
  }
  function classNames() {
    return [...new Set(allRows().flatMap(row => [row.className, ...rowClassNames(row)]))];
  }
  /* Mở mục Tra cứu với sẵn câu tìm (hub.js chuyển sang tab Lịch học rồi gọi mount). */
  function presetSearch(query, to) { mode = modes[to] ? to : 'search'; if (mode === 'search') search = String(query || ''); }
  function showLesson(id) {
    const saved = rows;
    rows = allRows();
    try { lesson(id); } finally { rows = saved; }
  }
  /* ---- PS1.4.15 · Tìm lớp học bù / lịch kiểm tra theo chuyên đề (hub/search.js) ----
     Khớp tên chuyên đề (mọi dòng của tên bài). Trả về từng chuyên đề: các buổi đã xếp lịch từ hôm nay
     (lịch tuần + GDTC tháng này) và các tuần dự kiến (feed.estimates, offset tuần tính từ tuần của bản phát hành). */
  const TOPIC_STOP = new Set('hoc bu lop tim chuyen de bai buoi lich nao o dau khi co can muon xem cho the thi va voi cua'.split(' '));
  function topicTokens(query) {
    const toks = plain(query).split(/[^a-z0-9]+/).filter(t => t && !TOPIC_STOP.has(t));
    return toks.some(t => t.length >= 3 || /\d/.test(t)) ? toks : [];
  }
  function topicHit(title, toks) {
    const words = plain(title).split(/[^a-z0-9]+/).filter(Boolean);
    /* các từ phải đi liền nhau như gõ ("tài chính", "kiểm tra"); từ ngắn (≤ 3 chữ) phải trùng cả từ, tránh "nội" khớp "nội dung" */
    const hit = (w, t) => w === t || (t.length > 3 && w.startsWith(t));
    return words.some((_, i) => toks.every((t, j) => words[i + j] !== undefined && hit(words[i + j], t)));
  }
  function topics(query) {
    const toks = topicTokens(query);
    if (!toks.length) return [];
    const today = Weeks.today(), groups = new Map();
    const group = (key, title, program) => {
      if (!groups.has(key)) groups.set(key, { title: title.split('\n')[0], full: title, program, sessions: [], planned: [], first: '9999' });
      return groups.get(key);
    };
    for (const row of allRows()) {
      if (row.date < today || !topicHit(row.topic, toks)) continue;
      const g = group(plain(row.topicLabel), row.topic, row.audience);
      g.sessions.push({ id: rowKey(row), date: row.date, when: weekdays[row.day] + ' ' + dateLabel(row.date) + ' · ' + row.time.split(' – ')[0],
        isToday: row.date === today, className: row.className, teacherName: row.teacherName, place: place(row), kind: kindOf(row), kindLabel: kinds[kindOf(row)] });
      if (row.date < g.first) g.first = row.date;
    }
    const feeds = Weeks.available(data?.feeds || [], today, data?.demo);
    const published = new Set(feeds.map(Weeks.start));
    const seen = new Set();
    for (const feed of [...feeds].sort((a, b) => Weeks.start(b).localeCompare(Weeks.start(a)))) {
      const lessons = new Map(feed.data.programs.flatMap(p => p.lessons.map(l => [l.id, { title: l.title, program: p.name }])));
      const classes = new Map(feed.data.classes.map(c => [c.id, c.name]));
      const teachers = new Map(feed.data.teachers.map(t => [t.id, t.name]));
      for (const est of feed.estimates || []) {
        const week = Weeks.addDays(Weeks.start(feed), 7 * est.offset);
        if (published.has(week) || week < Weeks.windowFor(today).current) continue;
        for (const id of est.lessonId ? [est.lessonId] : est.topics || []) {
          const lesson = lessons.get(id), key = est.classId + '|' + id + '|' + week;
          if (!lesson || seen.has(key) || !topicHit(lesson.title, toks)) continue;
          seen.add(key);
          const g = group(plain(lesson.title.split('\n')[0]), lesson.title, lesson.program);
          g.planned.push({ week, label: weekLabel(week), offset: Math.round((Date.parse(week) - Date.parse(Weeks.windowFor(today).current)) / 6048e5),
            className: classes.get(est.classId) || 'Chưa rõ lớp', teacherName: teachers.get(est.teacherId) || '', campus: est.campus || '' });
          if (week < g.first) g.first = week;
        }
      }
    }
    return [...groups.values()].filter(g => g.sessions.length || g.planned.length).map(g => {
      g.sessions.sort((a, b) => a.date.localeCompare(b.date));
      g.planned.sort((a, b) => a.week.localeCompare(b.week) || collator.compare(a.className, b.className));
      return g;
    }).sort((a, b) => a.first.localeCompare(b.first));
  }
  /* Buổi ODEN · THT sắp tới (từ hôm nay), cùng dạng với find(). */
  function upcoming(kind) {
    const today = Weeks.today();
    return allRows().filter(row => row.date >= today && kindOf(row) === kind).map(row => ({
      id: rowKey(row), date: row.date, day: row.day, past: false, isToday: row.date === today,
      when: weekdays[row.day] + ' ' + dateLabel(row.date) + ' · ' + row.time.split(' – ')[0],
      title: titleParts(row).title, className: row.className, teacherName: row.teacherName, place: place(row), kind, kindLabel: kinds[kind]
    }));
  }
  /* Buổi của lớp trong hồ sơ (cả lớp liên kết, GDTC tháng này), cùng dạng với find(); thêm topic (tên bài đầy đủ). */
  function mine() {
    const today = Weeks.today();
    const now = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
    return mineOf(allRows(), null).map(row => ({
      ended: row.date < today || (row.date === today && (row.time.split(' – ')[1] || '') <= now),
      id: rowKey(row), date: row.date, day: row.day, past: row.date < today, isToday: row.date === today,
      when: weekdays[row.day] + ' ' + dateLabel(row.date) + ' · ' + row.time.split(' – ')[0], time: row.time, period: row.period,
      title: titleParts(row).title, topic: row.topicLabel, className: row.className, teacherName: row.teacherName, place: place(row),
      kind: kindOf(row), kindLabel: kinds[kindOf(row)]
    }));
  }
  window.PSOfficialSchedule = { mount, find, topics, upcoming, mine, teacherNames, classNames, presetSearch, showLesson, load: () => refresh(true), ready: () => !!data };
})(window, document);
