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
