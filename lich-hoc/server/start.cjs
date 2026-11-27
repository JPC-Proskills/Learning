'use strict';
const http = require('node:http');
const { createHash, randomBytes, timingSafeEqual } = require('node:crypto');
const { createReadStream } = require('node:fs');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const Weeks = require('../weeks.js');
const Feed = require('../giao-vien/feed-core.js');
const Workbook = require('./workbook.cjs');

const root = path.resolve(__dirname, '../..');
const api = '/lich-hoc/api/';
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.webp': 'image/webp', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4', '.txt': 'text/plain; charset=utf-8'
};
const sessionAge = 8 * 60 * 60 * 1000;
const bodyLimit = 10 * 1024 * 1024;
const cookieName = 'ps_schedule';
const digest = value => createHash('sha256').update(value).digest();
const error = (status, message) => Object.assign(new Error(message), { status });

function json(res, status, value) {
  res.writeHead(status, { 'Content-Type': mime['.json'], 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(value));
}

async function readJson(req, maxSize) {
  if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) {
    throw error(415, 'Yêu cầu phải dùng dữ liệu JSON.');
  }
  const segments = [];
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > maxSize) {
      req.resume();
      throw error(413, 'Dữ liệu vượt quá dung lượng cho phép.');
    }
    segments.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(segments).toString()); }
  catch { throw error(400, 'Dữ liệu gửi lên không hợp lệ.'); }
}

function snapshot(input, now, demo) {
  try { Feed.validate(input); }
  catch { throw error(400, 'Lịch gửi lên không đúng cấu trúc.'); }
  if (!input.visibleWeekId) throw error(400, 'Hãy chọn một tuần để phát hành.');
  const start = Weeks.start(input);
  const { current, next } = Weeks.windowFor(Weeks.today(now));
  const demoArchive = demo && Workbook.seed(now, true).weeks.some(week => week.start === start);
  if (!demoArchive && start !== current && start !== next) {
    throw error(422, 'Chỉ phát hành được lịch tuần hiện tại hoặc tuần kế tiếp.');
  }
  if (!demo && input.data.weeks[0].entries.some(entry => entry.demo)) {
    throw error(422, 'Hãy bỏ các buổi minh họa trước khi phát hành lịch chính thức.');
  }
  // Rebuild from the approved schema. The server sets the publication time.
  const clean = Feed.create(input.data, input.visibleWeekId, now.toISOString());
  clean.estimates = input.estimates.map(item => item.topics
    ? { offset: item.offset, classId: item.classId, topics: item.topics }
    : { offset: item.offset, classId: item.classId, lessonId: item.lessonId,
        campus: item.campus, teacherId: item.teacherId });
  return clean;
}

function tokenFrom(req) {
  const prefix = cookieName + '=';
  return (req.headers.cookie || '').split(';').map(part => part.trim())
    .find(part => part.startsWith(prefix))?.slice(prefix.length);
}

async function staticFile(req, res, pathname) {
  if (pathname === '/') pathname = '/index.html';
  if (pathname === '/lich-hoc/giao-vien/') pathname += 'index.html';
  const publicPath = /^\/(?:index\.html|config\.js|manifest\.webmanifest|sw\.js|offline\.html)$/.test(pathname)
    || /^\/(?:core|hub|icons|cd01|cd02|tc01|tk|routine|mau)\//.test(pathname)
    || /^\/lich-hoc\/(?:giao-vien\/|weeks\.js$|student\.(?:js|css)$)/.test(pathname);
  const type = mime[path.extname(pathname)];
  if (!publicPath || !type || pathname.split('/').some(part => part.startsWith('.'))) {
    return json(res, 404, { message: 'Không tìm thấy trang.' });
  }
  const file = path.join(root, pathname);
  const stat = await fs.stat(file).catch(() => null);
  if (!stat?.isFile()) return json(res, 404, { message: 'Không tìm thấy trang.' });
  const headers = { 'Content-Type': type, 'Content-Length': stat.size, 'Cache-Control': 'no-cache', 'Accept-Ranges': 'bytes' };
  let status = 200, options;
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (range) {
    const start = range[1] ? Number(range[1]) : Math.max(0, stat.size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), stat.size - 1) : stat.size - 1;
    if (start > end) {
      res.writeHead(416, { 'Content-Range': 'bytes */' + stat.size });
      return res.end();
    }
    options = { start, end };
    status = 206;
    headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + stat.size;
    headers['Content-Length'] = end - start + 1;
  }
  res.writeHead(status, headers);
  if (req.method === 'HEAD') res.end();
  else createReadStream(file, options).on('error', () => res.destroy()).pipe(res);
}

