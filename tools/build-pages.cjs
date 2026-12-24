// Search engines read a page before its scripts run, so every language has a page with its own text written into it:
//   node tools/build-pages.cjs
// index.html and calculator/index.html are the source, and the English pages. From each come ar.html, es.html and so on beside it,
// and sitemap.xml. Run it after any change to those two files, to a text or to the version: a test compares the result with the files.
const fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');      // a Windows checkout has CRLF lines
require('../i18n.js'); require('../medals/text.js');
const { LVL_I18N: I18N, LVL_MEDALS: MEDALS } = globalThis, C = require('../engine/calculator.js'), typical = require('../engine/typical.js');
const LANGS = ['en', 'ar', 'es', 'pt', 'ru', 'tr', 'de', 'pl'], FOLDERS = ['', 'calculator/'], SITE = 'https://lvlcs2.com/';
const code = l => l === 'pt' ? 'pt-BR' : l, file = l => l === 'en' ? '' : l + '.html', address = (folder, l) => SITE + folder + file(l);

// What a search result says under the title. Nothing on the page shows these, so they are not in i18n.js, which every visitor loads.
const SAYS = {
  '': {
    en: 'What the CS2 Service Medal is and what it adds to your account, how much play each of its six colours costs, and the way that takes the fewest hours. With the 2027 medal in 3D and a free XP calculator.',
    ar: 'ما هي ميدالية الخدمة في كاونتر سترايك 2، وماذا تضيف لحسابك، وكم ساعة لعب يحتاج كل لون من ألوانها الستة، وما أسهل طريق إليها. مع ميدالية 2027 ثلاثية الأبعاد وحاسبة XP مجانية.',
    es: 'Qué es la medalla de servicio de CS2, qué aporta a tu cuenta, cuánto hay que jugar para cada uno de sus seis colores y el camino con menos horas. Con la medalla de 2027 en 3D y una calculadora de XP gratis.',
    pt: 'O que é a medalha de serviço do CS2, o que ela acrescenta à sua conta, quanto jogar para cada uma das seis cores e o caminho com menos horas. Com a medalha de 2027 em 3D e uma calculadora de XP grátis.',
    ru: 'Что такое медаль за службу в CS2, что она даёт аккаунту, сколько играть ради каждого из шести цветов и какой путь занимает меньше всего часов. С медалью 2027 года в 3D и бесплатным калькулятором XP.',
    tr: 'CS2 Hizmet Madalyası nedir, hesabına ne katar, altı renginin her biri ne kadar oyun ister ve en az saat isteyen yol hangisi. 3D 2027 madalyası ve ücretsiz XP hesaplayıcı ile.',
    de: 'Was die CS2-Dienstmedaille ist, was sie deinem Account bringt, wie viel Spielzeit jede der sechs Farben kostet und welcher Weg die wenigsten Stunden braucht. Mit der Medaille 2027 in 3D und kostenlosem XP-Rechner.',
    pl: 'Czym jest medal za służbę w CS2, co daje twojemu kontu, ile gry kosztuje każdy z sześciu kolorów i która droga zajmuje najmniej godzin. Z medalem 2027 w 3D i darmowym kalkulatorem XP.'
  },
  'calculator/': {
    en: 'Free CS2 XP Calculator for the 2026 and 2027 Service Medals. Plan XP, matches and daily playtime to level 40, compare eight game modes, track your weekly XP and make a profile card.',
    ar: 'حاسبة XP مجانية لكاونتر سترايك 2 وميداليات الخدمة 2026 و2027. احسب الخبرة والمباريات ووقت اللعب اليومي حتى المستوى 40، وقارن ثمانية أطوار، وتابع خبرتك الأسبوعية.',
    es: 'Calculadora de XP gratis para las medallas de servicio 2026 y 2027 de CS2. Calcula XP, partidas y tiempo diario hasta el nivel 40, compara ocho modos y sigue tu XP semanal.',
    pt: 'Calculadora de XP grátis para as medalhas de serviço 2026 e 2027 do CS2. Planeje XP, partidas e tempo diário até o nível 40, compare oito modos e acompanhe seu XP semanal.',
    ru: 'Бесплатный калькулятор XP для медалей за службу CS2 2026 и 2027 годов. Рассчитайте опыт, матчи и время игры в день до 40 уровня, сравните восемь режимов и следите за опытом за неделю.',
    tr: '2026 ve 2027 CS2 Hizmet Madalyaları için ücretsiz XP hesaplayıcı. 40. seviyeye kadar XP, maç ve günlük süreyi planla, sekiz modu karşılaştır ve haftalık XP’ni takip et.',
    de: 'Kostenloser XP-Rechner für die CS2-Dienstmedaillen 2026 und 2027. Plane XP, Matches und Spielzeit pro Tag bis Level 40, vergleiche acht Modi und verfolge deine Wochen-XP.',
    pl: 'Darmowy kalkulator XP do medali za służbę CS2 2026 i 2027. Zaplanuj XP, mecze i dzienny czas gry do poziomu 40, porównaj osiem trybów i śledź tygodniowe XP.'
  }
};

