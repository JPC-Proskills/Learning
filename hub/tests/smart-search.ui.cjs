'use strict';
/* PS1.4.15 · Kiểm thử ô Tìm kiếm thông minh ở trang chủ (cần Playwright + Chromium).
   Chạy từ thư mục gốc: node hub/tests/smart-search.ui.cjs [thư-mục-lưu-ảnh]
   Lịch giả lập bằng page.route (dữ liệu lich-hoc/tests/*-fixture.cjs); đồng hồ 09:00 thứ Hai 30/11/2026 giờ Việt Nam. */
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { CURRENT, MONDAY, feeds } = require('../../lich-hoc/tests/two-weeks-fixture.cjs');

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

/* Lịch thử: tuần 30/11 có Kỹ năng + GDTC + một buổi ODEN · THT; dự kiến "Cách báo cáo" và "Kiểm tra cuối khóa" ở 2–3 tuần tới. */
function schedule() {
  const list = feeds({ [CURRENT]: ['kn', 'tc'] });
  const feed = list[0], data = feed.data;
  data.programs[0].lessons.push({ id: 'kt', title: 'Tổng kết khóa\nKiểm tra cuối khóa', periods: 2 });
  data.weeks[0].entries.push({ id: 'oden-1', day: 3, start: 9, end: 10, classId: 'e696', teacherId: 'gv1', room: 'Hội trường', campus: 'Âu Cơ',
    lessonId: '', lessonOffset: 0, title: 'ODEN · THT chia sẻ', status: 'planned' });
  feed.estimates = [
    { offset: 2, classId: 'e697', teacherId: 'gv1', campus: 'Âu Cơ', lessonId: 'baocao' },
    { offset: 3, classId: 'e696', teacherId: 'gv1', campus: 'Âu Cơ', lessonId: 'kt' }
  ];
  return { feeds: list, demo: false };
}

