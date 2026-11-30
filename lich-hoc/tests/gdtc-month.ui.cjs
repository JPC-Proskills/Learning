'use strict';
/* PS1.4.14 · Kiểm thử giao diện Lịch GDTC theo tháng (cần Playwright + Chromium).
   Chạy từ thư mục gốc: node lich-hoc/tests/gdtc-month.ui.cjs [thư-mục-lưu-ảnh]
   API lịch tuần và API tháng được giả lập bằng page.route. */
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { MONDAY, feeds: weekFeeds } = require('./two-weeks-fixture.cjs');
const { response } = require('./gdtc-month-fixture.cjs');

const root = path.resolve(__dirname, '../..');
const shots = process.argv[2];
const SATURDAY = new Date('2026-12-05T02:00:00Z'); // 09:00 thứ Bảy 05/12/2026 giờ Việt Nam, vẫn trong tuần 30/11
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };

function serve() {
  const server = http.createServer((req, res) => {
    let file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}

async function main() {
  const server = await serve();
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch();
  const results = [];
  /* opts: now (giờ trình duyệt), cls (lớp trong hồ sơ), monthApi(month) → JSON | null (null = lỗi mạng). */
  async function scenario(name, opts, fn) {
    const context = await browser.newContext({ viewport: { width: 400, height: 860 }, serviceWorkers: 'block', reducedMotion: 'reduce', deviceScaleFactor: shots ? 2 : 1 });
    const page = await context.newPage();
    const state = { monthApi: opts.monthApi || response, requests: [] };
    await page.clock.setFixedTime(opts.now || MONDAY);
    await page.addInitScript(cls => {
      localStorage.setItem('ps.profile', JSON.stringify({ name: 'Nguyễn Văn An', by: '2004', cls }));
      sessionStorage.setItem('ps.tab', 'lich');
    }, opts.cls || 'E696');
    await page.route('**/lich-hoc/api/schedule', route => route.fulfill({ contentType: 'application/json',
      body: JSON.stringify({ feeds: weekFeeds({ '2026-11-30': ['kn', 'tc'], '2026-12-07': ['kn'] }), demo: false }) }));
    await page.route('**/lich-hoc/api/physical-month?*', route => {
      const month = new URL(route.request().url()).searchParams.get('month');
      state.requests.push(month);
      const body = state.monthApi(month);
      return body ? route.fulfill({ contentType: 'application/json', body: JSON.stringify(body) }) : route.abort('internetdisconnected');
    });
    try { await fn(page, state); results.push('ok   ' + name); }
    catch (err) { results.push('FAIL ' + name + '\n     ' + err.message.split('\n')[0]); process.exitCode = 1; }
    finally { await context.close(); }
  }
  const sched = '#ps-official-schedule ';
  const open = async page => {
    await page.goto(base);
    await page.waitForSelector(sched + '.psc-heading h2');
    await page.waitForFunction(() => !/Đang tải/.test(document.getElementById('ps-official-schedule').textContent));
  };
  const text = (page, sel) => page.locator(sched + sel).allInnerTexts();
  const monthBlock = sched + '.psc-block.k-tc ';
  const monthLessons = page => text(page, '.psc-block.k-tc .psc-row .psc-info > b');
  const monthDays = page => text(page, '.psc-block.k-tc .psc-day h3');
  const monthEmpty = async page => (await text(page, '.psc-block.k-tc .psc-empty'))[0];
  const skillLessons = page => text(page, '.psc-block.k-kn .psc-row .psc-info > b');
  const lessons = page => text(page, '.psc-row .psc-info > b');
  const mode = (page, label) => page.locator(sched + '.psc-switch button', { hasText: label }).click();
  const shot = async (page, file) => { if (!shots) return; await page.waitForTimeout(800); await page.locator('#ps-official-schedule').screenshot({ path: path.join(shots, file) }); };
  const settle = page => page.waitForFunction(() => !/Đang tải lịch GDTC/.test(document.getElementById('ps-official-schedule').textContent));

  await scenario('30/11: Lớp của tôi = Kỹ năng tuần này + GDTC tháng 11 (chưa phát hành); chuyển sang 12/2026', {}, async (page, state) => {
    await open(page);
    await settle(page);
    assert.deepEqual(await skillLessons(page), ['Thực hành 5S', 'Cách báo cáo trong công việc']); // GDTC tuần không lặp ở khối Kỹ năng
    assert.equal(await page.locator('#ps-schedule-month').innerText(), '11/2026');
    assert.equal(await monthEmpty(page), 'Lịch GDTC tháng này chưa được phát hành.');
    assert.deepEqual(state.requests, ['2026-11']);
    await page.locator(monthBlock + '[data-ps-sched-month="1"]').click();
    await settle(page);
    assert.equal(await page.locator('#ps-schedule-month').innerText(), '12/2026');
    assert.deepEqual(await monthLessons(page), ['Khởi động an toàn', 'Bóng chuyền', 'Kéo co ghép lớp', 'Thể lực cuối năm']);
    assert.deepEqual(await monthDays(page), ['Thứ Ba · 01/12', 'Thứ Ba · 08/12', 'Thứ Tư · 16/12', 'Thứ Năm · 24/12']);
    await shot(page, 'gdtc-1-thang-12.png');
    await page.locator(monthBlock + '[data-ps-sched-month="1"]').click();
    await settle(page);
    assert.equal(await monthEmpty(page), 'Lịch GDTC tháng 01/2027 chưa được phát hành.');
    await page.locator(monthBlock + '[data-ps-sched-month="-1"]').click();
    assert.equal((await monthLessons(page)).length, 4); // tháng đã tải giữ trong bộ nhớ
  });

  await scenario('05/12: mặc định tháng 12; tuần giao tháng 30/11 có buổi 01/12; buổi 24/12 ngoài hai tuần mở được chi tiết', { now: SATURDAY }, async page => {
    await open(page);
    await settle(page);
    assert.equal(await page.locator('#ps-schedule-month').innerText(), '12/2026');
    assert.match((await text(page, '.psc-block.k-tc h3'))[0], /Tháng này/);
    assert.deepEqual(await monthLessons(page), ['Khởi động an toàn', 'Bóng chuyền', 'Kéo co ghép lớp', 'Thể lực cuối năm']);
    const row = page.locator(monthBlock + '.psc-row', { hasText: 'Thể lực cuối năm' });
    assert.match(await row.innerText(), /Âu Cơ · Phòng Sân/);
    assert.match(await row.innerText(), /Tiết 3–4/);
    await row.click();
    const dialog = page.locator('.psc-lesson');
    await dialog.waitFor();
    assert.match(await dialog.innerText(), /Thứ Năm · 24\/12/);
    assert.match(await dialog.innerText(), /Thể chất/);
  });

  await scenario('Lớp E697: chỉ buổi của E697 trong tháng 12', { now: SATURDAY, cls: 'E697' }, async page => {
    await open(page);
    await settle(page);
    assert.deepEqual(await monthLessons(page), ['Chạy bền', 'Bơi lội']);
  });

  await scenario('Tháng đã phát hành nhưng lớp không có buổi', { now: SATURDAY, cls: 'E695' }, async page => {
    await open(page);
    await settle(page);
    assert.equal(await monthEmpty(page), 'Lớp của bạn không có lịch GDTC trong tháng này.');
  });

  await scenario('Lỗi mạng: báo lỗi, nút Thử lại tải được', { now: SATURDAY, monthApi: () => null }, async (page, state) => {
    await open(page);
    await settle(page);
    assert.match(await monthEmpty(page), /^Chưa tải được lịch GDTC tháng này/);
    assert.deepEqual(await monthLessons(page), ['Bóng chuyền']); // tạm lấy GDTC của lớp từ lịch tuần đã phát hành (tuần 30/11)
    state.monthApi = response;
    await page.locator(monthBlock + '[data-ps-sched-month-retry]').click();
    await settle(page);
    await page.waitForFunction(() => document.querySelectorAll('.psc-block.k-tc .psc-row').length === 4);
    assert.equal(await page.locator(monthBlock + '[data-ps-sched-month-retry]').count(), 0);
  });

  await scenario('Tra cứu: tìm cả Kỹ năng tuần này và GDTC cả tháng', { now: SATURDAY }, async page => {
    await open(page);
    await settle(page);
    await mode(page, 'Tra cứu');
    assert.match((await text(page, '.psc-scope'))[0], /lịch Thể chất tháng 12\/2026/);
    await page.fill('#ps-schedule-search input[name="q"]', 'bơi');
    assert.deepEqual(await lessons(page), ['Bơi lội']);
    await page.fill('#ps-schedule-search input[name="q"]', 'E696');
    // Tuần đang xem lấy từ lịch tuần (cả GDTC 01/12 của tuần đó); các ngày khác trong tháng lấy từ API tháng.
    assert.deepEqual(await lessons(page), ['Thực hành 5S', 'Bóng chuyền', 'Cách báo cáo trong công việc',
      'Bóng chuyền', 'Kéo co ghép lớp', 'Thể lực cuối năm']);
    await page.locator(sched + '[data-ps-sched-view]').click(); // lưới tuần: buổi ngoài tuần vẫn hiện bên dưới
    assert.match((await text(page, '.psc-sub'))[0], /Các tuần khác/);
    assert.equal(await page.locator(sched + '.psc-grid .psc-row').count(), 3);
  });

  await scenario('Lịch tuần: 3 nút lọc, không còn Nhóm lịch theo', { now: SATURDAY }, async page => {
    await open(page);
    await mode(page, 'Lịch tuần');
    assert.equal(await page.locator('#ps-schedule-group').count(), 0);
    assert.deepEqual(await text(page, '.psc-filter button'), ['Tất cả lịch', 'Kỹ năng', 'Thể chất']);
    assert.equal((await lessons(page)).length, 5);
    await page.locator('[data-ps-sched-kind="tc"]').click();
    assert.deepEqual(await lessons(page), ['Bóng chuyền', 'Chạy bền']);
    await shot(page, 'gdtc-2-loc-the-chat.png');
  });

  await browser.close();
  server.close();
  console.log(results.join('\n'));
}

main().catch(err => { console.error(err); process.exitCode = 1; });