async function createServer({ password, origin, dataDir, demo = false, hubURL = '', clock = () => new Date() }) {
  if (!password || !origin || !dataDir) throw Error('Thiếu cấu hình máy chủ lịch.');
  await fs.mkdir(dataDir, { recursive: true, mode: 0o700 });
  const file = path.join(dataDir, 'lich-da-phat-hanh.json');
  const seed = Workbook.seed(clock(), demo);
  const saved = await fs.readFile(file, 'utf8').catch(e => {
    if (e.code !== 'ENOENT') throw e;
    return null;
  });
  let feeds = saved ? JSON.parse(saved).map(item => Feed.validate(item)) : [];
  if (demo && !saved) feeds = seed.weeks.map(week => Feed.create(seed, week.id, clock().toISOString()));
  const sessions = new Map();
  const failures = new Map();
  const passwordHash = digest(password);
  const cookieFlags = '; Path=/lich-hoc/api/; HttpOnly; SameSite=Strict' + (demo ? '' : '; Secure');
  let pending = Promise.resolve();

  function setCookie(res, value, age) {
    res.setHeader('Set-Cookie', cookieName + '=' + value + '; Max-Age=' + age + cookieFlags);
  }

  function currentResponse(now) {
    return { feeds: Weeks.available(feeds, Weeks.today(now), demo), demo };
  }

  function publish(input) {
    const task = pending.then(async () => {
      const now = clock();
      const feed = snapshot(input, now, demo);
      const { current, next } = Weeks.windowFor(Weeks.today(now));
      const start = Weeks.start(feed);
      const updated = [feed, ...feeds.filter(item => {
        const old = Weeks.start(item);
        return old !== start && (demo || old === current || old === next);
      })];
      const temporary = file + '.tmp';
      await fs.writeFile(temporary, JSON.stringify(updated), { mode: 0o600 });
      await fs.rename(temporary, file);
      feeds = updated;
      return currentResponse(now);
    });
    pending = task.catch(() => {});
    return task;
  }

  return http.createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    try {
      const pathname = decodeURIComponent(new URL(req.url, origin).pathname);
      if (!pathname.startsWith(api)) {
        if (!['GET', 'HEAD'].includes(req.method)) return json(res, 405, { message: 'Phương thức không được hỗ trợ.' });
        return await staticFile(req, res, pathname);
      }
      const action = pathname.slice(api.length);
      if (req.method === 'GET' && action === 'schedule') {
        res.setHeader('Access-Control-Allow-Origin', '*');
        return json(res, 200, currentResponse(clock()));
      }
      if (req.method === 'GET' && action === 'sample.js') {
        res.writeHead(200, { 'Content-Type': mime['.js'], 'Cache-Control': 'no-store' });
        return res.end('window.PSLichSample = ' + JSON.stringify(seed) +
          '; window.PSLichIsDemo = ' + JSON.stringify(demo) + '; window.PSLichHubURL = ' + JSON.stringify(hubURL) + ';');
      }
      if (req.method !== 'POST' || req.headers.origin !== origin) {
        throw error(403, 'Yêu cầu phải được gửi từ trang Proskills.');
      }
      const now = clock().getTime();
      const token = tokenFrom(req);
      if (action === 'login') {
        for (const [id, time] of sessions) if (time <= now) sessions.delete(id);
        for (const [ip, attempts] of failures) if (attempts.until <= now) failures.delete(ip);
        const ip = req.socket.remoteAddress;
        const attempts = failures.get(ip) || { count: 0, until: now + 60_000 };
        if (attempts.count >= 10) throw error(429, 'Thử lại sau một phút.');
        const input = await readJson(req, 4096);
        if (typeof input?.password !== 'string' || !timingSafeEqual(digest(input.password), passwordHash)) {
          attempts.count++;
          failures.set(ip, attempts);
          throw error(401, 'Mật khẩu chưa đúng. Vui lòng nhập lại.');
        }
        failures.delete(ip);
        sessions.delete(token);
        const newToken = randomBytes(32).toString('hex');
        sessions.set(newToken, now + sessionAge);
        setCookie(res, newToken, sessionAge / 1000);
        return json(res, 200, { ok: true });
      }
      if (action === 'logout') {
        sessions.delete(token);
        setCookie(res, '', 0);
        return json(res, 200, { ok: true });
      }
      if (action === 'publish') {
        if (!(sessions.get(token) > now)) throw error(401, 'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.');
        return json(res, 200, await publish(await readJson(req, bodyLimit)));
      }
      throw error(404, 'Không tìm thấy chức năng.');
    } catch (err) {
      if (!err.status) console.error(err);
      if (!res.headersSent) json(res, err.status || 500, { message: err.status ? err.message : 'Chưa lưu được lịch. Hãy thử lại.' });
      else res.destroy();
    }
  });
}

async function main() {
  const demo = process.argv.includes('--demo');
  const port = Number(process.env.PS_PORT || 4182);
  const origin = demo ? 'http://127.0.0.1:' + port : new URL(process.env.PS_PUBLIC_ORIGIN).origin;
  const password = demo ? 'proskills-thu' : process.env.PS_SCHEDULE_PASSWORD;
  if (!demo && (!origin.startsWith('https:') || !password || password.length < 16 || !process.env.PS_DATA_DIR)) {
    throw Error('Bản vận hành cần PS_PUBLIC_ORIGIN (HTTPS), PS_SCHEDULE_PASSWORD (ít nhất 16 ký tự) và PS_DATA_DIR.');
  }
  const dataDir = demo ? await fs.mkdtemp(path.join(os.tmpdir(), 'proskills-lich-thu-')) : path.resolve(process.env.PS_DATA_DIR);
  if (!demo && (dataDir === root || dataDir.startsWith(root + path.sep))) throw Error('Đặt PS_DATA_DIR ngoài thư mục website.');
  let hubURL = '';
  if (!demo && process.env.PS_SCHEDULE_HUB_URL) {
    const target = new URL(process.env.PS_SCHEDULE_HUB_URL);
    if (target.protocol !== 'https:') throw Error('PS_SCHEDULE_HUB_URL phải dùng HTTPS.');
    target.searchParams.set('lich', 'trang');
    hubURL = target.href;
  }
  const server = await createServer({ password, origin, dataDir, demo, hubURL });
  const host = demo ? '127.0.0.1' : process.env.PS_HOST || '127.0.0.1';
  server.on('error', err => { console.error(err.message); process.exitCode = 1; });
  server.listen(port, host, () => console.log('Proskills · ' + origin + ' (đang nghe tại ' + host + ':' + port + ')'));
}

if (require.main === module) main().catch(err => { console.error(err.message); process.exitCode = 1; });
module.exports = { createServer };