async function main() {
  const server = await serve();
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch();
  const results = [];
  async function scenario(name, fn, init) {
    const context = await browser.newContext({ viewport: { width: 400, height: 860 }, serviceWorkers: 'block', reducedMotion: 'reduce', deviceScaleFactor: shots ? 2 : 1 });
    const page = await context.newPage();
    await page.clock.setFixedTime(MONDAY);
    await page.addInitScript(([tk, pre]) => {
      localStorage.setItem('ps.profile', JSON.stringify({ name: 'Nguyễn Văn An', by: '2004', cls: 'E696' }));
      if (tk) localStorage.setItem('ps.mod.tk', JSON.stringify(tk));
      for (const key of Object.keys(pre || {})) localStorage.setItem(key, JSON.stringify(pre[key]));
    }, [(init && init.tk) || null, (init && init.pre) || null]);
    await page.route('**/lich-hoc/api/schedule', route => route.fulfill({ contentType: 'application/json', body: JSON.stringify(schedule()) }));
    await page.route('**/lich-hoc/api/physical-month?*', route => route.fulfill({ contentType: 'application/json',
      body: JSON.stringify({ month: new URL(route.request().url()).searchParams.get('month'), published: false, feeds: [], demo: false }) }));
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    try { await fn(page); assert.deepEqual(errors, []); results.push('ok   ' + name); }
    catch (err) { results.push('FAIL ' + name + '\n     ' + err.message.split('\n')[0]); process.exitCode = 1; }
    finally { await context.close(); }
  }
  async function search(page, q) {
    await page.goto(base + '?q=' + encodeURIComponent(q));
    await page.waitForSelector('#srhRes');
    await page.waitForFunction(() => window.PSOfficialSchedule && window.PSOfficialSchedule.ready());
    await page.waitForTimeout(300);
    return page.locator('#srhRes');
  }
  const heads = box => box.locator('.srh-h b').allInnerTexts();
  const shot = async (page, file) => { if (shots) await page.screenshot({ path: path.join(shots, file) }); };

  await scenario('Chuyên đề → buổi đã xếp từ hôm nay + tuần dự kiến (tìm lớp học bù), ra đầu tiên', async page => {
    const box = await search(page, 'cách báo cáo');
    assert.match((await heads(box))[0], /Chuyên đề · tìm lớp học bù/i);
    const text = await box.innerText();
    assert.match(text, /Cách báo cáo trong công việc/);
    assert.match(text, /Thứ Tư 02\/12 · 13:15/);
    assert.match(text, /Tuần 14\/12 – 20\/12/);
    assert.match(text, /Dự kiến · 2 tuần nữa/);
    assert.match(text, /E697/);
    await shot(page, 'search-1-hoc-bu.png');
    await box.locator('.srh-tp .srh-ls').first().click();
    await page.locator('.psc-lesson').waitFor();
  });

  await scenario('"kiểm tra" → Lịch kiểm tra gồm lớp dự kiến có kiểm tra', async page => {
    const box = await search(page, 'kiểm tra');
    assert.match((await heads(box))[0], /Lịch kiểm tra/i);
    assert.match(await box.innerText(), /Tổng kết khóa[\s\S]*Tuần 21\/12 – 27\/12[\s\S]*E696/);
  });

  await scenario('"học bù" → mở thẳng mục Tra cứu của Lịch học', async page => {
    await search(page, 'học bù');
    await page.waitForSelector('#ps-schedule-search', { timeout: 4000 });
    assert.equal(await page.locator('.psc-switch [aria-pressed="true"]').innerText(), 'Tra cứu');
    assert.match(await page.locator('#ps-official-schedule').innerText(), /Tìm lớp học bù/);
  });

  await scenario('"od", "hội trường" → lịch ODEN · THT và Viết bài thu hoạch', async page => {
    for (const q of ['od', 'hội trường', 'THT chia sẻ']) {
      const box = await search(page, q);
      const text = await box.innerText();
      assert.match(text, /ODEN · THT chia sẻ/, q);
      assert.match(text, /Viết bài thu hoạch/, q);
    }
  });

  await scenario('"động tác chống đẩy" → hướng dẫn TC01 mở thẳng động tác, có video; lịch vẫn ra trước', async page => {
    let box = await search(page, 'động tác chống đẩy');
    const link = box.locator('.srh-ex__go').first();
    assert.match(await link.innerText(), /Chống đẩy cơ bản/);
    assert.match(await link.getAttribute('href'), /tc01\/index\.html\?go=b2a&ex=pushup$/);
    assert.match(await box.locator('.srh-ex .srh-btn').first().getAttribute('href'), /youtube\.com\/watch\?v=tVW1z4NFHSg/);
    box = await search(page, 'động tác');
    assert.match((await heads(box))[0], /Huấn luyện thể chất/i);
    assert.ok(await box.locator('.srh-ex').count() >= 3);
    box = await search(page, 'động tác bóng chuyền'); // có buổi GDTC Bóng chuyền trong lịch: lịch ra trước
    assert.match((await heads(box))[0], /Buổi học trong lịch/i);
    assert.match(await box.innerText(), /Bóng chuyền/);
  });

  await scenario('Quy định Nhật: chưa học tới ải thì khóa, đã học thì hiện lời chú Tanaka', async page => {
    let box = await search(page, 'thẻ cư trú');
    assert.match(await box.locator('.srh-law').first().innerText(), /Thẻ cư trú[\s\S]*Ải 2/);
    assert.equal(await box.locator('.srh-law.is-lock').count() > 0, true);
  });
  await scenario('Quy định Nhật (đã học ải 2): hiện giải thích và nút học lại chặng', async page => {
    const box = await search(page, 'thẻ cư trú');
    const law = box.locator('details.srh-law').first();
    assert.match(await law.innerText(), /Chú Tanaka giải thích[\s\S]*200\.000 yên/i);
    assert.match(await law.locator('.srh-btn').getAttribute('href'), /tk\/index\.html\?go=a2\d$/);
    await shot(page, 'search-2-tanaka.png');
  }, { tk: { v: 1, gate: 1, done: { s1: 1, s2: 1, a11: 1, a12: 1, a13: 1, a21: 1 } } });

  await scenario('Thói quen Shin → mở thẳng Cách làm', async page => {
    let opened = '';
    await page.route('**/routine/index.html*', route => { opened = route.request().url(); return route.fulfill({ contentType: 'text/html', body: '<p>Shin</p>' }); });
    for (const [q, id] of [['đúng giờ', 'som'], ['dọn dẹp', '5s'], ['tiết kiệm tiền', 'chitieu'], ['căng thẳng', 'camxuc']]) {
      await search(page, q);
      const first = page.locator('#srhRes .srh-it').first();
      assert.match(await first.innerText(), /Cách làm/i, q);
      opened = '';
      await first.click();
      await page.waitForFunction(() => /routine/.test(location.pathname), null, { timeout: 4000 });
      assert.equal(new URL(opened).searchParams.get('how'), id, q);
    }
  });

  await scenario('"hôm nay học gì", "thứ 4 học gì" → buổi của lớp mình ngày đó', async page => {
    let box = await search(page, 'hôm nay học gì');
    assert.match((await heads(box))[0], /Lịch lớp bạn · Hôm nay · Thứ Hai 30\/11/i);
    assert.match(await box.innerText(), /Thực hành 5S/);
    assert.doesNotMatch(await box.locator('.srh-sec').first().innerText(), /Bóng chuyền|E697/); // chỉ lớp E696, ngày 30/11
    box = await search(page, 'thứ 4 học gì');
    assert.match((await heads(box))[0], /Thứ Tư 02\/12/i);
    assert.match(await box.innerText(), /Cách báo cáo trong công việc/);
  });

  await scenario('"xin nghỉ", "đi trễ" → buổi kế tiếp của lớp, thầy cô dạy, mẫu tin nhắn chép được', async page => {
    let box = await search(page, 'xin nghỉ');
    const msg = await box.locator('.srh-msg p').innerText();
    // 09:00 thứ Hai: buổi 5S (08:00–09:30) chưa xong nên vẫn là buổi gần nhất
    assert.match(msg, /^Em chào cô Minh Anh\. Em là Nguyễn Văn An, lớp E696\. Em xin phép nghỉ buổi “Thực hành 5S” thứ hai 30\/11 \(tiết 1–2\) vì \[lý do\]/);
    box = await search(page, 'đi trễ');
    assert.match(await box.locator('.srh-msg p').innerText(), /xin phép đến trễ[\s\S]*\[giờ\]/);
    assert.equal(await box.locator('[data-srh="copyleave"]').count(), 1);
    await shot(page, 'search-3-xin-phep.png');
  });

  await scenario('"chưa nộp" → khóa còn dở và hồ sơ chưa gửi', async page => {
    const box = await search(page, 'chưa nộp');
    const text = await box.innerText();
    assert.match(text, /CD01 · Career Design 1[\s\S]*3\/18 hoạt động/);
    assert.match(text, /Chưa gửi hồ sơ cho thầy cô lần nào/);
  }, { pre: { 'ps.unlock': { cd01: 1 }, 'ps.sum.cd01': { xp: 30, done: 3, total: 18, last: 1764460000000 } } });

  await scenario('Đau lưng, say nắng, ăn gì → bài TC01; ohayo, cảm ơn tiếng Nhật → câu tiếng Nhật', async page => {
    for (const [q, id] of [['đau lưng', 'y5'], ['say nắng', 'y2'], ['ăn gì', 'd1']]) {
      const box = await search(page, q);
      assert.match(await box.locator('.srh-ex__go').first().getAttribute('href'), new RegExp('tc01/index\\.html\\?go=' + id + '$'), q);
    }
    let box = await search(page, 'ohayo');
    assert.match(await box.locator('.srh-jp').first().innerText(), /おはようございます[\s\S]*Ohayō gozaimasu/);
    box = await search(page, 'cảm ơn tiếng Nhật');
    assert.match(await box.locator('.srh-jp').first().innerText(), /ありがとう/);
    assert.equal(await box.locator('[data-srh="share"]').count(), 1); // thầy cô chép liên kết kết quả
  });

  await scenario('Chuỗi ngày: ô ngày không viền, không chú thích', async page => {
    await page.goto(base);
    await page.waitForFunction(() => window.PSStreak);
    await page.evaluate(() => window.PSStreak.open());
    await page.waitForSelector('.sheet--stk .stk-c');
    assert.equal(await page.locator('.stk-leg, .stk-note').count(), 0);
    const shadow = await page.locator('.sheet--stk .stk-g--big .stk-c:not(.stk-c--pad)').first().evaluate(el => getComputedStyle(el).boxShadow);
    assert.equal(shadow, 'none');
    await page.waitForTimeout(1800); // chờ màn khởi động tắt
    await shot(page, 'streak.png');
  });

  await browser.close();
  server.close();
  console.log(results.join('\n'));
}

main().catch(err => { console.error(err); process.exitCode = 1; });
