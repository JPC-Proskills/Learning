/* Official timetable views inside Proskills Hub. Personal reminders stay in hub/lich.js. */
(function (window, document) {
  'use strict';
  const PS = window.PS;
  const Weeks = window.PSLichWeeks;
  const storageKey = 'ps.lich.da-phat-hanh.v1:' + new URL('./', location.href).pathname;
  const serviceRoot = PS.cfg.SCHEDULE_ORIGIN ? new URL('/', PS.cfg.SCHEDULE_ORIGIN) : new URL('./', location.href);
  const endpoint = new URL('lich-hoc/api/schedule', serviceRoot);
  const weekdays = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'];
  const shortDays = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
  /* Loại lịch chỉ để tô màu, đoán từ tên bài, chương trình và lớp; dữ liệu máy chủ giữ nguyên. */
  const kinds = { kn: 'Kỹ năng', tc: 'Thể chất', oden: 'ODEN · THT' };
  const starts = ['08:00', '08:45', '10:00', '10:45', '13:15', '14:00', '15:15', '16:00', '17:45', '18:30', '19:45', '20:30'];
  const ends = ['08:45', '09:30', '10:45', '11:30', '14:00', '14:45', '16:00', '16:45', '18:30', '19:15', '20:30', '21:15'];
  const modes = { mine: 'Lớp của tôi', search: 'Tra cứu', week: 'Lịch tuần' };
  const groups = { day: 'Ngày giờ', className: 'Lớp', teacherName: 'Giáo viên', campus: 'Cơ sở', audience: 'Đối tượng' };
  const collator = new Intl.Collator('vi', { numeric: true, sensitivity: 'base' });
  const filters = { topic: 'Chuyên đề', teacherName: 'Giáo viên', campus: 'Cơ sở', audience: 'Đối tượng', period: 'Tiết' };
  const esc = PS.esc;
  let mode = 'mine', group = 'day', weekView = 'list', filtersOpen = false, search = null;
  let data = null, status = 'loading', selected = '', primary = '', renderedDay = '', request = null;
  let rows = [], activeFeed = null;
  try { data = decode(JSON.parse(localStorage.getItem(storageKey))); } catch (_) {}

  function decode(value) {
    if (!value || !Array.isArray(value.feeds) || (!value.demo && value.feeds.length > 2) ||
        !value.feeds.every(feed => feed?.format === 'proskills-student-schedule-v1' &&
          typeof feed.publishedAt === 'string' && feed.data?.weeks?.length === 1 &&
          /^\d{4}-\d\d-\d\d$/.test(Weeks.start(feed)) &&
          Array.isArray(feed.data.weeks[0].entries) && ['classes', 'teachers', 'programs']
            .every(key => Array.isArray(feed.data[key])))) throw Error('Lịch không hợp lệ.');
    return value;
  }

  function root() { return document.getElementById('ps-official-schedule'); }
  function dateLabel(day) { return day.slice(8, 10) + '/' + day.slice(5, 7); }
  function weekLabel(day) {
    const end = Weeks.addDays(day, 6), year = day.slice(0, 4), endYear = end.slice(0, 4);
    return dateLabel(day) + (year === endYear ? '' : '/' + year) + ' – ' + dateLabel(end) + '/' + endYear;
  }

  async function refresh() {
    if (!root() || request) return;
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
    })();
    try { await request; } finally { request = null; }
  }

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
      '" data-ps-sched-lesson="' + esc(item.id) + '">' +
      '<span class="psc-time"><b>' + esc(from) + '</b><span>' + esc(to || '') + '</span><small>Tiết ' + esc(item.period) + '</small></span>' +
      '<span class="psc-info"><span class="psc-tag">' + kinds[kind] + '</span><b>' + esc(title) + '</b>' +
      (hint ? '<span class="psc-hint">' + PS.icon('info', 14) + esc(hint) + '</span>' : '') +
      '<span class="psc-meta">' + meta.map(text => '<span>' + esc(text) + '</span>').join('') + '</span></span>' +
      PS.icon('next', 16) + '</button>';
  }

  function place(row) { return row.locationText || [row.campus, row.room && (/^phòng/i.test(row.room) ? row.room : 'Phòng ' + row.room)].filter(Boolean).join(' · '); }

  function schedule(items, grouping, empty) {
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
    return (grouping === 'day' ? stripHTML(items) : '') + legendHTML(items) +
      ordered.map(([key, entries]) => {
        const date = entries[0].date, isToday = grouping === 'day' && date === today;
        return '<section class="psc-day' + (isToday ? ' is-today' : '') + (grouping === 'day' && date < today ? ' is-past' : '') + '"' +
          (grouping === 'day' ? ' id="psc-d-' + date + '"' : '') + '><h3>' + esc(key) +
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

  function searchHTML() {
    const classes = activeFeed.data.classes;
    const classOptions = [...new Set([...classes.map(item => item.name), ...rows.flatMap(rowClassNames)])].sort(collator.compare)
      .map(name => '<option value="' + esc(name) + '"></option>').join('');
    const fields = Object.entries(filters).map(([key, label]) => {
      const options = key === 'period' ? Array.from({ length: 12 }, (_, i) => String(i + 1)) :
        Array.from(new Set(rows.map(row => key === 'topic' ? row.topicLabel : row[key]).filter(Boolean))).sort(collator.compare);
      return '<label>' + label + '<select name="' + key + '"><option value="">Tất cả</option>' +
        options.map(value => '<option value="' + esc(value) + '"' +
          (search?.[key] === value ? ' selected' : '') + '>' + esc(value) + '</option>').join('') + '</select></label>';
    }).join('');
    let result = '';
    if (search) {
      const terms = search.classes.split(/[,;]+/).map(value => value.trim()).filter(Boolean);
      const matches = rows.filter(row => {
        const responses = Object.keys(filters).filter(key => search[key]).map(key =>
          key === 'period' ? Number(search[key]) >= row.start && Number(search[key]) <= row.end :
            (key === 'topic' ? row.topicLabel : row[key]) === search[key]);
        if (terms.length) responses.push(terms.some(term => [row.className, ...rowClassNames(row)].some(name => Weeks.matchesClassSearch(name, term))));
        return !responses.length || (search.join === 'or' ? responses.some(Boolean) : responses.every(Boolean));
      });
      result = schedule(matches, 'day', 'Không tìm thấy buổi học phù hợp.');
    }
    return '<form id="ps-schedule-search" class="psc-search">' +
      '<label>Lớp học<span class="psc-q"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m16 16 4 4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' +
      '<input name="classes" list="ps-schedule-classes" placeholder="Ví dụ 695, KN04, ESU 696" autocomplete="off" enterkeyhint="search" value="' + esc(search?.classes || '') + '"></span></label>' +
      '<datalist id="ps-schedule-classes">' + classOptions + '</datalist>' +
      '<div class="psc-suggest" id="ps-schedule-suggest" aria-live="polite">' + suggestHTML(search?.classes || '') + '</div>' +
      '<details id="ps-schedule-refine"' + (filtersOpen ? ' open' : '') + '><summary>Tìm kiếm nâng cao</summary>' +
      '<fieldset class="psc-join"><legend>Điều kiện tìm kiếm</legend>' +
      '<label><input type="radio" name="join" value="and"' + (search?.join !== 'or' ? ' checked' : '') + '> Đáp ứng tất cả điều kiện</label>' +
      '<label><input type="radio" name="join" value="or"' + (search?.join === 'or' ? ' checked' : '') + '> Đáp ứng một trong các điều kiện</label></fieldset>' +
      '<div class="psc-filters">' + fields + '</div></details>' +
      '<button class="ps-btn ps-btn--go" type="submit">Tìm kiếm</button></form>' + result;
  }

  /* Nhãn gợi ý lớp: chưa gõ thì gợi ý lớp trong hồ sơ; đang gõ thì lọc bằng cách tìm linh hoạt sẵn có. */
  function suggestHTML(query) {
    if (!activeFeed) return '';
    const term = String(query).split(/[,;]+/).pop().trim();
    let names, title;
    if (term) {
      const all = [...new Set([...activeFeed.data.classes.map(item => item.name), ...rows.flatMap(rowClassNames)])];
      names = all.filter(name => Weeks.matchesClassSearch(name, term)).sort(collator.compare).slice(0, 8);
      title = 'Gợi ý';
    } else {
      const profile = PS.profile();
      names = [profile.cls, profile.clsKtn].filter(Boolean);
      title = 'Lớp trong hồ sơ';
    }
    return names.length ? '<small>' + title + '</small>' + names.map(name =>
      '<button type="button" data-ps-sched-pick="' + esc(name) + '">' + esc(name) + '</button>').join('') : '';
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
    const feeds = Weeks.available(data?.feeds || [], renderedDay, data?.demo);
    const topFeed = feeds[0];
    const newPrimary = topFeed ? Weeks.start(topFeed) + ':' + topFeed.publishedAt : '';
    if (newPrimary !== primary || !feeds.some(feed => Weeks.start(feed) === selected)) {
      selected = topFeed ? Weeks.start(topFeed) : '';
    }
    primary = newPrimary;
    activeFeed = feeds.find(feed => Weeks.start(feed) === selected);
    const label = activeFeed ? weekLabel(selected) : 'Lịch đã phát hành';
    const weekPicker = feeds.length > 1 ? '<label class="psc-picker">Chọn tuần <select id="ps-schedule-week">' +
      feeds.map((feed, i) => {
        const day = Weeks.start(feed);
        return '<option value="' + day + '"' + (day === selected ? ' selected' : '') +
          '>' + weekLabel(day) + (i === 0 ? ' · Mới nhất' : '') + '</option>';
      }).join('') + '</select></label>' : '';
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
        (status === 'unavailable' ? '<button type="button" class="ps-btn ps-btn--soft" data-ps-sched-refresh>Thử lại</button>' : '');
    } else {
      rows = mapRows(activeFeed);
      if (mode === 'search') body = searchHTML();
      else if (mode === 'mine') {
        const matches = profileClasses(activeFeed);
        const ok = matches.filter(match => match.found);
        const unresolved = matches.filter(match => !match.found).map(match => match.value);
        body = '<div class="psc-classes">' + matches.map(match => '<span' + (match.found ? '' : ' class="is-miss"') + '>' +
          esc(match.label) + '</span>').join('') + '</div>' +
          (ok.length ? schedule(rows.filter(row => ok.some(match => mineHas(row, match))), 'day', 'Các lớp trong hồ sơ chưa có buổi học trong tuần này.') : '') +
          (unresolved.length ? '<p class="psc-empty">Chưa tìm thấy lớp ' + esc(unresolved.join(', ')) + ' trong lịch tuần này. Thử mục Tra cứu.</p>' : '') +
          (!ok.length ? '<button type="button" class="ps-btn ps-btn--soft" data-ps-sched-mode="search">Mở Tra cứu</button>' : '');
      } else {
        const grid = weekView === 'grid';
        body = '<div class="psc-viewbar"><label class="psc-picker">Nhóm lịch theo <select id="ps-schedule-group"' +
          (grid ? ' disabled' : '') + '>' +
          Object.entries(groups).map(([key, name]) => '<option value="' + key + '"' +
            ((grid ? 'day' : group) === key ? ' selected' : '') + '>' + name + '</option>').join('') + '</select></label>' +
          '<button type="button" class="ps-btn ps-btn--soft psc-view" data-ps-sched-view>' +
          PS.icon(grid ? 'text' : 'calendar', 17) + (grid ? 'Danh sách' : 'Lịch tuần') + '</button></div>' +
          noticesHTML(activeFeed.data.weeks[0]) +
          (grid && rows.length ? gridHTML(rows, activeFeed.data.weeks[0]) :
            schedule(rows, group, 'Tuần này chưa có buổi học.')) + greetingsHTML(activeFeed);
      }
    }
    container.innerHTML = '<div class="psc-heading"><div><p>' + (data?.demo ? 'Bản thử · Lịch kỹ năng' : 'Lịch do Giáo vụ phát hành') +
      '</p><h2>' + label + '</h2></div>' + PS.icon('calendar', 24) + '</div>' + weekPicker +
      controls + offline + body;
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
    const scheduled = [];
    for (const feed of Weeks.available(data?.feeds || [], Weeks.today(), data?.demo)) {
      for (const other of mapRows(feed)) {
        const sameGroup = row.classAlias ? other.classAlias === row.classAlias : other.classId === row.classId;
        if (!sameGroup || other.date < row.date ||
            (other.date === row.date && other.start <= row.end)) continue;
        scheduled.push({ title: other.topicLabel, date: other.date, day: other.day, time: other.time, start: other.start });
      }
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

  function lesson(id) {
    const row = rows.find(item => item.id === id);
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
    } else if ('psSchedLesson' in button.dataset) lesson(button.dataset.psSchedLesson);
    else if ('psSchedRefresh' in button.dataset) refresh();
    else if (button.dataset.psSchedDay) {
      const target = document.getElementById('psc-d-' + button.dataset.psSchedDay);
      if (target) {
        const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      }
    } else if (button.dataset.psSchedPick) {
      const form = document.getElementById('ps-schedule-search');
      if (!form) return;
      const input = form.elements.classes;
      const parts = input.value.split(/([,;]+)/);
      if (parts.length > 1 && parts[parts.length - 1].trim()) parts[parts.length - 1] = ' ' + button.dataset.psSchedPick;
      else if (parts.length > 1) parts.push(' ' + button.dataset.psSchedPick);
      else parts[0] = button.dataset.psSchedPick;
      input.value = parts.join('').trim();
      form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    }
  });
  document.addEventListener('input', event => {
    if (event.target.name !== 'classes' || event.target.form?.id !== 'ps-schedule-search') return;
    const box = document.getElementById('ps-schedule-suggest');
    if (box) box.innerHTML = suggestHTML(event.target.value);
  });
  document.addEventListener('change', event => {
    const { id, value } = event.target;
    if (id === 'ps-schedule-week' || id === 'ps-schedule-group') {
      if (id === 'ps-schedule-week') { selected = value; search = null; }
      else group = value;
      draw();
      document.getElementById(id)?.focus({ preventScroll: true });
    }
  });
  document.addEventListener('submit', event => {
    if (event.target.id !== 'ps-schedule-search') return;
    event.preventDefault();
    filtersOpen = document.getElementById('ps-schedule-refine').open;
    search = Object.fromEntries(new FormData(event.target));
    draw();
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  window.addEventListener('online', refresh);
  window.addEventListener('ps:change', event => { if (event.detail?.field === 'profile' && root()) draw(); });
  setInterval(() => { if (!document.hidden) refresh(); }, 15000);
  window.PSOfficialSchedule = { mount };
})(window, document);
