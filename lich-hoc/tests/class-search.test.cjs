'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const Weeks = require('../weeks.js');

test('Tra cứu lịch theo một phần mã lớp hoặc tên Kiến thức nghề viết tắt', () => {
  assert.equal(Weeks.matchesClassSearch('E696', '696'), true);
  for (const query of ['ESU696', 'ESU 696', 'E696', 'E 696']) {
    assert.equal(Weeks.matchesClassSearch('ESU 696', query), true);
    assert.equal(Weeks.matchesClassSearch('E 696', query), true);
    assert.equal(Weeks.matchClass([{ id: 'e696', name: 'E 696' }], query).id, 'e696');
  }
  assert.equal(Weeks.matchesClassSearch('KN04', 'KN 04'), true);
  assert.equal(Weeks.matchesClassSearch('TL04', 'TL 04'), true);
  assert.equal(Weeks.matchesClassSearch('KS696', 'ESU696'), false);
  assert.equal(Weeks.matchesClassSearch('E696', 'Lớp e-69'), true);
  assert.equal(Weeks.matchesClassSearch('Kiến thức nghề 85A', 'KTN 85A'), true);
  assert.equal(Weeks.matchesClassSearch('Kiến thức nghề 85A', 'ktn 85'), true);
  assert.equal(Weeks.matchesClassSearch('KTN 85A', 'kiến thức nghề 85'), true);
  assert.equal(Weeks.matchesClassSearch('KTN 85A', 'thức nghề'), true);
  assert.equal(Weeks.matchesClassSearch('Kiến thức nghề 85B', 'KTN 85A'), false);
  assert.equal(Weeks.matchesClassSearch('E696', '   '), false);
});

test('Lớp của tôi nhận mã rút gọn và bỏ qua kết quả không duy nhất', () => {
  const classes = [
    { id: 'e696', name: 'E696' },
    { id: '85a', name: 'Kiến thức nghề 85A' },
    { id: '85a1', name: 'Kiến thức nghề 85A1' },
    { id: '85b', name: 'Kiến thức nghề 85B' }
  ];
  assert.equal(Weeks.matchProfileClass(classes, '696')?.id, 'e696');
  assert.equal(Weeks.matchProfileClass(classes, '85A', true)?.id, '85a');
  assert.equal(Weeks.matchProfileClass(classes, '85A')?.id, '85a');
  assert.equal(Weeks.matchProfileClass(classes, 'KTN 85A')?.id, '85a');
  assert.equal(Weeks.matchProfileClass(classes, 'E69')?.id, 'e696');
  assert.equal(Weeks.matchProfileClass(classes, 'KTN 85', true), null);
  assert.equal(Weeks.matchProfileClass([...classes, { id: 'n696', name: 'N696' }], '696'), null);
});

test('Lớp của tôi gộp các cách viết của cùng một lớp (E695, ESU 695)', () => {
  const ids = list => list.map(item => item.id).sort();
  const classes = [
    { id: 'a', name: 'ESU 695' },
    { id: 'b', name: 'E 695' },
    { id: 'c', name: 'E696' },
    { id: 'n', name: 'N696' },
    { id: 'k1', name: 'Kiến thức nghề 85B (Cơ khí - Khác)' },
    { id: 'k2', name: 'KTN 85B' }
  ];
  assert.deepEqual(ids(Weeks.matchProfileClasses(classes, 'E695')), ['a', 'b']);
  assert.deepEqual(ids(Weeks.matchProfileClasses(classes, '695')), ['a', 'b']);
  assert.deepEqual(ids(Weeks.matchProfileClasses(classes, 'ESU695')), ['a', 'b']);
  assert.deepEqual(ids(Weeks.matchProfileClasses(classes, '696')), []);
  assert.deepEqual(ids(Weeks.matchProfileClasses(classes, 'E696')), ['c']);
  assert.deepEqual(ids(Weeks.matchProfileClasses(classes, '85B', true)), ['k1', 'k2']);
  assert.deepEqual(ids(Weeks.matchProfileClasses([{ id: 'x', name: 'TL04' }], 'E695')), []);
  assert.deepEqual(ids(Weeks.matchProfileClasses(classes.map(c => ({ id: '@' + c.name, name: c.name })), 'e-695')), ['@E 695', '@ESU 695']);
});

test('Ô tra cứu thông minh tìm theo lớp, giáo viên, chuyên đề, thứ, ngày, tiết, cơ sở', () => {
  const lesson = {
    names: ['KN04 - ESU 695', 'KN04', 'ESU 695'],
    text: 'Cô Nguyễn Thị Trang GDTC_Các động tác nâng cao thể lực Âu Cơ 702 Âu Cơ · Phòng 702 Kiến thức nghề Thể chất',
    day: 2, date: '2026-12-02', start: 5, end: 6, time: '13:15 – 14:45'
  };
  const hit = q => Weeks.matchesLessonSearch(lesson, q, '2026-12-02');
  for (const q of ['695', 'E695', 'ESU 695', 'kn04', 'trang', 'cô trang', 'nguyen thi', 'thể lực', 'the luc', 'âu cơ',
    'phòng 702', 'thứ 4', 'Thứ Tư', 'T4', '02/12', '2/12', 'tiết 5', 'tiet 6', '13:15', '13', 'hôm nay', 'thể chất',
    'gdtc', 'trang thứ 4', 'TL04, 695', 'cô trang tiết 6']) assert.equal(hit(q), true, q);
  for (const q of ['', '696', 'thứ 5', 'T2', 'chủ nhật', '03/12', 'tiết 1', 'ngày mai', 'minh', 'trang thứ 5', 'phòng 701', '14:00'])
    assert.equal(hit(q), false, q);
  assert.equal(Weeks.matchesLessonSearch({ ...lesson, day: 6, date: '2026-12-06' }, 'chủ nhật', '2026-12-02'), true);
  assert.equal(Weeks.matchesLessonSearch(lesson, 'ngày mai', '2026-12-01'), true);
});
