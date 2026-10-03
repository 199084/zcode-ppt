// ZCode deck 验证：静态闸门 + 真实浏览器渲染闸门
// 用法：node build/verify.mjs
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('/usr/local/lib/node_modules/playwright-core');

const ROOT = path.resolve(process.cwd());
const FILE = path.join(ROOT, 'index.html');
const url = 'file://' + FILE;
const results = [];
const ok = (id, msg, extra = '') => results.push({ pass: true, id, msg, extra });
const bad = (id, msg, extra = '') => results.push({ pass: false, id, msg, extra });

/* ───────────────── 静态闸门 ───────────────── */
const html = fs.readFileSync(FILE, 'utf8');
const cssAll = html.slice(html.indexOf('<style>'), html.indexOf('</style>'));
const css = cssAll.replace(/@font-face\{[^}]*\}/g, ''); // 字体定义里的 font-family 不算「裸用」

const staticChecks = [
  ['S1 无渐变', /gradient/i.test(css) === false, '渐变出现 ' + (css.match(/gradient/gi) || []).length + ' 次'],
  ['S2 零圆角（无 border-radius 声明）', /border-radius\s*:/i.test(css) === false, ''],
  ['S3 零投影（无 box-shadow 声明）', /box-shadow\s*:/i.test(css) === false, ''],
  ['S4 无 glow / drop-shadow', /drop-shadow|text-shadow\s*:/i.test(css) === false, ''],
  ['S5 token 纪律：color 声明必须引用 var()', (css.match(/(^|[;{\s])color\s*:\s*(?!var\()[^;]+/g) || []).length === 0,
    '裸色值 ' + (css.match(/(^|[;{\s])color\s*:\s*(?!var\()[^;]+/g) || []).length + ' 处'],
  ['S6 token 纪律：font-family 必须引用 var()', (css.match(/font-family\s*:\s*(?!var\()[^;]+/g) || []).length === 0, ''],
  ['S7 禁用字体栈', /\b(Inter|Roboto|Open Sans|Poppins|Montserrat|Lato|Helvetica)\b/.test(css.replace(/--font-[^;]+/g, '')) === false, ''],
  ['S8 无 emoji 图标', /\p{Extended_Pictographic}/u.test(html.replace(/data:font\/woff2;base64,[A-Za-z0-9+/=]+/g, '')) === false,
    'emoji ' + ((html.replace(/data:font\/woff2;base64,[A-Za-z0-9+/=]+/g, '').match(/\p{Extended_Pictographic}/gu) || []).length) + ' 个'],
  ['S9 无 hex 色值（token 之外）', (css.match(/#[0-9a-fA-F]{3,8}\b/g) || []).length === 0, (css.match(/#[0-9a-fA-F]{3,8}\b/g) || []).join(' ')],
  ['S10 overflow-x 用 clip 而非 hidden', /overflow-x\s*:\s*hidden/.test(css) === false, ''],
  ['S11 内嵌字体存在', (cssAll.match(/@font-face/g) || []).length >= 6, (cssAll.match(/@font-face/g) || []).length + ' 条 @font-face'],
  ['S12 无外部资源引用', /(src|href)\s*=\s*["'](?!https:\/\/github\.com|#|data:)/.test(html) === false, ''],
];
for (const [id, pass, extra] of staticChecks) pass ? ok(id, '') : bad(id, '', extra);

/* ───────────────── 浏览器闸门 ───────────────── */
// 本机 Chromium 131 的「新 headless」在缺 ICU 时会 FATAL 崩溃，改用旧 headless 模式。
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  headless: false,
  args: ['--headless=old', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(url, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);

const probe = await page.evaluate(async () => {
  const out = {};
  const el = (s) => document.querySelector(s);
  out.slideCount = document.querySelectorAll('.slide').length;
  out.railCount = document.querySelectorAll('.rail__num').length;

  // 字体真的加载了吗
  out.fonts = {
    serif: document.fonts.check('900 40px "Noto Serif SC"', '开源事件'),
    sans: document.fonts.check('400 16px "Noto Sans SC"', '开源事件'),
    mono: document.fonts.check('400 12px "JetBrains Mono"', '2026'),
  };

  // 对比度（用 canvas 把任意颜色字符串转成 sRGB 再算 WCAG 比值）
  const cv = document.createElement('canvas');
  cv.width = cv.height = 1;
  const ctx = cv.getContext('2d');
  const toRGB = (c) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); const d = ctx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; };
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const ratio = (a, b) => { const L1 = lum(toRGB(a)), L2 = lum(toRGB(b)); const hi = Math.max(L1, L2), lo = Math.min(L1, L2); return +((hi + 0.05) / (lo + 0.05)).toFixed(2); };
  const cs = getComputedStyle(document.documentElement);
  const tok = (n) => cs.getPropertyValue(n).trim();
  out.tokens = { paper: tok('--color-paper'), ink: tok('--color-ink'), muted: tok('--color-muted'), faint: tok('--color-faint'), accent: tok('--color-accent'), accentInk: tok('--color-accent-ink'), rule: tok('--color-rule') };
  out.contrast = {
    'ink/paper': ratio(out.tokens.ink, out.tokens.paper),
    'muted/paper': ratio(out.tokens.muted, out.tokens.paper),
    'faint/paper': ratio(out.tokens.faint, out.tokens.paper),
    'accentInk/paper': ratio(out.tokens.accentInk, out.tokens.paper),
    'accent/paper': ratio(out.tokens.accent, out.tokens.paper),
    'rule/paper': ratio(out.tokens.rule, out.tokens.paper),
  };

  // 元素级：有没有渐变 / 阴影 / 圆角
  const all = [...document.querySelectorAll('*')];
  out.gradientEls = all.filter((e) => /gradient/.test(getComputedStyle(e).backgroundImage)).length;
  out.shadowEls = all.filter((e) => getComputedStyle(e).boxShadow !== 'none').length;
  out.radiusEls = all.filter((e) => parseFloat(getComputedStyle(e).borderRadius) > 0).length;

  // 字号分布
  const sizes = new Set();
  let minSize = 999;
  all.forEach((e) => {
    if (!e.textContent.trim() || e.children.length) return;
    const fs = parseFloat(getComputedStyle(e).fontSize);
    sizes.add(fs);
    if (fs < minSize) minSize = fs;
  });
  out.fontSizes = [...sizes].sort((a, b) => a - b);
  out.minFontSize = minSize;

  // 可点击元素是否单行
  out.wrappedAffordances = [...document.querySelectorAll('button, a')]
    .filter((e) => e.offsetParent !== null)
    .filter((e) => e.getClientRects().length > 1)
    .map((e) => (e.textContent || '').trim().slice(0, 20));

  // 舞台缩放是否装得下
  const r = document.getElementById('stage').getBoundingClientRect();
  out.stageRect = { w: Math.round(r.width), h: Math.round(r.height) };
  out.viewport = { w: innerWidth, h: innerHeight };
  out.scale = getComputedStyle(document.getElementById('stage')).getPropertyValue('--s').trim();

  // 每页内容是否溢出舞台（把 scale 钉成 1、并结束入场动画再量，否则会量到 translateY 途中）
  const stage = document.getElementById('stage');
  const prevS = stage.style.getPropertyValue('--s');
  stage.style.setProperty('--s', '1');
  const slides = [...document.querySelectorAll('.slide')];
  slides.forEach((s) => { s.classList.add('is-active'); s.inert = false; });
  if (document.getAnimations) document.getAnimations().forEach((a) => { try { a.finish(); } catch (e) { /* 无限动画忽略 */ } });
  out.slideOverflow = slides.map((s, i) => {
    const over = s.scrollHeight - s.clientHeight;
    const box = s.getBoundingClientRect();
    let worst = 0;
    [...s.children].forEach((c) => {
      const cb = c.getBoundingClientRect();
      worst = Math.max(worst, Math.round(cb.bottom - (box.bottom - parseFloat(getComputedStyle(s).paddingBottom))));
    });
    return { page: i + 1, scrollOver: over, childOver: worst };
  });
  slides.forEach((s, i) => { if (i !== 0) s.classList.remove('is-active'); });
  if (prevS) stage.style.setProperty('--s', prevS);

  // a11y：每页有可访问名
  out.namelessSections = slides.filter((s) => !s.getAttribute('aria-labelledby') && !s.getAttribute('aria-label')).length;
  return out;
});

probe.slideCount === 10 ? ok('B1 十页齐全') : bad('B1 十页齐全', '', 'slideCount=' + probe.slideCount);
probe.railCount === 10 ? ok('B2 轨道索引 10 项') : bad('B2 轨道索引 10 项', '', 'railCount=' + probe.railCount);
Object.entries(probe.fonts).every(([, v]) => v) ? ok('B3 三套内嵌字体均生效') : bad('B3 三套内嵌字体均生效', '', JSON.stringify(probe.fonts));
probe.gradientEls === 0 ? ok('B4 渲染层无渐变') : bad('B4 渲染层无渐变', '', probe.gradientEls + ' 个元素带渐变');
probe.shadowEls === 0 ? ok('B5 渲染层无阴影') : bad('B5 渲染层无阴影', '', probe.shadowEls + ' 个元素带阴影');
probe.radiusEls === 0 ? ok('B6 渲染层零圆角') : bad('B6 渲染层零圆角', '', probe.radiusEls + ' 个元素带圆角');
probe.wrappedAffordances.length === 0 ? ok('B7 可点击文字不换行') : bad('B7 可点击文字不换行', '', probe.wrappedAffordances.join(' / '));
probe.namelessSections === 0 ? ok('B8 每页有可访问名') : bad('B8 每页有可访问名', '', probe.namelessSections + ' 页缺名');
probe.minFontSize >= 12 ? ok('B9 最小字号 ≥ 12px', '', 'min=' + probe.minFontSize + 'px') : bad('B9 最小字号 ≥ 12px', '', 'min=' + probe.minFontSize + 'px');

const cGate = { 'ink/paper': 7, 'muted/paper': 4.5, 'faint/paper': 4.5, 'accentInk/paper': 4.5 };
const cFail = Object.entries(cGate).filter(([k, min]) => probe.contrast[k] < min);
cFail.length === 0
  ? ok('B10 对比度全部达标', '', JSON.stringify(probe.contrast))
  : bad('B10 对比度全部达标', '', cFail.map(([k, min]) => `${k}=${probe.contrast[k]}<${min}`).join(' '));

const overflowing = probe.slideOverflow.filter((s) => s.scrollOver > 1 || s.childOver > 0);
overflowing.length === 0
  ? ok('B11 十页内容不溢出舞台', '', 'stage=' + JSON.stringify(probe.stageRect))
  : bad('B11 十页内容不溢出舞台', '', JSON.stringify(overflowing));

// 舞台装得下
const fits = probe.stageRect.w <= probe.viewport.w + 1 && probe.stageRect.h <= probe.viewport.h + 1;
fits ? ok('B12 舞台缩放装得下视口', '', JSON.stringify(probe.stageRect)) : bad('B12 舞台缩放装得下视口', '', JSON.stringify(probe.stageRect));

/* ───────────────── 各宽度无横向滚动 ───────────────── */
// 每档宽度用独立页面并及时关闭：单页反复改视口在内存紧张的机器上会拖垮渲染进程。
const widths = [320, 375, 414, 768, 1024, 1280, 1440, 1920];
const overflowAt = [];
for (const w of widths) {
  const pg = await browser.newPage({ viewport: { width: w, height: w < 900 ? 812 : 900 } });
  await pg.goto(url, { waitUntil: 'load' });
  await pg.evaluate(() => document.fonts.ready);
  await pg.waitForTimeout(120);
  const r = await pg.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
    win: innerWidth,
    mode: matchMedia('(max-width: 60rem), (orientation: portrait) and (max-width: 72rem)').matches ? 'doc' : 'stage',
    visibleSlides: [...document.querySelectorAll('.slide')].filter((s) => s.offsetHeight > 0 && getComputedStyle(s).opacity !== '0').length,
    widest: (() => {
      let worst = null;
      document.querySelectorAll('.slide, .slide *').forEach((e) => {
        const b = e.getBoundingClientRect();
        if (b.width > 0 && b.right > innerWidth + 1 && (!worst || b.right > worst.right)) {
          worst = { right: Math.round(b.right), tag: e.tagName.toLowerCase(), cls: (e.className || '').toString().slice(0, 24) };
        }
      });
      return worst;
    })(),
  }));
  await pg.close();
  if (r.doc > r.win + 1 || r.body > r.win + 1) overflowAt.push(`${w}px(doc=${r.doc},body=${r.body}${r.widest ? ',最右=' + JSON.stringify(r.widest) : ''})`);
  if (r.mode === 'doc' && r.visibleSlides !== 10) overflowAt.push(`${w}px 文档模式可见页=${r.visibleSlides}`);
}
overflowAt.length === 0 ? ok('B13 8 档宽度无横向滚动 / 文档模式全页可见', '', widths.join(',')) : bad('B13 8 档宽度无横向滚动 / 文档模式全页可见', '', overflowAt.join(' '));

/* ───────────────── 交互 ───────────────── */
await page.setViewportSize({ width: 1440, height: 900 });
await page.waitForTimeout(150);
const nav = [];
await page.click('#next');
nav.push(['点击下一页', await page.textContent('#counter')]);
await page.keyboard.press('ArrowRight');
nav.push(['→ 键', await page.textContent('#counter')]);
await page.keyboard.press('End');
nav.push(['End 键', await page.textContent('#counter')]);
await page.keyboard.press('Home');
nav.push(['Home 键', await page.textContent('#counter')]);
await page.click('.rail__num:nth-child(1)');
await page.evaluate(() => document.querySelectorAll('.rail__num')[4].click());
nav.push(['轨道第 5 项', await page.textContent('#counter')]);
await page.keyboard.press('3');
nav.push(['数字键 3', await page.textContent('#counter')]);
const disabled = await page.evaluate(() => {
  document.querySelectorAll('.rail__num')[0].click();
  return { prev: document.getElementById('prev').disabled, next: document.getElementById('next').disabled };
});
const navOk = nav[0][1].trim() === '02 / 10' && nav[1][1].trim() === '03 / 10' && nav[2][1].trim() === '10 / 10' &&
  nav[3][1].trim() === '01 / 10' && nav[4][1].trim() === '05 / 10' && nav[5][1].trim() === '03 / 10' &&
  disabled.prev === true && disabled.next === false;
navOk ? ok('B14 交互（点击/键盘/索引/数字键/边界禁用）') : bad('B14 交互（点击/键盘/索引/数字键/边界禁用）', '', JSON.stringify(nav) + ' ' + JSON.stringify(disabled));

const hash = await page.evaluate(() => location.hash);
hash ? ok('B15 深链写入 hash', '', hash) : bad('B15 深链写入 hash');

/* ───────────────── 减少动效 ───────────────── */
const rm = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
const rmPage = await rm.newPage();
await rmPage.goto(url, { waitUntil: 'load' });
const rmOpacity = await rmPage.evaluate(() => {
  const vals = [...document.querySelectorAll('.slide.is-active .rv')].map((e) => getComputedStyle(e).opacity);
  return vals.every((v) => v === '1');
});
rmOpacity ? ok('B16 prefers-reduced-motion 下内容立即可见') : bad('B16 prefers-reduced-motion 下内容立即可见');
await rm.close();

/* ───────────────── 移动端细节 ───────────────── */
await page.setViewportSize({ width: 375, height: 812 });
await page.waitForTimeout(150);
const mob = await page.evaluate(() => {
  const s = document.querySelector('.slide');
  const cs = getComputedStyle(s);
  return {
    railHidden: getComputedStyle(document.querySelector('.rail')).display === 'none',
    navpairHidden: getComputedStyle(document.querySelector('.navpair')).display === 'none',
    slideStatic: cs.position === 'static',
    topbar: getComputedStyle(document.querySelector('.topbar')).display,
    coverH1: parseFloat(getComputedStyle(document.querySelector('#s1 h1')).fontSize),
    bodyFont: parseFloat(getComputedStyle(document.body).fontSize),
  };
});
mob.railHidden && mob.navpairHidden && mob.slideStatic && mob.topbar === 'flex' && mob.coverH1 >= 34
  ? ok('B17 移动端文档模式正确降级', '', JSON.stringify(mob))
  : bad('B17 移动端文档模式正确降级', '', JSON.stringify(mob));

await browser.close();

/* ───────────────── 报告 ───────────────── */
const failed = results.filter((r) => !r.pass);
console.log('\n══════ ZCode deck 验证报告 ══════\n');
for (const r of results) {
  console.log(`${r.pass ? '✅' : '❌'} ${r.id}${r.extra ? '  →  ' + r.extra : ''}`);
}
console.log(`\n通过 ${results.length - failed.length} / ${results.length}`);
if (failed.length) {
  console.log('\n未通过：');
  failed.forEach((f) => console.log('  · ' + f.id + (f.extra ? ' :: ' + f.extra : '')));
  process.exit(1);
}
console.log('\n全部通过。');