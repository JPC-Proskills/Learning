'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { once } = require('node:events');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const Weeks = require('../weeks.js');
const Feed = require('../giao-vien/feed-core.js');
const sample = require('../server/sample.cjs');
const { createServer } = require('../server/start.cjs');

const friday = new Date('2026-11-27T03:00:00Z');
const current = '2026-11-23';
const next = '2026-11-30';
const origin = 'https://proskills.example';
const password = 'temporary-test-password';

test('Khớp đúng mã lớp và chỉ dùng mã rút gọn nếu duy nhất', () => {
  const classes = [{ id: 'a', name: 'E696' }, { id: 'b', name: 'E697' }];
  assert.equal(Weeks.matchClass(classes, '  Lớp e-696 ')?.id, 'a');
  assert.equal(Weeks.matchClass(classes, '696')?.id, 'a');
  assert.equal(Weeks.matchClass([...classes, { id: 'c', name: 'N696' }], '696'), null);
  assert.equal(Weeks.matchClass(classes, 'E69'), null);
  assert.equal(Weeks.matchClass(classes, ''), null);
});

test('PS1.4.13: tuần hiện tại và tuần kế tiếp đã phát hành đều hiện, mọi ngày trong tuần (giờ Việt Nam)', () => {
  const data = sample(friday);
  const feeds = data.weeks.map(w => Feed.create(data, w.id));
  const displayed = iso => Weeks.visible(feeds, Weeks.today(new Date(iso))).map(Weeks.start);
  assert.deepEqual(displayed('2026-11-22T17:00:00Z'), [current, next]); // 00:00 thứ Hai 23/11
  assert.deepEqual(displayed('2026-11-26T16:59:59Z'), [current, next]);
  assert.deepEqual(displayed('2026-11-26T17:00:00Z'), [current, next]);
  assert.deepEqual(displayed('2026-11-28T17:00:00Z'), [current, next]); // Chủ nhật 29/11
  assert.deepEqual(displayed('2026-11-29T16:59:59Z'), [current, next]); // 23:59 Chủ nhật 29/11
  assert.deepEqual(displayed('2026-11-29T17:00:00Z'), [next]);          // thứ Hai 30/11: 23/11 đã qua
  assert.deepEqual(displayed('2026-12-06T17:00:00Z'), []);
  assert.deepEqual(Weeks.visible(feeds.slice(0, 1), '2026-11-29').map(Weeks.start), [current]);
  assert.equal(Weeks.defaultWeek(Weeks.visible(feeds, '2026-11-26'), '2026-11-26'), current);
});

test('Phát hành qua HTTP, chỉ nhận người đăng nhập và giữ lịch sau khi khởi động lại', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'proskills-schedule-test-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  let now = friday;
  const options = { password, origin, dataDir: dir, clock: () => now };
  let server;
  let base;
  async function start() {
    server = await createServer(options);
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    base = 'http://127.0.0.1:' + server.address().port + '/lich-hoc/api/';
  }
  async function stop() {
    if (!server?.listening) return;
    const closed = once(server, 'close');
    server.close();
    await closed;
  }
  t.after(stop);
  await start();

  const post = (endpoint, body, cookie, requestOrigin = origin) => fetch(base + endpoint, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: requestOrigin, ...(cookie && { Cookie: cookie }) },
    body: JSON.stringify(body)
  });
  const get = () => fetch(base + 'schedule');
  const visible = async () => (await (await get()).json()).feeds.map(Weeks.start);
  assert.deepEqual(await visible(), []);
  assert.equal((await get()).headers.get('access-control-allow-origin'), '*');
  assert.equal((await post('publish', {})).status, 401);
  assert.equal((await post('login', { password }, null, 'https://other.example')).status, 403);
  assert.equal((await post('login', { password: 'wrong' })).status, 401);

  const login = await post('login', { password });
  assert.equal(login.status, 200);
  const setCookie = login.headers.get('set-cookie');
  assert.match(setCookie, /HttpOnly; SameSite=Strict; Secure/);
  const cookie = setCookie.split(';')[0];
  assert.equal((await post('publish', {}, cookie)).status, 400);

  const draft = sample(friday);
  const demoFeed = Feed.create(draft, draft.weeks[0].id);
  assert.equal((await post('publish', demoFeed, cookie)).status, 422);
  for (const week of draft.weeks) for (const row of week.entries) delete row.demo;
  draft.weeks[0].entries[0].status = 'cancelled';
  draft.weeks[0].entries[1].note = 'Ghi chú nội bộ';
  const approved = draft.weeks.map(week => Feed.create(draft, week.id));
  assert.deepEqual(await visible(), []);

  for (const feed of approved) assert.equal((await post('publish', feed, cookie)).status, 200);
  assert.deepEqual(await visible(), [current, next]);
  const publicData = await (await get()).text();
  assert.ok(!publicData.includes('Ghi chú nội bộ') && !publicData.includes('"cancelled"'));
  assert.equal((await post('publish', approved[0], cookie)).status, 200);
  assert.deepEqual(await visible(), [current, next]);
  now = new Date('2026-11-28T17:00:00Z'); // Chủ nhật 29/11 vẫn thuộc tuần 23/11
  assert.deepEqual(await visible(), [current, next]);
  now = new Date('2026-11-29T17:00:00Z'); // thứ Hai 30/11
  assert.deepEqual(await visible(), [next]);

  await stop();
  await start();
  assert.deepEqual(await visible(), [next]);
  assert.equal((await post('publish', approved[1], cookie)).status, 401);
});

test('Bộ dữ liệu tháng 11 có đủ ba tuần và bảy chương trình đối chiếu', () => {
  const Workbook = require('../server/workbook.cjs');
  const Core = require('../giao-vien/core.js');
  const seed = Workbook.seed(friday, true);
  assert.equal(Core.validate(seed), true);
  assert.deepEqual(seed.weeks.map(week => [week.start, week.entries.length]), [
    ['2026-11-09', 34], ['2026-11-16', 43], ['2026-11-23', 32]
  ]);
  assert.deepEqual(seed.programs.map(program => [program.lessons.length,
    program.lessons.reduce((total, item) => total + item.periods, 0)]),
  [[25, 50], [30, 60], [18, 36], [20, 40], [17, 33], [17, 33], [18, 36]]);
  const service = seed.programs.find(program => program.id === 'KTN-DV');
  assert.ok(service.lessons.every(item => item.periods === 2));
  const [ktn, japanese] = [Weeks.matchClass(seed.classes, ' KTN 85A ', true), Weeks.matchClass(seed.classes, 'E696')];
  assert.equal(ktn.name, 'Kiến thức nghề 85A');
  assert.equal(Weeks.matchClass(seed.classes, '85B', true).name, 'Kiến thức nghề 85B');
  assert.equal(japanese.name, 'E696');
  const entries = seed.weeks.at(-1).entries;
  assert.equal(entries.find(row => row.classId === ktn.id).locationText, 'Xem lịch học trên lịch GDTC');
  assert.equal(entries.find(row => row.classId === japanese.id).title, 'Pháp luật Nhật Bản & Việt Nam mà TTS cần hiểu rõ');
  const feeds = seed.weeks.map(week => Feed.create(seed, week.id));
  assert.deepEqual(Weeks.available(feeds, '2026-11-26', true).map(Weeks.start),
    ['2026-11-23', '2026-11-16', '2026-11-09']);
  assert.deepEqual(Weeks.available(feeds, '2026-11-26', false).map(Weeks.start), ['2026-11-23']);
});
