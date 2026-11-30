'use strict';
const curriculum = require('./curriculum.json');
const Weeks = require('../weeks.js');

function seed(now, demo) {
  const programs = structuredClone(curriculum);
  /* Bộ dữ liệu tháng 11 chỉ cần cho bản thử; nạp khi dùng để bản vận hành và kiểm thử không phụ thuộc tệp này. */
  if (demo) return { ...structuredClone(require('./workbook-nov-2026.json')), programs };
  const start = Weeks.windowFor(Weeks.today(now)).current;
  return { schemaVersion: 1, rosterVersion: 1, teachers: [], classes: [], rooms: [], programs,
    weeks: [{ id: 'week-' + start, start, entries: [], greetings: [] }] };
}

module.exports = { seed };
