// Search engines read a page before its scripts run, so every language has pages with its own text written into them:
//   node tools/build-pages.cjs
// It also writes the privacy policy and the terms (privacy/, terms/) from legal-text.cjs, a page for each language.
// index.html, calculator/index.html and xp/index.html are the source, and the English pages. From them come ar/, ar/calculator/, ar/xp/ and so on,
// and sitemap.xml. What stands in <main> of xp/ comes from xp/xp.js in every language, English too. Run it after any change to those files, to a text
// or to the version: a test compares the result with the files.
const fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');      // a Windows checkout has CRLF lines
require('../i18n.js'); require('../medals/text.js'); require('../xp/text.js');
const { LVL_I18N: I18N, LVL_MEDALS: MEDALS, LVL_XP: XP } = globalThis, C = require('../engine/calculator.js'), typical = require('../engine/typical.js'), XPage = require('../xp/xp.js'), LEGAL = require('./legal-text.cjs');
const LANGS = ['en', 'ar', 'es', 'pt', 'ru', 'tr', 'de', 'pl'], FOLDERS = ['', 'calculator/', 'xp/'], SITE = 'https://lvlcs2.com/';
const code = l => l === 'pt' ? 'pt-BR' : l, way = (folder, l) => (l === 'en' ? '' : l + '/') + folder, address = (folder, l) => SITE + way(folder, l);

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
    en: 'Free CS2 XP Calculator for the 2027 Service Medal. Plan XP, matches and daily playtime to level 40, compare eight game modes, track your weekly XP and make a profile card.',
    ar: 'حاسبة XP مجانية لكاونتر سترايك 2 وميدالية الخدمة 2027. احسب الخبرة والمباريات ووقت اللعب اليومي حتى المستوى 40، وقارن ثمانية أطوار، وتابع خبرتك الأسبوعية.',
    es: 'Calculadora de XP gratis para la medalla de servicio 2027 de CS2. Calcula XP, partidas y tiempo diario hasta el nivel 40, compara ocho modos y sigue tu XP semanal.',
    pt: 'Calculadora de XP grátis para a medalha de serviço 2027 do CS2. Planeje XP, partidas e tempo diário até o nível 40, compare oito modos e acompanhe seu XP semanal.',
    ru: 'Бесплатный калькулятор XP для медали за службу CS2 2027 года. Рассчитайте опыт, матчи и время игры в день до 40 уровня, сравните восемь режимов и следите за опытом за неделю.',
    tr: '2027 CS2 Hizmet Madalyası için ücretsiz XP hesaplayıcı. 40. seviyeye kadar XP, maç ve günlük süreyi planla, sekiz modu karşılaştır ve haftalık XP’ni takip et.',
    de: 'Kostenloser XP-Rechner für die CS2-Dienstmedaille 2027. Plane XP, Matches und Spielzeit pro Tag bis Stufe 40, vergleiche acht Modi und verfolge deine Wochen-XP.',
    pl: 'Darmowy kalkulator XP do medalu za służbę CS2 2027. Zaplanuj XP, mecze i dzienny czas gry do poziomu 40, porównaj osiem trybów i śledź tygodniowe XP.'
  },
  'xp/': {
    en: 'How much XP each CS2 mode gives: Premier, Competitive, Rush, Retakes, Casual, Deathmatch, Wingman and Arms Race, for a match and a minute, with the weekly 4× bonus.',
    ar: 'كم XP يعطي كل طور في كاونتر سترايك 2: Premier وCompetitive وRush وRetakes وCasual وDeathmatch وWingman وArms Race، للمباراة وللدقيقة، مع مضاعف 4× الأسبوعي.',
    es: 'Cuánta XP da cada modo de CS2: Premier, Competitivo, Rush, Retomas, Casual, A muerte (Deathmatch), Compañero y Carrera de armamentos, por partida y por minuto, con el bono semanal 4×.',
    pt: 'Quanto XP dá cada modo do CS2: Premier, Competitivo, Rush, Retomada, Casual, Mata-mata (Deathmatch), Braço Direito e Corrida Armamentista, por partida e por minuto, com o bônus semanal 4×.',
    ru: 'Сколько XP даёт каждый режим CS2: Премьер, соревновательный, Rush, перехват, обычный, бой насмерть (Deathmatch), напарники и гонка вооружений. За матч и за минуту, с недельным бонусом 4×.',
    tr: 'CS2’de hangi mod kaç XP verir: Premier, Competitive, Rush, Retakes, Casual, Deathmatch, Wingman ve Arms Race. Maç ve dakika başına, haftalık 4× bonusuyla.',
    de: 'So viel XP gibt jeder CS2-Modus: Premier, Competitive, Rush, Retakes, Casual, Deathmatch, Wingman und Arms Race, pro Match und pro Minute, mit dem 4×-Wochenbonus.',
    pl: 'Ile XP daje każdy tryb CS2: Premier, Competitive, Rush, Retakes, Casual, Deathmatch, Wingman i Arms Race, za mecz i za minutę, z tygodniowym bonusem 4×.'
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
  const T = { ...I18N[l], ...(folder === 'xp/' ? XP[l] : folder ? {} : { ...MEDALS.en, ...MEDALS[l] }) }, vars = folder ? {} : figures(T), here = address(folder, l), title = T.title, says = SAYS[folder][l];
  let html = read(folder + 'index.html');
  const once = (pattern, to) => { if (!pattern.test(html)) throw new Error(folder + ' has no ' + pattern); html = html.replace(pattern, to); };
  if (folder === 'xp/') once(/<main data-lang="en">[\s\S]*<\/main>/, () => '<main data-lang="' + l + '">' + XPage.main(T) + '</main>');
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
  once(/<html lang="en" dir="ltr"/, () => '<!-- Written by tools/build-pages.cjs from ' + folder + 'index.html: change that file, not this one. -->\n<html lang="' + code(l) + '" dir="ltr" data-lang="' + l + '"');
  once(/(<link rel="canonical" href=")[^"]*/, (_, a) => a + here);
  once(/(<meta property="og:url" content=")[^"]*/, (_, a) => a + here);
  if (folder === 'calculator/') once(/("url": "https:\/\/lvlcs2\.com\/calculator\/)"/, () => '"url": "' + here + '"');
  html = html.replace(/(<a\b[^>]* href="\/)(?=(?:(?:calculator|xp|privacy|terms)\/)?["#])/g, (_, a) => a + l + '/');       // to the other pages in the same language
  return html;
}
function sitemap() {
  const day = read('CHANGELOG.md').match(/^## [\d.]+ · (\d{4}-\d\d-\d\d)/m)[1];
  const links = folder => [['x-default', 'en'], ...LANGS.map(l => [code(l), l])].map(([tag, l]) => '    <xhtml:link rel="alternate" hreflang="' + tag + '" href="' + address(folder, l) + '"/>\n').join('');
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
    + FOLDERS.map(folder => LANGS.map(l => '  <url>\n    <loc>' + address(folder, l) + '</loc>\n    <lastmod>' + day + '</lastmod>\n' + links(folder) + '  </url>\n').join('')).join('') + '</urlset>\n';
}

// The privacy policy and the terms: text only, no script but the one that takes over the visitor's theme.
const LINKS = {
  github: ['GitHub', 'https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement'],
  cloudflare: ['Cloudflare', 'https://www.cloudflare.com/privacypolicy/'],
  google: ['Google', 'https://policies.google.com/privacy'],
  discord: ['Discord', 'https://discord.gg/ZDx4PfE']
};
const MAIL = 'info@lvlcs2.com';
function legal(kind, l) {
  const T = I18N[l], D = LEGAL.TEXT[l], doc = D[kind], folder = kind + '/', other = kind === 'privacy' ? 'terms' : 'privacy', v = read('CHANGELOG.md').match(/^## ([\d.]+)/m)[1];
  const words = { allow: T.cookieAll, min: T.cookieMin, settings: T.cookieSettings, medal: T.tabMedal }, code2 = s => '<code dir="ltr">' + s + '</code>';
  const fill = s => esc(s).replace(/\{(\w+)\}/g, (_, k) => {
    if (LINKS[k]) return '<a href="' + LINKS[k][1] + '" target="_blank" rel="noopener noreferrer" dir="ltr">' + LINKS[k][0] + '</a>';
    if (k === 'mail') return '<!--email_off--><a href="mailto:' + MAIL + '" dir="ltr">' + MAIL + '</a><!--/email_off-->';      // or Cloudflare would hide it from readers without scripts
    if (k === 'ga') return code2('_ga');
    if (k === 'ga2') return code2('_ga_…');
    if (!words[k]) throw new Error('legal-text.cjs: ' + l + ' {' + k + '}');
    return esc(words[k]);
  });
  const day = new Intl.DateTimeFormat(T.locale, { timeZone: 'UTC', dateStyle: 'long' }).format(new Date(LEGAL.DATE + 'T00:00:00Z')), title = doc.title + ' | LVL CS2', here = address(folder, l);
  return `<!DOCTYPE html>
<!-- Written by tools/build-pages.cjs from tools/legal-text.cjs: change that file, not this one. -->
<html lang="${code(l)}" dir="ltr" data-theme="dark">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' https://static.cloudflareinsights.com/beacon.min.js/; object-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#0B0E14">
<meta name="color-scheme" content="dark">
<title>${esc(title)}</title>
<meta name="description" content="${esc(doc.says)}">
<link rel="canonical" href="${here}">
${[['x-default', 'en'], ...LANGS.map(k => [code(k), k])].map(([tag, k]) => '<link rel="alternate" hreflang="' + tag + '" href="' + address(folder, k) + '">').join('\n')}
<link rel="icon" href="/assets/lvl-cs2.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/lvl-cs2-512.png">
<script src="/legal/legal.js?v=${v}"></script>
<link rel="stylesheet" href="/style.css?v=${v}">
<link rel="stylesheet" href="/legal/legal.css?v=${v}">
</head>
<body class="paper">
<header class="top">
  <a class="logo" href="/${way('', l)}" aria-label="LVL CS2"><img src="/assets/lvl-cs2.svg" alt="LVL CS2" width="148" height="28"></a>
  <nav class="ways">
    <a href="/${way('', l)}">${esc(T.tabMedal)}</a>
    <a href="/${way('calculator/', l)}">${esc(T.tabCalc)}</a>
  </nav>
</header>
<main dir="${T.dir}">
  <h1>${esc(doc.title)}</h1>
  <p class="when">${esc(D.updated.replace('{d}', day))}</p>
  <p class="intro">${fill(doc.intro)}</p>
${doc.parts.map(([head, ...lines]) => '  <h2>' + fill(head) + '</h2>\n' + lines.map(x => '  <p>' + fill(x) + '</p>\n').join('')).join('')}</main>
<footer class="legal">
  <p>${esc(T.legal)}</p>
  <a href="/${way(other + '/', l)}">${esc(D[other].title)}</a>
  <nav class="links" aria-label="${esc(T.language)}">${LANGS.map(k => '<a href="/' + way(folder, k) + '" lang="' + code(k) + '" hreflang="' + code(k) + '"' + (k === l ? ' aria-current="page"' : '') + '>' + esc(NAMES[k]) + '</a>').join(' ')}</nav>
</footer>
</body>
</html>
`;
}
const NAMES = { en: 'English', ar: 'العربية', es: 'Español', pt: 'Português', ru: 'Русский', tr: 'Türkçe', de: 'Deutsch', pl: 'Polski' };
// In version 3.3 and 3.4 the pages were called ar.html, calculator/ar.html and so on. GitHub Pages cannot forward an address, so a small page there does.
const moved = (folder, l) => `<!DOCTYPE html>
<!-- Written by tools/build-pages.cjs: the earlier address of /${way(folder, l)} -->
<html lang="${code(l)}">
<head>
<meta charset="utf-8">
<title>LVL CS2</title>
<link rel="canonical" href="${address(folder, l)}">
<script src="/legal/moved.js"></script>
<meta http-equiv="refresh" content="0; url=/${way(folder, l)}">
</head>
<body><a href="/${way(folder, l)}">LVL CS2</a></body>
</html>
`;
const each = make => Object.fromEntries([...FOLDERS, 'privacy/', 'terms/'].flatMap(folder => LANGS.map(l => make(folder, l)).filter(Boolean)));
const build = () => ({
  ...each((folder, l) => [way(folder, l) + 'index.html', FOLDERS.includes(folder) ? page(folder, l) : legal(folder.slice(0, -1), l)]),
  ...each((folder, l) => l !== 'en' && folder !== 'xp/' && [folder + l + '.html', moved(folder, l)]),
  'sitemap.xml': sitemap()
});
module.exports = { build, address, code, LANGS, FOLDERS };
if (require.main === module) { const files = build(); for (const [name, text] of Object.entries(files)) if (!fs.existsSync(path.join(root, name)) || read(name) !== text) { fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true }); fs.writeFileSync(path.join(root, name), text); console.log('wrote ' + name); } }
