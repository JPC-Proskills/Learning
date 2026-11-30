'use strict';
/* PS1.4.13 · Kiểm thử giao diện mục Lịch học với hai tuần đã phát hành (cần Playwright + Chromium).
   Chạy từ thư mục gốc: node lich-hoc/tests/two-weeks.ui.cjs [thư-mục-lưu-ảnh]
   API lịch được giả lập bằng page.route; đồng hồ trình duyệt cố định 09:00 thứ Hai 30/11/2026 giờ Việt Nam. */
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { CURRENT, NEXT, MONDAY, feeds } = require('./two-weeks-fixture.cjs');

const root = path.resolve(__dirname, '../..');
const shots = process.argv[2];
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
  let api = { feeds: feeds(), demo: false };
  const results = [];
  async function scenario(name, fn) {
    const context = await browser.newContext({ viewport: { width: 400, height: 860 }, serviceWorkers: 'block', reducedMotion: 'reduce', deviceScaleFactor: shots ? 2 : 1 });
    const page = await context.newPage();
    await page.clock.setFixedTime(MONDAY);
    await page.addInitScript(() => {
      localStorage.setItem('ps.profile', JSON.stringify({ name: 'Nguyễn Văn An', by: '2004', cls: 'E696' }));
      sessionStorage.setItem('ps.tab', 'lich'); // mở tab Lịch học như khi học viên chạm tab
    });
    await page.route('**/lich-hoc/api/schedule', route => route.fulfill({ contentType: 'application/json', body: JSON.stringify(api) }));
    // PS1.4.14: Lớp của tôi tải thêm GDTC theo tháng; ở đây tháng nào cũng chưa phát hành (xem gdtc-month.ui.cjs).
    await page.route('**/lich-hoc/api/physical-month?*', route => route.fulfill({ contentType: 'application/json',
      body: JSON.stringify({ month: new URL(route.request().url()).searchParams.get('month'), published: false, feeds: [], demo: false }) }));
    try { await fn(page); results.push('ok   ' + name); }
    catch (err) { results.push('FAIL ' + name + '\n     ' + err.message.split('\n')[0]); process.exitCode = 1; }
    finally { await context.close(); }
  }
  const open = async page => {
    await page.goto(base);
    await page.waitForSelector('#ps-official-schedule .psc-heading h2');
    await page.waitForFunction(() => !/Đang tải/.test(document.getElementById('ps-official-schedule').textContent));
  };
  const text = (page, sel) => page.locator('#ps-official-schedule ' + sel).allInnerTexts();
  const heading = async page => (await text(page, '.psc-heading h2'))[0];
  const subtitle = async page => (await text(page, '.psc-heading p'))[0];
  const lessons = async page => (await text(page, '.psc-row .psc-info > b'));
  const tags = async page => [...new Set(await text(page, '.psc-row .psc-tag'))].sort();
  const reload = page => page.evaluate(() => window.dispatchEvent(new Event('online'))).then(() => page.waitForTimeout(400));
  const mode = (page, label) => page.locator('#ps-official-schedule .psc-switch button', { hasText: label }).click();
  const shot = async (page, file) => { if (!shots) return; await page.waitForTimeout(800); await page.locator('#ps-official-schedule').screenshot({ path: path.join(shots, file) }); };

  await scenario('30/11: mặc định tuần hiện tại (Kỹ năng), chuyển được sang tuần kế tiếp (GDTC)', async page => {
    api = { feeds: feeds().reverse(), demo: false }; // API cũ trả tuần kế tiếp trước: giao diện vẫn mở tuần hiện tại
    await open(page);
    assert.equal(await heading(page), '30/11 – 06/12/2026');
    assert.match(await subtitle(page), /^Tuần hiện tại · Cập nhật lúc/);
    const options = await page.locator('#ps-schedule-week option').allInnerTexts();
    assert.deepEqual(options, ['Tuần hiện tại · 30/11 – 06/12/2026', 'Tuần kế tiếp · 07/12 – 13/12/2026']);
    assert.equal(await page.locator('#ps-schedule-week').inputValue(), CURRENT);
    assert.deepEqual(await lessons(page), ['Thực hành 5S', 'Cách báo cáo trong công việc']); // Lớp của tôi: E696
    assert.deepEqual(await tags(page), ['Kỹ năng']);
    await shot(page, '1-tuan-hien-tai.png');
    await page.selectOption('#ps-schedule-week', NEXT);
    assert.equal(await heading(page), '07/12 – 13/12/2026');
    assert.match(await subtitle(page), /^Tuần kế tiếp · /);
    assert.deepEqual(await lessons(page), []); // Lớp của tôi chỉ lấy Kỹ năng theo tuần; GDTC theo tháng (chưa phát hành)
    assert.ok((await text(page, '.psc-empty')).includes('Lịch GDTC tháng này chưa được phát hành.'));
    await shot(page, '2-tuan-ke-tiep.png');
    await mode(page, 'Lịch tuần');
    assert.deepEqual(await lessons(page), ['Bóng chuyền', 'Chạy bền']);
    assert.equal(await page.locator('#ps-schedule-group').count(), 0); // bỏ Nhóm lịch theo
    await mode(page, 'Tra cứu');
    await page.fill('#ps-schedule-search input[name="q"]', '697');
    assert.deepEqual(await lessons(page), ['Chạy bền']);
    await page.selectOption('#ps-schedule-week', CURRENT);
    assert.equal(await page.locator('#ps-schedule-search input[name="q"]').inputValue(), '697');
    assert.deepEqual(await lessons(page), ['Thực hành 5S']);
    await mode(page, 'Lớp của tôi');
    await page.selectOption('#ps-schedule-week', NEXT);
    await page.selectOption('#ps-schedule-week', CURRENT);
    assert.deepEqual(await lessons(page), ['Thực hành 5S', 'Cách báo cáo trong công việc']);
  });

  await scenario('Tải lại khi đang xem tuần kế tiếp: giữ tuần kế tiếp; tuần đó bị gỡ thì về tuần hiện tại', async page => {
    api = { feeds: feeds(), demo: false };
    await open(page);
    await mode(page, 'Lịch tuần');
    await page.selectOption('#ps-schedule-week', NEXT);
    api = { feeds: feeds(undefined, '2026-11-30T02:30:00.000Z'), demo: false }; // Giáo vụ phát hành lại cả hai tuần
    await reload(page);
    assert.match(await subtitle(page), /^Tuần kế tiếp · Cập nhật lúc 09:30/);
    assert.equal(await page.locator('#ps-schedule-week').inputValue(), NEXT);
    assert.deepEqual(await lessons(page), ['Bóng chuyền', 'Chạy bền']);
    api = { feeds: feeds({ [CURRENT]: ['kn'] }), demo: false };
    await reload(page);
    assert.equal(await heading(page), '30/11 – 06/12/2026');
    assert.equal(await page.locator('#ps-schedule-week').count(), 0);
  });

  await scenario('Tải lại khi chưa tự chọn tuần: vẫn ở tuần hiện tại', async page => {
    api = { feeds: feeds({ [NEXT]: ['tc'] }), demo: false };
    await open(page);
    assert.equal(await heading(page), '07/12 – 13/12/2026');
    api = { feeds: feeds(), demo: false };
    await reload(page);
    assert.equal(await heading(page), '30/11 – 06/12/2026');
  });

  await scenario('Hai môn cùng tuần: một tuần, đủ Kỹ năng và Thể chất, không có ô Chọn tuần', async page => {
    api = { feeds: feeds({ [CURRENT]: ['kn', 'tc'] }), demo: false };
    await open(page);
    assert.equal(await page.locator('#ps-schedule-week').count(), 0);
    assert.deepEqual(await lessons(page), ['Thực hành 5S', 'Cách báo cáo trong công việc']); // Thể chất nằm ở khối tháng
    assert.deepEqual(await tags(page), ['Kỹ năng']);
    await mode(page, 'Lịch tuần');
    assert.equal((await lessons(page)).length, 5);
    await page.locator('[data-ps-sched-kind="kn"]').click();
    assert.deepEqual(await tags(page), ['Kỹ năng']);
    assert.equal((await lessons(page)).length, 3);
    await page.locator('[data-ps-sched-kind="tc"]').click();
    assert.deepEqual(await lessons(page), ['Bóng chuyền', 'Chạy bền']);
    await page.locator('[data-ps-sched-kind="all"]').click();
    assert.equal((await lessons(page)).length, 5);
    await shot(page, '3-hai-mon-cung-tuan.png');
  });

  await scenario('Chỉ tuần kế tiếp đã phát hành: mở tuần kế tiếp', async page => {
    api = { feeds: feeds({ [NEXT]: ['tc'] }), demo: false };
    await open(page);
    assert.equal(await heading(page), '07/12 – 13/12/2026');
    assert.match(await subtitle(page), /^Tuần kế tiếp · /);
    assert.equal(await page.locator('#ps-schedule-week').count(), 0);
  });

  await scenario('Chưa tuần nào có lịch: giữ thông báo như cũ', async page => {
    api = { feeds: [], demo: false };
    await open(page);
    assert.equal(await heading(page), 'Lịch đã phát hành');
    assert.equal((await text(page, '.psc-empty'))[0], 'Chưa có lịch học được phát hành.');
  });

  await browser.close();
  server.close();
  console.log(results.join('\n'));
}

main().catch(err => { console.error(err); process.exitCode = 1; });
