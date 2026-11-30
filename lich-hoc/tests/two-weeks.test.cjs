'use strict';
/* PS1.4.13 · Hai tuần đã phát hành. Chạy: node --test lich-hoc/tests/two-weeks.test.cjs */
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { once } = require('node:events');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const Weeks = require('../weeks.js');
const { createServer } = require('../server/start.cjs');
const { CURRENT, NEXT, MONDAY, feeds } = require('./two-weeks-fixture.cjs');

const today = Weeks.today(MONDAY);
const titles = feed => feed.data.weeks[0].entries.map(row => row.title.split(' (')[0]);

test('Ngày giờ Việt Nam: 00:00 thứ Hai 30/11 là tuần 30/11, tuần kế tiếp 07/12', () => {
  assert.equal(Weeks.today(new Date('2026-11-29T17:00:00Z')), '2026-11-30');
  assert.equal(Weeks.today(new Date('2026-11-29T16:59:59Z')), '2026-11-29');
  assert.deepEqual(Weeks.windowFor(today), { current: CURRENT, next: NEXT, overlap: false });
  assert.equal(Weeks.relation(CURRENT, today), 'current');
  assert.equal(Weeks.relation(NEXT, today), 'next');
  assert.equal(Weeks.relation('2026-11-23', today), '');
});

test('30/11/2026: Kỹ năng tuần hiện tại và GDTC tuần kế tiếp đều hiện, mặc định tuần hiện tại', () => {
  for (const day of [today, '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']) {
    const shown = Weeks.visible(feeds(), day);
    assert.deepEqual(shown.map(Weeks.start), [CURRENT, NEXT], day);
    assert.equal(Weeks.defaultWeek(shown, day), CURRENT, day);
  }
  const [kn, tc] = Weeks.visible(feeds(), today);
  assert.deepEqual(titles(kn), ['Thực hành 5S', 'Cách báo cáo trong công việc', 'Thực hành 5S']);
  assert.deepEqual(titles(tc), ['GDTC_Bóng chuyền', 'GDTC_Chạy bền']);
  // Thứ tự bản phát hành không quan trọng (API cũ trả tuần kế tiếp trước).
  assert.deepEqual(Weeks.visible(feeds().reverse(), today).map(Weeks.start), [CURRENT, NEXT]);
});

test('Hai môn cùng tuần: một tuần có cả Kỹ năng và GDTC', () => {
  const shown = Weeks.visible(feeds({ [CURRENT]: ['kn', 'tc'] }), today);
  assert.deepEqual(shown.map(Weeks.start), [CURRENT]);
  assert.equal(shown[0].data.weeks[0].entries.length, 5);
  assert.ok(titles(shown[0]).includes('GDTC_Bóng chuyền') && titles(shown[0]).includes('Thực hành 5S'));
});

test('Chỉ một tuần có lịch: mở đúng tuần đó; không tuần nào: rỗng', () => {
  const onlyNext = Weeks.visible(feeds({ [NEXT]: ['tc'] }), today);
  assert.deepEqual(onlyNext.map(Weeks.start), [NEXT]);
  assert.equal(Weeks.defaultWeek(onlyNext, today), NEXT);
  const onlyCurrent = Weeks.visible(feeds({ [CURRENT]: ['kn'] }), today);
  assert.equal(Weeks.defaultWeek(onlyCurrent, today), CURRENT);
  assert.deepEqual(Weeks.visible([], today), []);
  assert.equal(Weeks.defaultWeek([], today), '');
  // Tuần đã qua không hiện cho học viên.
  assert.deepEqual(Weeks.visible(feeds({ '2026-11-23': ['kn'] }), today), []);
});

test('Trùng tuần: lấy bản phát hành mới nhất', () => {
  const older = feeds({ [CURRENT]: ['kn'] }, '2026-11-29T10:00:00.000Z')[0];
  const newer = feeds({ [CURRENT]: ['kn', 'tc'] }, '2026-11-30T01:00:00.000Z')[0];
  assert.equal(Weeks.visible([older, newer], today)[0], newer);
  assert.equal(Weeks.visible([newer, older], today)[0], newer);
});

test('API /lich-hoc/api/schedule trả đủ hai tuần đã phát hành vào thứ Hai 30/11', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'proskills-two-weeks-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const origin = 'https://proskills.example', password = 'temporary-test-password';
  let now = MONDAY;
  const server = await createServer({ password, origin, dataDir: dir, clock: () => now });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port + '/lich-hoc/api/';
  const post = (endpoint, body, cookie) => fetch(base + endpoint, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin, ...(cookie && { Cookie: cookie }) },
    body: JSON.stringify(body)
  });
  const weeks = async () => (await (await fetch(base + 'schedule')).json()).feeds.map(Weeks.start);
  const cookie = (await post('login', { password })).headers.get('set-cookie').split(';')[0];

  const [kn, tc] = feeds();
  assert.equal((await post('publish', kn, cookie)).status, 200);
  assert.deepEqual(await weeks(), [CURRENT]);
  assert.equal((await post('publish', tc, cookie)).status, 200);
  assert.deepEqual(await weeks(), [CURRENT, NEXT]); // quy tắc cũ chỉ trả [NEXT]
  now = new Date('2026-12-04T10:00:00Z'); // thứ Sáu 04/12: vẫn đủ hai tuần
  assert.deepEqual(await weeks(), [CURRENT, NEXT]);
  now = new Date('2026-12-06T17:00:00Z'); // thứ Hai 07/12: tuần 30/11 đã qua
  assert.deepEqual(await weeks(), [NEXT]);
});
