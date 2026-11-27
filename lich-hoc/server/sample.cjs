'use strict';
const Weeks = require('../weeks.js');

module.exports = function sample(now) {
  const dates = Weeks.windowFor(Weeks.today(now));
  const classes = [
    { id: 'e696', name: 'E696', active: true, programId: 'TTS', baseline: 0 },
    { id: 'e697', name: 'E697', active: true, programId: 'TTS', baseline: 0 }
  ];
  const teachers = [
    { id: 'gv1', name: 'Cô Minh Anh (mẫu)', active: true },
    { id: 'gv2', name: 'Thầy Hoàng Nam (mẫu)', active: true }
  ];
  const programs = [{ id: 'TTS', name: 'Thực tập sinh', lessons: [
    { id: '5s', title: 'Thực hành 5S', periods: 2 },
    { id: 'baocao', title: 'Cách báo cáo trong công việc', periods: 2 },
    { id: 'nhom', title: 'Phối hợp làm việc nhóm', periods: 2 }
  ] }];
  const rooms = [
    { id: 'ac301', name: '301', campus: 'Âu Cơ', active: true },
    { id: 'ab202', name: '202', campus: 'AB2', active: true }
  ];
  const weeks = [dates.current, dates.next].map((start, index) => ({
    id: 'week-' + start, start, updatedAt: now.toISOString(), greetings: [],
    entries: [
      { day: 0, start: 1, classId: 'e696', lessonId: index ? 'nhom' : '5s', roomIndex: 0 },
      { day: 2, start: 5, classId: 'e696', lessonId: 'baocao', roomIndex: 1 },
      { day: 3, start: 3, classId: 'e697', lessonId: '5s', roomIndex: 0 }
    ].map(({ day, start, classId, lessonId, roomIndex }, i) => ({
      id: 'sample-' + i, status: 'planned', day, start, end: start + 1, classId, lessonId,
      title: programs[0].lessons.find(lesson => lesson.id === lessonId).title,
      teacherId: teachers[roomIndex].id, roomId: rooms[roomIndex].id, room: rooms[roomIndex].name,
      campus: rooms[roomIndex].campus, demo: true
    }))
  }));
  return { schemaVersion: 1, rosterVersion: 1, classes, teachers, programs, rooms, weeks };
};
