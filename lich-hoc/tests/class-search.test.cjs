'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const Weeks = require('../weeks.js');

test('Tra cứu lịch theo một phần mã lớp hoặc tên Kiến thức nghề viết tắt', () => {
  assert.equal(Weeks.matchesClassSearch('E696', '696'), true);
  assert.equal(Weeks.matchesClassSearch('E696', 'Lớp e-69'), true);
  assert.equal(Weeks.matchesClassSearch('Kiến thức nghề 85A', 'KTN 85A'), true);
  assert.equal(Weeks.matchesClassSearch('Kiến thức nghề 85A', 'ktn 85'), true);
  assert.equal(Weeks.matchesClassSearch('KTN 85A', 'kiến thức nghề 85'), true);
  assert.equal(Weeks.matchesClassSearch('KTN 85A', 'thức nghề'), true);
  assert.equal(Weeks.matchesClassSearch('Kiến thức nghề 85B', 'KTN 85A'), false);
  assert.equal(Weeks.matchesClassSearch('E696', '   '), false);
});
