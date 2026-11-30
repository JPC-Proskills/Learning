'use strict';
/* Tình huống thứ Hai 30/11/2026: Kỹ năng đã phát hành tuần 30/11–06/12, GDTC đã phát hành tuần 07–13/12.
   Dùng chung cho kiểm thử API (two-weeks.test.cjs) và kiểm thử giao diện (two-weeks.ui.cjs). */
const Feed = require('../giao-vien/feed-core.js');

const CURRENT = '2026-11-30';
const NEXT = '2026-12-07';
const MONDAY = new Date('2026-11-30T02:00:00Z'); // 09:00 thứ Hai 30/11 giờ Việt Nam

function draft(kinds = { [CURRENT]: ['kn'], [NEXT]: ['tc'] }) {
  const classes = [
    { id: 'e696', name: 'E696', active: true, programId: 'TTS', baseline: 0 },
    { id: 'e697', name: 'E697', active: true, programId: 'TTS', baseline: 0 }
  ];
  const teachers = [
    { id: 'gv1', name: 'Cô Minh Anh', active: true },
    { id: 'gv2', name: 'Thầy Hoàng Nam', active: true }
  ];
  const programs = [{ id: 'TTS', name: 'Thực tập sinh', lessons: [
    { id: '5s', title: 'Thực hành 5S', periods: 2 },
    { id: 'baocao', title: 'Cách báo cáo trong công việc', periods: 2 },
    { id: 'gdtc1', title: 'GDTC_Bóng chuyền (*Mặc quần thể dục)', periods: 2 },
    { id: 'gdtc2', title: 'GDTC_Chạy bền (*Mặc quần thể dục)', periods: 2 }
  ] }];
  const rooms = [{ id: 'ac301', name: '301', campus: 'Âu Cơ', active: true }];
  const rowsFor = {
    kn: [
      { day: 0, start: 1, classId: 'e696', lessonId: '5s' },
      { day: 2, start: 5, classId: 'e696', lessonId: 'baocao' },
      { day: 3, start: 3, classId: 'e697', lessonId: '5s' }
    ],
    tc: [
      { day: 1, start: 9, classId: 'e696', lessonId: 'gdtc1' },
      { day: 4, start: 9, classId: 'e697', lessonId: 'gdtc2' }
    ]
  };
  const weeks = Object.entries(kinds).map(([start, list]) => ({
    id: 'week-' + start, start, updatedAt: MONDAY.toISOString(), greetings: [],
    entries: list.flatMap(kind => rowsFor[kind].map((row, i) => ({
      id: kind + '-' + start + '-' + i, status: 'planned', ...row, end: row.start + 1,
      title: programs[0].lessons.find(lesson => lesson.id === row.lessonId).title,
      teacherId: kind === 'kn' ? 'gv1' : 'gv2', roomId: 'ac301', room: '301', campus: 'Âu Cơ'
    })))
  }));
  return { schemaVersion: 1, rosterVersion: 1, classes, teachers, programs, rooms, weeks };
}

/* Một bản phát hành cho mỗi tuần, như Teacher Hub gửi lên /lich-hoc/api/publish. */
function feeds(kinds, publishedAt = MONDAY.toISOString()) {
  const db = draft(kinds);
  return db.weeks.map(week => Feed.create(db, week.id, publishedAt));
}

module.exports = { CURRENT, NEXT, MONDAY, draft, feeds };
