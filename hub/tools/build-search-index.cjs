'use strict';
/* PS1.4.15 · Tạo hub/search-index.js cho ô Tìm kiếm ở trang chủ (hub/search.js).
   Chạy lại mỗi khi đổi nội dung TC01 (động tác), HP05 Du Ký (điều luật, Hỏi nhanh chú Tanaka) hoặc thẻ Shin:
     node hub/tools/build-search-index.cjs
   Chỉ đọc dữ liệu (chạy content.js trong vùng riêng), không sửa khóa học. Trang chủ nạp tệp nhỏ này thay vì ~800 KB mã khóa. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
function run(code) { const ctx = {}; vm.createContext(ctx); vm.runInContext(code, ctx); return ctx; }

/* ---- TC01: động tác (EX) và hoạt động mở được động tác (acts có ex: [...]) ---- */
const tc = run(read('tc01/content.js'));
const lessons = ['BAI', 'BAI_BEP', 'BAI_NGHE', 'BAI_YTE', 'BAI_TEST', 'BAI_RT'].flatMap(name => tc[name] || []);
const where = {};
for (const bai of lessons) for (const act of bai.acts || []) {
  let ids = Array.isArray(act.ex) ? act.ex : [];
  if (act.exBy && typeof act.exBy === 'object') ids = ids.concat(...Object.values(act.exBy).filter(Array.isArray));
  for (const id of ids) if (!where[id]) where[id] = { act: act.id, bai: bai.t };
}
const ex = Object.entries(tc.EX).map(([id, e]) => ({
  id, n: e.n, yt: e.yt || '', who: e.who || '',
  sub: [...new Set((e.frames || []).map(f => f.n).filter(Boolean))].join(', '),
  key: (e.keys || [])[0] || '',
  act: where[id] ? where[id].act : '', bai: where[id] ? where[id].bai : ''
}));

/* ---- HP05 Du Ký: thẻ luật (law trong các bước) và Hỏi nhanh chú Tanaka (QA) ---- */
const tk = run(read('tk/content.js'));
const law = [];
for (const [act, a] of Object.entries(tk.ACTS)) (a.steps || []).forEach((step, i) => {
  const L = step.law;
  if (!L || !L.t) return;
  law.push({ k: act + '.' + i, act, ai: a.ai, at: a.t, t: L.t, p: L.p || [], src: L.src || '', by: L.by === 'hau' ? 'hau' : 'tan' });
});
const qa = tk.QA.map(q => ({ q: q.q, a: q.a, s: q.s || '', ai: q.ai, c: q.c }));
const ais = Object.fromEntries(tk.AIS.map(x => [x.n, x.vn]));
const aiActs = Object.fromEntries(tk.AIS.map(x => [x.n, x.acts]));

/* ---- Shin Routine: thẻ thói quen (HABITS trong routine/scripts/core.js) ---- */
const core = read('routine/scripts/core.js');
const shin = run(core.slice(core.indexOf('var HABITS = ['), core.indexOf('var HMAP = {}')));
const habit = shin.HABITS.map(h => ({ id: h.id, t: h.t, s: h.s || '', act: h.act || '',
  how: (h.steps || []).map(x => x[0]).join(', ') }));

/* bài TC01 (Bếp, Nghề, Y tế, Test…) để mở thẳng ?go=<mã bài> */
const tcBai = lessons.filter(b => !b.soon).map(b => ({ id: b.id, t: b.t, sub: b.sub || '' }));
/* câu tiếng Nhật: thẻ Shin (jp) + tên động tác Radio Taiso */
const jp = shin.HABITS.filter(h => h.jp && h.jp.j).map(h => ({ j: h.jp.j, r: h.jp.r || '', v: h.jp.v || '', h: h.id }))
  .concat((tc.RT || []).map((x, i) => { const id = 'rt' + String(i + 1).padStart(2, '0'); return { j: x.j || '', r: x.k || '', v: 'Radio Taiso · ' + x.n, ex: id, act: where[id] ? where[id].act : '' }; }).filter(x => x.j));
const index = { ex, law, qa, ais, aiActs, habit, tcBai, jp };
const out = '/* Tự sinh bởi hub/tools/build-search-index.cjs — không sửa tay. Nguồn: tc01/content.js, tk/content.js, routine/scripts/core.js */\n' +
  'window.PS_SEARCH_INDEX = ' + JSON.stringify(index) + ';\n';
fs.writeFileSync(path.join(root, 'hub/search-index.js'), out);
console.log('hub/search-index.js:', ex.length, 'động tác,', tcBai.length, 'bài TC01,', jp.length, 'câu tiếng Nhật,', law.length, 'thẻ luật,', qa.length, 'hỏi đáp,', habit.length, 'thẻ Shin,', Math.round(out.length / 1024), 'KB');
