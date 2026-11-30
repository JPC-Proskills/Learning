/* The publication window uses the date in Vietnam on both server and student devices. */
(function (root) {
  'use strict';
  const dateFormat = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit'
  });

  function today(now = new Date()) {
    const parts = Object.fromEntries(dateFormat.formatToParts(now).map(p => [p.type, p.value]));
    return parts.year + '-' + parts.month + '-' + parts.day;
  }

  function addDays(day, count) {
    const date = new Date(day + 'T12:00:00Z');
    date.setUTCDate(date.getUTCDate() + count);
    return date.toISOString().slice(0, 10);
  }

  function windowFor(day) {
    const offset = (new Date(day + 'T12:00:00Z').getUTCDay() + 6) % 7;
    const current = addDays(day, -offset);
    return { current, next: addDays(current, 7), overlap: offset === 4 || offset === 5 };
  }

  /* PS1.4.13: học viên xem được cả tuần hiện tại và tuần kế tiếp nếu cả hai đã phát hành, vào bất kỳ ngày nào
     (giờ Việt Nam). Thứ tự trả về: tuần hiện tại trước, tuần kế tiếp sau. Mỗi tuần một bản phát hành;
     nếu trùng tuần, lấy bản phát hành mới nhất. ("overlap" giữ lại cho mã cũ, không còn dùng để ẩn tuần.) */
  function visible(feeds, day) {
    const { current, next } = windowFor(day);
    const latest = date => feeds.filter(feed => start(feed) === date)
      .sort((a, b) => String(b.publishedAt || '').localeCompare(String(a.publishedAt || '')))[0];
    return [latest(current), latest(next)].filter(Boolean);
  }

  /* Tuần mở mặc định: tuần hiện tại nếu đã phát hành, nếu không thì tuần còn lại. */
  function defaultWeek(feeds, day) {
    const current = windowFor(day).current;
    const found = feeds.find(feed => start(feed) === current) || feeds[0];
    return found ? start(found) : '';
  }

  /* "Tuần hiện tại" / "Tuần kế tiếp" theo ngày ở Việt Nam; tuần khác (bản thử) trả về ''. */
  function relation(weekStart, day) {
    const { current, next } = windowFor(day);
    return weekStart === current ? 'current' : weekStart === next ? 'next' : '';
  }

  function available(feeds, day, demo) {
    const live = visible(feeds, day);
    if (!demo) return live;
    const dates = new Set(live.map(start));
    const archive = feeds.filter(feed => !dates.has(start(feed)) && start(feed) < day)
      .sort((a, b) => start(b).localeCompare(start(a)));
    return [...live, ...archive];
  }

  function start(feed) { return feed.data.weeks[0].start; }

  function classKey(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/đ/g, 'd').trim().replace(/^lop(?:\s+|\s*:\s*)/, '').replace(/[\s._-]+/g, '');
  }

  function ktnKey(value) {
    return classKey(value).replace(/^(?:kienthucnghe|ktn)/, '').replace(/\(.*$/, '');
  }

  const japaneseClassKey = value => classKey(value).replace(/^esu(?=\d)/, 'e');

  function matchesClassSearch(name, query) {
    const search = japaneseClassKey(query);
    if (!search) return false;
    const className = japaneseClassKey(name);
    const expandKtn = key => key.replace(/^ktn/, 'kienthucnghe');
    return className.includes(search) || expandKtn(className).includes(expandKtn(search));
  }

  function classMatches(classes, value, ktn) {
    if (ktn) {
      const code = ktnKey(value);
      return code ? classes.filter(item =>
        /^(?:kienthucnghe|ktn)/.test(classKey(item.name)) && ktnKey(item.name) === code) : [];
    }
    const key = classKey(value);
    if (!key) return [];
    const exact = classes.filter(item => classKey(item.name) === key);
    if (exact.length) return exact;
    const aliases = classes.filter(item => japaneseClassKey(item.name) === japaneseClassKey(value));
    if (aliases.length || !/^\d+$/.test(key)) return aliases;
    return classes.filter(item => classKey(item.name).match(/^[a-z]+(\d+)$/)?.[1] === key);
  }

  function uniqueMatch(matches) {
    return matches.length === 1 ? matches[0] : null;
  }

  function matchClass(classes, value, ktn = false) {
    return uniqueMatch(classMatches(classes, value, ktn));
  }

  function matchProfileClass(classes, value, ktn = false) {
    const preferred = classMatches(classes, value, ktn);
    if (preferred.length) return uniqueMatch(preferred);
    const alternate = classMatches(classes, value, !ktn);
    if (alternate.length) return uniqueMatch(alternate);
    if (classKey(value).length < 3) return null;
    return uniqueMatch(classes.filter(item => matchesClassSearch(item.name, value)));
  }

  /* Lớp của tôi (PS1.4.8): nhận mọi lớp cùng một mã sau khi chuẩn hóa (E695, ESU 695, E 695 là một lớp).
     Chỉ bỏ qua khi các kết quả là những lớp khác nhau thật (E696 và N696 khi nhập 696). */
  function sameClass(matches, ktn) {
    if (!matches.length) return [];
    const key = item => ktn ? ktnKey(item.name) : japaneseClassKey(item.name);
    const first = key(matches[0]);
    return matches.every(item => key(item) === first) ? matches : [];
  }

  function allSpellings(classes, matches, ktn) {
    const group = sameClass(matches, ktn);
    if (!group.length) return [];
    if (ktn) return group;
    const key = japaneseClassKey(group[0].name);
    return classes.filter(item => japaneseClassKey(item.name) === key);
  }

  function matchProfileClasses(classes, value, ktn = false) {
    const preferred = classMatches(classes, value, ktn);
    if (preferred.length) return allSpellings(classes, preferred, ktn);
    const alternate = classMatches(classes, value, !ktn);
    if (alternate.length) return allSpellings(classes, alternate, !ktn);
    if (classKey(value).length < 3) return [];
    return sameClass(classes.filter(item => matchesClassSearch(item.name, value)), ktn);
  }

  /* Ô tra cứu thông minh (PS1.4.9). lesson = { names: [tên lớp], text: 'giáo viên, chuyên đề, cơ sở…', day: 0–6, date, start, end, time }.
     Dấu phẩy = "hoặc" (KN04, TL04). Trong một vế, mọi từ đều phải khớp (VD "cô trang thứ 4").
     Hiểu: thứ 2…chủ nhật (T2…CN), hôm nay, ngày mai, tiết 5, ngày 02/12, giờ 13:15; lớp tìm linh hoạt như matchesClassSearch. */
  const plain = value => String(value || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/đ/g, 'd');
  const dayWords = { hai: 2, ba: 3, tu: 4, nam: 5, sau: 6, bay: 7 };

  function searchAlternatives(query) {
    return String(query || '').split(/[,;]+/).map(part => {
      const text = plain(part)
        .replace(/tiet\s*(\d{1,2})/g, ' @p$1 ')
        .replace(/hom\s*nay/g, ' @today ').replace(/ngay\s*mai/g, ' @tomorrow ')
        .replace(/chu\s*nhat/g, ' cn ')
        .replace(/thu\s*(hai|ba|tu|nam|sau|bay|[2-7])(?![a-z0-9])/g, (_, d) => ' t' + (dayWords[d] || d) + ' ');
      return { raw: part.trim(), tokens: text.split(/[^a-z0-9@/:]+/).filter(Boolean) };
    }).filter(part => part.tokens.length);
  }

  function matchesLessonSearch(lesson, query, todayDay = today()) {
    const alternatives = searchAlternatives(query);
    if (!alternatives.length) return false;
    const names = (lesson.names || []).filter(Boolean);
    const words = plain(names.join(' ') + ' ' + (lesson.text || '')).split(/[^a-z0-9]+/).filter(Boolean);
    const exact = new Set();
    if (Number.isInteger(lesson.day)) exact.add(lesson.day === 6 ? 'cn' : 't' + (lesson.day + 2));
    if (lesson.date) {
      const [, m, d] = lesson.date.split('-');
      exact.add(d + '/' + m).add(Number(d) + '/' + Number(m)).add(d + '/' + Number(m)).add(Number(d) + '/' + m);
      if (lesson.date === todayDay) exact.add('@today');
      if (lesson.date === addDays(todayDay, 1)) exact.add('@tomorrow');
    }
    for (let p = lesson.start; p <= lesson.end; p++) exact.add('@p' + p);
    const times = String(lesson.time || '').match(/\d{1,2}:\d\d/g) || [];
    const classHit = term => names.some(name => matchesClassSearch(name, term));
    const tokenHit = token => {
      if (exact.has(token)) return true;
      if (/^@|^(t[2-7]|cn)$|\//.test(token)) return false;
      if (token.includes(':')) return times.some(time => time.startsWith(token) || time.padStart(5, '0').startsWith(token));
      if (/^\d+$/.test(token)) return words.includes(token) || words.includes(String(Number(token))) ||
        times.some(time => time.padStart(5, '0').startsWith(token.padStart(2, '0') + ':')) || classHit(token);
      return words.some(word => word.startsWith(token)) || classHit(token);
    };
    return alternatives.some(({ raw, tokens }) => classHit(raw) || tokens.every(tokenHit));
  }

  const api = { today, addDays, windowFor, visible, defaultWeek, relation, available, start, classKey, ktnKey, matchClass, matchProfileClass, matchProfileClasses, matchesClassSearch, matchesLessonSearch };
  if (typeof module !== 'undefined') module.exports = api;
  else root.PSLichWeeks = api;
})(typeof window === 'undefined' ? globalThis : window);
