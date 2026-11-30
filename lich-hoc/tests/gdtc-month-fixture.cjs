'use strict';
/* PS1.4.14 · Dữ liệu kiểm thử /lich-hoc/api/physical-month?month=2026-12 (thứ Hai 30/11/2026).
   Mỗi feed là một tuần, chỉ gồm mục GDTC thuộc tháng 12. Tuần đầu bắt đầu 30/11 (tháng trước).
   Có buổi nằm ngoài hai tuần đang mở (24/12, 30/12) và một buổi ghép lớp có tên lớp liên kết E696. */
const Feed = require('../giao-vien/feed-core.js');
const { MONDAY } = require('./two-weeks-fixture.cjs');

const MONTH = '2026-12';

function draft() {
  const classes = [
    { id: 'e696', name: 'E696', active: true, programId: 'TTS', baseline: 0 },
    { id: 'e697', name: 'E697', active: true, programId: 'TTS', baseline: 0 },
    { id: 'ktn85', name: 'KTN 85A', active: true, programId: 'TTS', baseline: 0 }
  ];
  const teachers = [{ id: 'gv2', name: 'Thầy Hoàng Nam', active: true }];
  const programs = [{ id: 'TTS', name: 'Thực tập sinh', lessons: [
    { id: 'g1', title: 'GDTC_Khởi động an toàn (*Mặc quần thể dục)', periods: 2 },
    { id: 'g2', title: 'GDTC_Bóng chuyền (*Mặc quần thể dục)', periods: 2 },
    { id: 'g3', title: 'GDTC_Chạy bền (*Mặc quần thể dục)', periods: 2 },
    { id: 'g4', title: 'GDTC_Kéo co ghép lớp', periods: 2 },
    { id: 'g5', title: 'GDTC_Thể lực cuối năm', periods: 2 },
    { id: 'g6', title: 'GDTC_Bơi lội', periods: 2 }
  ] }];
  const rooms = [{ id: 'san', name: 'Sân', campus: 'Âu Cơ', active: true }];
  const plan = {
    '2026-11-30': [{ day: 1, start: 9, classId: 'e696', lessonId: 'g1' }], // 01/12; không có mục ngày 30/11
    '2026-12-07': [{ day: 1, start: 9, classId: 'e696', lessonId: 'g2' }, { day: 4, start: 9, classId: 'e697', lessonId: 'g3' }],
    '2026-12-14': [{ day: 2, start: 5, classId: 'ktn85', lessonId: 'g4' }], // ghép lớp, xem bổ sung ở feeds()
    '2026-12-21': [{ day: 3, start: 3, classId: 'e696', lessonId: 'g5' }], // 24/12: ngoài hai tuần đang mở
    '2026-12-28': [{ day: 2, start: 3, classId: 'e697', lessonId: 'g6' }] // 30/12: chỉ lớp E697
  };
  const weeks = Object.entries(plan).map(([start, list]) => ({
    id: 'gdtc-' + start, start, updatedAt: MONDAY.toISOString(), greetings: [],
    entries: list.map((row, i) => ({
      id: 'tc-' + start + '-' + i, status: 'planned', ...row, end: row.start + 1,
      title: programs[0].lessons.find(lesson => lesson.id === row.lessonId).title,
      teacherId: 'gv2', roomId: 'san', room: 'Sân', campus: 'Âu Cơ'
    }))
  }));
  return { schemaVersion: 1, rosterVersion: 1, classes, teachers, programs, rooms, weeks };
}

function feeds() {
  const db = draft();
  return db.weeks.map(week => {
    const feed = Feed.create(db, week.id, MONDAY.toISOString());
    for (const entry of feed.data.weeks[0].entries) if (entry.classId === 'ktn85') {
      entry.classAlias = 'GDTC KTN 85A';
      entry.linkedClassNames = ['E696'];
    }
    return feed;
  });
}

/* Phản hồi API theo tháng: tháng 12/2026 đã phát hành, các tháng khác chưa. */
function response(month) {
  return month === MONTH ? { month, published: true, feeds: feeds(), demo: false } : { month, published: false, feeds: [], demo: false };
}

module.exports = { MONTH, feeds, response };