// The figures inside the first page's sentences, as medals/medals.js works them out.
function figures(T) {
  const m = typical.matchOf('competitive'), n = v => new Intl.NumberFormat(T.locale, { useGrouping: true, maximumFractionDigits: 1 }).format(v);
  const words = (v, unit) => new Intl.NumberFormat(T.locale, { style: 'unit', unit, unitDisplay: 'long' }).format(v), YEAR = 2027;
  const cost = target => { const cal = C.calendar({ start: YEAR + '-01-01', end: YEAR + '-12-31', current: 0, target, level: 1, xp: 0, missions: true, reward: C.AVERAGE, weekXP: 0 }); return C.estimate(cal, m).minutes / cal.days; };
  const r = (T.wonRounds[new Intl.PluralRules(T.locale).select(m.value)] || T.wonRounds.other).replace('{n}', n(m.value)), minutes = words(m.minutes, 'minute'), l = n(C.LEVEL);
  const last = new Intl.DateTimeFormat(T.locale, { timeZone: 'UTC', day: 'numeric', month: 'long' }).format(Date.UTC(YEAR, 11, 31));
  return { whatText: { l }, climbText: { l }, huesTitle: { a: words(Math.round(cost(1)), 'minute'), b: words(Math.round(cost(6) / 60), 'hour') }, huesText: { c: n(C.WEEK_CAP) }, huesNote: { r, m: minutes }, easyText: { a: n(C.STAGES[0]) }, easyKey: { r, m: minutes }, why2Text: { y: YEAR, d: last }, planHint: { n: n(m.value) } };
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function page(folder, l) {
  const T = folder ? I18N[l] : { ...I18N[l], ...MEDALS.en, ...MEDALS[l] }, vars = folder ? {} : figures(T), here = address(folder, l), title = T.title, says = SAYS[folder][l];
  let html = read(folder + 'index.html');
  const once = (pattern, to) => { if (!pattern.test(html)) throw new Error(folder + ' has no ' + pattern); html = html.replace(pattern, to); };
  // Only an element that holds nothing but its text is filled. One whose figures are still open stays for the script.
  html = html.replace(/(<([a-z][\w-]*)\b[^>]*? data-([tdn])="(\w+)"[^>]*>)([^<]*)(?=<\/\2>)/g, (all, tag, _, kind, key) => {
    const text = typeof T[key] === 'string' ? T[key].replace(/\{(\w+)\}/g, (x, k) => vars[key]?.[k] ?? x) : '{';
    return text.includes('{') ? all : tag + esc(text);
  });
  once(/<title>[^<]*<\/title>/, () => '<title>' + esc(title) + '</title>');
  once(/(<meta name="description" content=")[^"]*/, (_, a) => a + esc(says));
  html = html.replace(/(<meta (?:property="og|name="twitter):title" content=")[^"]*/g, (_, a) => a + esc(title));
  if (l === 'en') return html;
  html = html.replace(/(<meta (?:property="og|name="twitter):description" content=")[^"]*/g, (_, a) => a + esc(says));
  once(/<html lang="en" dir="ltr"/, () => '<!-- Written by tools/build-pages.cjs from index.html: change that file, not this one. -->\n<html lang="' + code(l) + '" dir="' + T.dir + '" data-lang="' + l + '"');
  once(/<!-- boot\.js adds the canonical link[^]*?-->/, () => '<link rel="canonical" href="' + here + '">');
  once(/(<meta property="og:url" content=")[^"]*/, (_, a) => a + here);
  if (folder) once(/("url": "https:\/\/lvlcs2\.com\/calculator\/)"/, (_, a) => a + file(l) + '"');
  html = html.replace(/(<a\b[^>]* href=")(calculator\/|\.\.\/)(?=["#])/g, (_, a, to) => a + to + file(l));       // to the other page in the same language
  return html;
}
function sitemap() {
  const day = read('CHANGELOG.md').match(/^## [\d.]+ · (\d{4}-\d\d-\d\d)/m)[1];
  const links = folder => [['x-default', 'en'], ...LANGS.map(l => [code(l), l])].map(([tag, l]) => '    <xhtml:link rel="alternate" hreflang="' + tag + '" href="' + address(folder, l) + '"/>\n').join('');
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
    + FOLDERS.map(folder => LANGS.map(l => '  <url>\n    <loc>' + address(folder, l) + '</loc>\n    <lastmod>' + day + '</lastmod>\n' + links(folder) + '  </url>\n').join('')).join('') + '</urlset>\n';
}
const build = () => ({ ...Object.fromEntries(FOLDERS.flatMap(folder => LANGS.map(l => [folder + (file(l) || 'index.html'), page(folder, l)]))), 'sitemap.xml': sitemap() });
module.exports = { build, address, code, LANGS, FOLDERS };
if (require.main === module) { const files = build(); for (const [name, text] of Object.entries(files)) if (!fs.existsSync(path.join(root, name)) || read(name) !== text) { fs.writeFileSync(path.join(root, name), text); console.log('wrote ' + name); } }
