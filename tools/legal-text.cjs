// The privacy policy and the terms of use in eight languages. tools/build-pages.cjs writes a page for each from here.
// What the policy says has to stay true: change it, and DATE, together with anything new that the site stores, loads or sends.
// {allow}, {min}, {settings} and {medal} take the words of the site itself, the other names in braces become links.
const DATE = '2026-12-27';

const TEXT = {
  en: {
    updated: 'Last updated: {d}',
    privacy: {
      title: 'Privacy Policy', says: 'What LVL CS2 keeps in your browser, what our hosts and analytics see, and how to change your choice.',
      intro: 'In short: no accounts, no ads, and we never ask for your Steam login. Your plan stays in your browser.',
      parts: [
        ['Who runs this site', 'LVL CS2 (lvlcs2.com) is an independent fan project by MrM7md30. “We” means that project. How to reach us is at the end.'],
        ['What stays on your device', 'Your level, XP, plan, logged matches, nickname, language, theme and cookie choice are saved in your browser. We do not receive them. The profile card and the backup file are also made on your device. To erase everything, clear this site’s data in your browser settings.', 'A plan link you share holds the details of your plan, such as season, level, XP and goal, in its address, but not your nickname. Anyone with the link can read it, and our hosts receive the address when it is opened.'],
        ['What our hosts see', 'The site is hosted on GitHub Pages and delivered by Cloudflare. As on any website, they receive technical data with each request, such as your IP address, browser, the page address and the time. They use it to deliver the site and keep it secure.', 'Cloudflare Web Analytics also counts visits without cookies. It shows us totals, such as pages, countries, browsers and loading speed.'],
        ['My Stats, only if you use it', 'When you enter a Steam account, our small server at Cloudflare asks Steam for what its public profile shows, meaning the name, picture, ID, joining year, medals, badges and VAC ban status, asks Leetify for its latest matches and csxp.gg for its XP Overload streak. Steam, Leetify and csxp.gg receive the ID or name of that account, not your IP address. If you search by name, Steam receives the text you typed. We keep no list of the accounts looked up. An answer stays in the server’s cache for up to 10 minutes, medals for up to an hour, and pictures for up to 7 days.', 'The account you looked at last, the profile you call yours with its name and picture address, and the level you wrote down are saved in your browser. “Another player” deletes the first, “Remove my profile from this device” deletes all of them. Players you save are kept in your browser with their name and picture address until you remove them. If you do not want others to see your account here, set your Steam inventory to private and hide your matches on Leetify.'],
        ['Google Analytics, only if you allow it', 'If you press “{allow}”, Google Analytics loads and sets the cookies {ga} and {ga2}, which last up to two years. It tells us how many people visit, which page they open, which site they came from, their approximate location and their type of device. We do not send it the plan in a shared link, and its ad features are off. If you press “{min}”, nothing loads from Google.', 'You can change your choice at any time with “{settings}” at the bottom of the {medal} page or the calculator. Turning it off also deletes these cookies.'],
        ['Why we may use this data', 'Google Analytics runs only with your consent. Delivering and protecting the site, and counting visits without cookies, rest on our legitimate interest in a site that works.'],
        ['Who else receives data', 'We do not sell your data. It goes only to {github}, {cloudflare} and, with your consent, {google}. They may process it in other countries, including the United States, under their own privacy policies. Steam, Leetify and csxp.gg receive only what the My Stats part above says.', 'Sites we link to, such as Discord, YouTube and Buy Me a Coffee, have their own policies. If you write to us, we use your message only to answer you.'],
        ['Your rights', 'Depending on where you live, you may ask for a copy of your data, have it corrected or deleted, object to its use, or complain to your data protection authority. Because there are no accounts, we usually cannot tell which visit was yours.'],
        ['Children', 'The site is not aimed at children under 13, and we do not knowingly collect their personal data.'],
        ['Changes and contact', 'If this policy changes, the new version appears here with a new date. For questions or a request about your data, write to {mail} or ask MrM7md30 for a private conversation on {discord}. Please do not post personal details in a public channel.']
      ]
    },
    terms: {
      title: 'Terms of Use', says: 'The rules for using LVL CS2, a free and independent CS2 fan project whose figures are estimates.',
      intro: 'By using LVL CS2 you agree to these terms. If you do not agree, please do not use the site.',
      parts: [
        ['What the site is', 'LVL CS2 is a free guide and calculator for the CS2 Service Medals. You need no account, and we never ask for your Steam password.'],
        ['Not connected to Valve', 'This is an independent fan project. It is not affiliated with, endorsed by or sponsored by Valve. Counter-Strike 2, Steam and the medal art belong to Valve, and other names and logos belong to their owners.'],
        ['The figures are estimates', 'XP, playtime and dates come from public information, player tests and estimates. Valve can change the game at any time. We do not promise that you will get a medal, or get it by a certain date.'],
        ['Fair use', 'You may use the site, share links to it and share the cards you make. Do not attack or overload it, try to get around its protection, or pass it off as your own.'],
        ['Our work', 'The original code, design and texts are © 2026 MrM7md30. Ask us before you copy or republish them, except where the law allows it.'],
        ['Your saved plan', 'Your plan is kept only in your browser. If you clear the browser’s data, it is gone, so export a backup if it matters to you.'],
        ['Support and other sites', 'Support through Buy Me a Coffee is voluntary and buys no product or extra feature. Payments follow that service’s terms. We are not responsible for the content of other sites we link to.'],
        ['Liability', 'The site is free and provided “as is”. We do not guarantee that it is free of errors or always available. As far as the law allows, we are not liable for loss or damage from using it. Nothing here limits rights or liability that the law does not let us limit.'],
        ['Changes and contact', 'We may change or close the site and update these terms. The date above shows the current version. If a translation differs, the English version applies unless the law says otherwise. For questions, write to {mail} or reach us on {discord}.']
      ]
    }
  },
  ar: {
    updated: 'آخر تحديث: {d}',
    privacy: {
      title: 'سياسة الخصوصية', says: 'ماذا يحفظ LVL CS2 في متصفحك، وماذا ترى خدمات الاستضافة والإحصاءات، وكيف تغيّر اختيارك.',
      intro: 'باختصار: لا حسابات ولا إعلانات، ولا نطلب بيانات دخول Steam أبداً. وخطتك تبقى في متصفحك.',
      parts: [
        ['من يدير الموقع', 'LVL CS2 (lvlcs2.com) مشروع مستقل من محبي اللعبة، من تطوير MrM7md30. وكلمة «نحن» هنا تعني هذا المشروع. طريقة التواصل في آخر الصفحة.'],
        ['ما يبقى على جهازك', 'يحفظ متصفحك مستواك وخبرتك وخطتك ومبارياتك المسجّلة واسمك المستعار ولغتك والمظهر واختيارك للكوكيز، ولا تصل إلينا. وبطاقة اللاعب وملف النسخة الاحتياطية يُصنعان على جهازك أيضاً. لمحو كل شيء، امسح بيانات هذا الموقع من إعدادات متصفحك.', 'رابط الخطة الذي تشاركه يحمل تفاصيل خطتك في عنوانه، مثل الموسم والمستوى والخبرة والهدف، ولا يحمل اسمك المستعار. يستطيع قراءته كل من لديه الرابط، ويصل العنوان إلى خدمات الاستضافة عند فتحه.'],
        ['ما تراه خدمات الاستضافة', 'الموقع مستضاف على GitHub Pages ويصل إليك عبر Cloudflare. ومثل أي موقع، تستقبل الخدمتان بيانات تقنية مع كل طلب، مثل عنوان IP والمتصفح وعنوان الصفحة والوقت، وتستخدمانها لإيصال الموقع وحمايته.', 'وتعدّ خدمة Cloudflare Web Analytics الزيارات بدون كوكيز، وتعرض لنا مجاميع فقط، مثل الصفحات والدول والمتصفحات وسرعة التحميل.'],
        ['صفحة إحصائياتي، فقط إذا استخدمتها', 'عندما تكتب حساب Steam، يطلب خادمنا الصغير لدى Cloudflare من Steam ما يظهر في ملفه العام، أي الاسم والصورة والرقم وسنة الانضمام والميداليات والشارات وحالة حظر VAC، ويطلب من Leetify آخر مبارياته ومن csxp.gg عدد أسابيع XP Overload المتتالية. يصل إلى Steam وLeetify وcsxp.gg رقم ذلك الحساب أو اسمه، ولا يصلهما عنوان IP الخاص بك. وعند البحث بالاسم يصل إلى Steam النص الذي كتبته. لا نحتفظ بقائمة للحسابات التي بُحث عنها. يبقى الجواب في ذاكرة الخادم المؤقتة 10 دقائق كحد أقصى، والميداليات ساعة كحد أقصى، والصور 7 أيام كحد أقصى.', 'يحفظ متصفحك آخر حساب فتحته، والملف الذي اخترته ملفاً لك مع اسمه وعنوان صورته، والمستوى الذي أدخلته. زر «لاعب آخر» يحذف الأول، وزر «احذف ملفي من هذا الجهاز» يحذفها كلها. اللاعبون الذين تحفظهم يبقون في متصفحك بأسمائهم وعناوين صورهم حتى تزيلهم. إذا لم ترد أن يرى الآخرون حسابك هنا، فاجعل حقيبتك في Steam خاصة وأخفِ مبارياتك في Leetify.'],
        ['خدمة Google Analytics، فقط إذا سمحت', 'إذا ضغطت «{allow}»، تعمل Google Analytics وتحفظ ملفي الكوكيز {ga} و{ga2} لمدة تصل إلى سنتين. وتخبرنا بعدد الزوار، والصفحة التي يفتحونها، والموقع الذي جاؤوا منه، وموقعهم الجغرافي التقريبي، ونوع أجهزتهم. لا نرسل إليها الخطة الموجودة في الرابط، وميزات الإعلانات فيها متوقفة. وإذا ضغطت «{min}»، لا يُحمّل أي شيء من Google.', 'يمكنك تغيير اختيارك في أي وقت من «{settings}» أسفل صفحة {medal} أو الحاسبة. وإيقافها يحذف هذه الملفات أيضاً.'],
        ['لماذا يحق لنا استخدام هذه البيانات', 'لا تعمل Google Analytics إلا بموافقتك. أما إيصال الموقع وحمايته وعدّ الزيارات بدون كوكيز، فأساسه مصلحتنا المشروعة في موقع يعمل كما يجب.'],
        ['من يستلم البيانات غيرنا', 'لا نبيع بياناتك. تصل فقط إلى {github} و{cloudflare}، وإلى {google} إذا وافقت. وقد تعالجها هذه الشركات في دول أخرى، منها الولايات المتحدة، وفق سياسات الخصوصية الخاصة بها. ولا يصل إلى Steam وLeetify وcsxp.gg إلا ما ذُكر في فقرة إحصائياتي أعلاه.', 'المواقع التي نضع روابطها، مثل Discord وYouTube وBuy Me a Coffee، لها سياساتها الخاصة. وإذا راسلتنا، نستخدم رسالتك للرد عليك فقط.'],
        ['حقوقك', 'حسب بلدك، قد يحق لك طلب نسخة من بياناتك أو تصحيحها أو حذفها، أو الاعتراض على استخدامها، أو تقديم شكوى إلى جهة حماية البيانات. ولأن الموقع بلا حسابات، لا نستطيع عادةً معرفة أي زيارة كانت لك.'],
        ['الأطفال', 'الموقع غير موجّه إلى من هم دون 13 سنة، ولا نجمع بياناتهم الشخصية عن علم.'],
        ['التغييرات والتواصل', 'إذا تغيّرت هذه السياسة، تظهر النسخة الجديدة هنا بتاريخ جديد. للأسئلة أو الطلبات المتعلقة ببياناتك، راسلنا على {mail} أو اطلب من MrM7md30 محادثة خاصة على {discord}، ولا تنشر بياناتك الشخصية في قناة عامة.']
      ]
    },
    terms: {
      title: 'شروط الاستخدام', says: 'قواعد استخدام LVL CS2، مشروع مجاني ومستقل من محبي CS2، وأرقامه تقديرية.',
      intro: 'باستخدامك LVL CS2 فأنت توافق على هذه الشروط. إذا لم توافق عليها، فلا تستخدم الموقع.',
      parts: [
        ['ما هو الموقع', 'موقع LVL CS2 دليل وحاسبة مجانية لميداليات الخدمة في CS2. لا تحتاج إلى حساب، ولا نطلب كلمة مرور Steam أبداً.'],
        ['لا علاقة لنا بشركة Valve', 'هذا مشروع مستقل من محبي اللعبة، لا يتبع Valve، وليس معتمداً ولا مدعوماً منها. Counter-Strike 2 وSteam وصور الميداليات ملك لشركة Valve، والأسماء والشعارات الأخرى ملك لأصحابها.'],
        ['الأرقام تقديرية', 'الخبرة ووقت اللعب والمواعيد مبنية على معلومات منشورة وعلى قياسات اللاعبين وتقديراتهم. وقد تغيّر Valve اللعبة في أي وقت. لا نعدك بأنك ستحصل على ميدالية، أو أنك ستحصل عليها في موعد محدد.'],
        ['الاستخدام المسموح', 'يمكنك استخدام الموقع ومشاركة روابطه ومشاركة البطاقات التي تصنعها. لا تهاجم الموقع ولا تُثقل عليه، ولا تحاول تجاوز حمايته، ولا تنسبه إلى نفسك.'],
        ['عملنا', 'الكود والتصميم والنصوص الأصلية © 2026 MrM7md30. اطلب إذننا قبل نسخها أو إعادة نشرها، إلا فيما يسمح به القانون.'],
        ['خطتك المحفوظة', 'خطتك محفوظة في متصفحك فقط. إذا مسحت بيانات المتصفح فستضيع، فاحفظ نسخة احتياطية إذا كانت تهمك.'],
        ['الدعم والمواقع الأخرى', 'الدعم عبر Buy Me a Coffee اختياري، ولا يشتري منتجاً ولا ميزة إضافية، وتخضع المدفوعات لشروط تلك الخدمة. ولسنا مسؤولين عن محتوى المواقع الأخرى التي نضع روابطها.'],
        ['المسؤولية', 'الموقع مجاني ومقدَّم «كما هو». لا نضمن خلوّه من الأخطاء أو توفّره دائماً. وبقدر ما يسمح به القانون، لسنا مسؤولين عن أي خسارة أو ضرر ينتج عن استخدامه. ولا يحدّ أي شيء هنا من الحقوق أو المسؤوليات التي لا يسمح القانون بتقييدها.'],
        ['التغييرات والتواصل', 'قد نغيّر الموقع أو نغلقه أو نحدّث هذه الشروط. التاريخ في الأعلى يبيّن النسخة الحالية. إذا اختلفت الترجمة، تُعتمد النسخة الإنجليزية ما لم ينص القانون على غير ذلك. للأسئلة، راسلنا على {mail} أو تواصل معنا على {discord}.']
      ]
    }
  },
  es: {
    updated: 'Última actualización: {d}',
    privacy: {
      title: 'Política de privacidad', says: 'Qué guarda LVL CS2 en tu navegador, qué ven el alojamiento y las estadísticas, y cómo cambiar tu elección.',
      intro: 'En resumen: sin cuentas, sin anuncios y nunca pedimos tus datos de acceso a Steam. Tu plan se queda en tu navegador.',
      parts: [
        ['Quién lleva este sitio', 'LVL CS2 (lvlcs2.com) es un proyecto independiente de fans creado por MrM7md30. «Nosotros» se refiere a ese proyecto. Al final explicamos cómo contactarnos.'],
        ['Lo que se queda en tu dispositivo', 'Tu nivel, XP, plan, partidas registradas, apodo, idioma, tema y elección de cookies se guardan en tu navegador. No los recibimos. La tarjeta de jugador y la copia de seguridad también se crean en tu dispositivo. Para borrarlo todo, elimina los datos de este sitio en los ajustes del navegador.', 'El enlace de un plan que compartes lleva en su dirección los detalles del plan, como la temporada, el nivel, la XP y el objetivo, pero no tu apodo. Quien tenga el enlace puede leerlo, y nuestros proveedores de alojamiento reciben la dirección cuando se abre.'],
        ['Lo que ven nuestros proveedores', 'El sitio está alojado en GitHub Pages y se entrega a través de Cloudflare. Como en cualquier web, reciben datos técnicos con cada solicitud, como tu dirección IP, el navegador, la dirección de la página y la hora. Los usan para entregar el sitio y protegerlo.', 'Cloudflare Web Analytics también cuenta las visitas sin cookies. Nos muestra totales, como páginas, países, navegadores y velocidad de carga.'],
        ['Mis datos, solo si lo usas', 'Cuando escribes una cuenta de Steam, nuestro pequeño servidor en Cloudflare pide a Steam lo que muestra su perfil público, es decir, el nombre, la imagen, el ID, el año de alta, las medallas, las insignias y si tiene un bloqueo de VAC, pide a Leetify sus últimas partidas y a csxp.gg su racha de XP Overload. Steam, Leetify y csxp.gg reciben el ID o el nombre de esa cuenta, no tu dirección IP. Si buscas por nombre, Steam recibe el texto que escribiste. No guardamos ninguna lista de las cuentas consultadas. La respuesta queda en la caché del servidor hasta 10 minutos, las medallas hasta una hora y las imágenes hasta 7 días.', 'La última cuenta que viste, el perfil que marcaste como tuyo con su nombre y la dirección de su imagen, y el nivel que anotaste se guardan en tu navegador. «Otro jugador» borra la primera y «Quitar mi perfil de este dispositivo» lo borra todo. Los jugadores que guardas quedan en tu navegador, con su nombre y la dirección de su imagen, hasta que los quites. Si no quieres que otros vean tu cuenta aquí, pon tu inventario de Steam en privado y oculta tus partidas en Leetify.'],
        ['Google Analytics, solo si lo permites', 'Si pulsas «{allow}», se carga Google Analytics y guarda las cookies {ga} y {ga2}, que duran hasta dos años. Nos dice cuánta gente visita el sitio, qué página abre, de qué web viene, su ubicación aproximada y su tipo de dispositivo. No le enviamos el plan de un enlace compartido y sus funciones publicitarias están desactivadas. Si pulsas «{min}», no se carga nada de Google.', 'Puedes cambiar tu elección cuando quieras en «{settings}», al final de la página {medal} o de la calculadora. Al desactivarlo también se borran esas cookies.'],
        ['Por qué podemos usar estos datos', 'Google Analytics solo funciona con tu consentimiento. Entregar y proteger el sitio, y contar visitas sin cookies, se basa en nuestro interés legítimo en que el sitio funcione.'],
        ['Quién más recibe datos', 'No vendemos tus datos. Solo llegan a {github}, {cloudflare} y, con tu consentimiento, {google}. Pueden tratarlos en otros países, incluido Estados Unidos, según sus propias políticas de privacidad. Steam, Leetify y csxp.gg reciben solo lo que dice el apartado Mis datos de arriba.', 'Los sitios que enlazamos, como Discord, YouTube y Buy Me a Coffee, tienen sus propias políticas. Si nos escribes, usamos tu mensaje solo para responderte.'],
        ['Tus derechos', 'Según dónde vivas, puedes pedir una copia de tus datos, su corrección o eliminación, oponerte a su uso o reclamar ante tu autoridad de protección de datos. Como no hay cuentas, normalmente no podemos saber qué visita fue la tuya.'],
        ['Menores', 'El sitio no está dirigido a menores de 13 años y no recogemos a sabiendas sus datos personales.'],
        ['Cambios y contacto', 'Si esta política cambia, la nueva versión aparecerá aquí con una nueva fecha. Si tienes preguntas o una solicitud sobre tus datos, escribe a {mail} o pide a MrM7md30 una conversación privada en {discord}. No publiques datos personales en un canal público.']
      ]
    },
    terms: {
      title: 'Términos de uso', says: 'Las reglas para usar LVL CS2, un proyecto de fans de CS2 gratuito e independiente cuyas cifras son estimaciones.',
      intro: 'Al usar LVL CS2 aceptas estos términos. Si no estás de acuerdo, no uses el sitio.',
      parts: [
        ['Qué es el sitio', 'LVL CS2 es una guía y calculadora gratuita de las medallas de servicio de CS2. No necesitas cuenta y nunca pedimos tu contraseña de Steam.'],
        ['Sin relación con Valve', 'Es un proyecto independiente de fans. No está afiliado a Valve ni cuenta con su aprobación o patrocinio. Counter-Strike 2, Steam y las imágenes de las medallas pertenecen a Valve, y los demás nombres y logotipos, a sus dueños.'],
        ['Las cifras son estimaciones', 'La XP, el tiempo de juego y las fechas se basan en información pública y en pruebas y estimaciones de jugadores. Valve puede cambiar el juego en cualquier momento. No prometemos que consigas una medalla ni que la consigas en una fecha concreta.'],
        ['Uso permitido', 'Puedes usar el sitio, compartir sus enlaces y compartir las tarjetas que crees. No lo ataques ni lo sobrecargues, no intentes saltarte su protección ni lo presentes como tuyo.'],
        ['Nuestro trabajo', 'El código, el diseño y los textos originales son © 2026 MrM7md30. Pídenos permiso antes de copiarlos o volver a publicarlos, salvo en lo que permita la ley.'],
        ['Tu plan guardado', 'Tu plan se guarda solo en tu navegador. Si borras los datos del navegador, se pierde, así que exporta una copia si te importa.'],
        ['Apoyo y otros sitios', 'El apoyo mediante Buy Me a Coffee es voluntario y no compra ningún producto ni función extra. Los pagos siguen las condiciones de ese servicio. No somos responsables del contenido de otros sitios que enlazamos.'],
        ['Responsabilidad', 'El sitio es gratuito y se ofrece «tal cual». No garantizamos que esté libre de errores ni siempre disponible. En la medida en que la ley lo permita, no respondemos por pérdidas o daños derivados de su uso. Nada de esto limita derechos o responsabilidades que la ley no permita limitar.'],
        ['Cambios y contacto', 'Podemos cambiar o cerrar el sitio y actualizar estos términos. La fecha de arriba indica la versión actual. Si una traducción difiere, vale la versión en inglés, salvo que la ley diga otra cosa. Si tienes preguntas, escribe a {mail} o contáctanos en {discord}.']
      ]
    }
  },
  pt: {
    updated: 'Última atualização: {d}',
    privacy: {
      title: 'Política de Privacidade', says: 'O que o LVL CS2 guarda no seu navegador, o que a hospedagem e as estatísticas veem e como mudar sua escolha.',
      intro: 'Em resumo: sem contas, sem anúncios, e nunca pedimos seu login da Steam. Seu plano fica no seu navegador.',
      parts: [
        ['Quem mantém este site', 'O LVL CS2 (lvlcs2.com) é um projeto independente de fãs feito por MrM7md30. “Nós” significa esse projeto. O contato está no fim da página.'],
        ['O que fica no seu dispositivo', 'Seu nível, XP, plano, partidas registradas, apelido, idioma, tema e escolha de cookies ficam salvos no seu navegador. Nós não os recebemos. O cartão de jogador e o arquivo de backup também são criados no seu dispositivo. Para apagar tudo, limpe os dados deste site nas configurações do navegador.', 'O link de um plano que você compartilha leva no endereço os detalhes do plano, como a temporada, o nível, o XP e a meta, mas não o seu apelido. Quem tiver o link pode ler isso, e nossos provedores de hospedagem recebem o endereço quando ele é aberto.'],
        ['O que nossos provedores veem', 'O site é hospedado no GitHub Pages e entregue pela Cloudflare. Como em qualquer site, eles recebem dados técnicos a cada solicitação, como seu endereço IP, navegador, o endereço da página e o horário. Usam esses dados para entregar o site e mantê-lo seguro.', 'O Cloudflare Web Analytics também conta as visitas sem cookies. Ele nos mostra totais, como páginas, países, navegadores e velocidade de carregamento.'],
        ['Meus dados, só se você usar', 'Quando você informa uma conta Steam, nosso pequeno servidor na Cloudflare pede à Steam o que o perfil público mostra, ou seja, nome, imagem, ID, ano de entrada, medalhas, emblemas e se há banimento VAC, pede ao Leetify as últimas partidas e ao csxp.gg a sequência de XP Overload. A Steam, o Leetify e o csxp.gg recebem o ID ou o nome dessa conta, não o seu endereço IP. Se você pesquisar por nome, a Steam recebe o texto digitado. Não guardamos nenhuma lista das contas consultadas. A resposta fica no cache do servidor por até 10 minutos, as medalhas por até uma hora e as imagens por até 7 dias.', 'A última conta que você viu, o perfil que marcou como seu com o nome e o endereço da imagem, e o nível que anotou ficam salvos no seu navegador. “Outro jogador” apaga a primeira, e “Remover meu perfil deste aparelho” apaga tudo. Os jogadores que você salva ficam no seu navegador, com nome e endereço da imagem, até você os remover. Se você não quer que outros vejam sua conta aqui, deixe seu inventário da Steam privado e oculte suas partidas no Leetify.'],
        ['Google Analytics, só se você permitir', 'Se você tocar em “{allow}”, o Google Analytics é carregado e grava os cookies {ga} e {ga2}, que duram até dois anos. Ele nos diz quantas pessoas visitam, qual página abrem, de qual site vieram, sua localização aproximada e o tipo de dispositivo. Não enviamos a ele o plano de um link compartilhado, e os recursos de anúncios estão desligados. Se você tocar em “{min}”, nada é carregado do Google.', 'Você pode mudar sua escolha quando quiser em “{settings}”, no fim da página {medal} ou da calculadora. Desativar também apaga esses cookies.'],
        ['Por que podemos usar esses dados', 'O Google Analytics só funciona com o seu consentimento. Entregar e proteger o site, e contar visitas sem cookies, se baseia no nosso interesse legítimo em um site que funcione.'],
        ['Quem mais recebe dados', 'Não vendemos seus dados. Eles vão apenas para {github}, {cloudflare} e, com o seu consentimento, {google}. Essas empresas podem tratá-los em outros países, inclusive nos Estados Unidos, conforme suas próprias políticas de privacidade. A Steam, o Leetify e o csxp.gg recebem apenas o que diz a parte Meus dados acima.', 'Os sites que indicamos, como Discord, YouTube e Buy Me a Coffee, têm políticas próprias. Se você nos escrever, usamos sua mensagem apenas para responder.'],
        ['Seus direitos', 'Dependendo de onde você mora, você pode pedir uma cópia dos seus dados, a correção ou exclusão deles, opor-se ao uso ou reclamar à autoridade de proteção de dados. Como não há contas, normalmente não conseguimos saber qual visita foi a sua.'],
        ['Crianças', 'O site não é voltado a menores de 13 anos, e não coletamos conscientemente os dados pessoais deles.'],
        ['Mudanças e contato', 'Se esta política mudar, a nova versão aparece aqui com uma nova data. Para perguntas ou pedidos sobre seus dados, escreva para {mail} ou peça a MrM7md30 uma conversa privada no {discord}. Não publique dados pessoais em um canal público.']
      ]
    },
    terms: {
      title: 'Termos de Uso', says: 'As regras para usar o LVL CS2, um projeto de fãs de CS2 gratuito e independente cujos números são estimativas.',
      intro: 'Ao usar o LVL CS2, você concorda com estes termos. Se não concordar, não use o site.',
      parts: [
        ['O que é o site', 'O LVL CS2 é um guia e uma calculadora gratuita das medalhas de serviço do CS2. Você não precisa de conta, e nunca pedimos sua senha da Steam.'],
        ['Sem ligação com a Valve', 'Este é um projeto independente de fãs. Não é afiliado à Valve, nem aprovado ou patrocinado por ela. Counter-Strike 2, Steam e as imagens das medalhas pertencem à Valve, e os demais nomes e logotipos, aos seus donos.'],
        ['Os números são estimativas', 'XP, tempo de jogo e datas se baseiam em informações públicas e em testes e estimativas de jogadores. A Valve pode mudar o jogo a qualquer momento. Não prometemos que você vai conseguir uma medalha, nem que vai consegui-la até certa data.'],
        ['Uso permitido', 'Você pode usar o site, compartilhar links e compartilhar os cartões que criar. Não o ataque nem o sobrecarregue, não tente burlar sua proteção e não o apresente como seu.'],
        ['Nosso trabalho', 'O código, o design e os textos originais são © 2026 MrM7md30. Peça permissão antes de copiá-los ou republicá-los, exceto quando a lei permitir.'],
        ['Seu plano salvo', 'Seu plano fica apenas no seu navegador. Se você limpar os dados do navegador, ele se perde. Exporte um backup se ele for importante para você.'],
        ['Apoio e outros sites', 'O apoio pelo Buy Me a Coffee é voluntário e não compra nenhum produto nem recurso extra. Os pagamentos seguem os termos desse serviço. Não somos responsáveis pelo conteúdo de outros sites que indicamos.'],
        ['Responsabilidade', 'O site é gratuito e oferecido “como está”. Não garantimos que esteja livre de erros ou sempre disponível. Até onde a lei permitir, não respondemos por perdas ou danos decorrentes do uso. Nada aqui limita direitos ou responsabilidades que a lei não permita limitar.'],
        ['Mudanças e contato', 'Podemos mudar ou encerrar o site e atualizar estes termos. A data acima mostra a versão atual. Se uma tradução for diferente, vale a versão em inglês, salvo se a lei disser o contrário. Para perguntas, escreva para {mail} ou fale conosco no {discord}.']
      ]
    }
  },
  ru: {
    updated: 'Последнее обновление: {d}',
    privacy: {
      title: 'Политика конфиденциальности', says: 'Что LVL CS2 хранит в вашем браузере, что видят хостинг и счётчики и как изменить свой выбор.',
      intro: 'Коротко: без аккаунтов, без рекламы, и мы никогда не просим данные для входа в Steam. Ваш план остаётся в вашем браузере.',
      parts: [
        ['Кто ведёт сайт', 'LVL CS2 (lvlcs2.com) — независимый фанатский проект, автор — MrM7md30. «Мы» означает этот проект. Как с нами связаться, написано в конце.'],
        ['Что остаётся на вашем устройстве', 'Уровень, опыт, план, записанные матчи, ник, язык, тема и выбор по cookie хранятся в вашем браузере. Мы их не получаем. Карточка игрока и резервная копия тоже создаются на вашем устройстве. Чтобы стереть всё, удалите данные этого сайта в настройках браузера.', 'Ссылка на план, которой вы делитесь, содержит в адресе данные плана, например сезон, уровень, опыт и цель, но не ник. Их может прочитать любой, у кого есть ссылка, а при её открытии адрес получают наши хостинг-провайдеры.'],
        ['Что видят наши провайдеры', 'Сайт размещён на GitHub Pages и передаётся через Cloudflare. Как и на любом сайте, с каждым запросом они получают технические данные: IP-адрес, браузер, адрес страницы и время. Они нужны, чтобы передавать сайт и защищать его.', 'Cloudflare Web Analytics также считает посещения без cookie. Мы видим только итоги: страницы, страны, браузеры и скорость загрузки.'],
        ['Статистика, только если вы ей пользуетесь', 'Когда вы указываете аккаунт Steam, наш небольшой сервер на Cloudflare запрашивает у Steam то, что видно в открытом профиле: имя, картинку, ID, год регистрации, медали, значки и наличие блокировки VAC, у Leetify — последние матчи, а у csxp.gg — серию XP Overload. Steam, Leetify и csxp.gg получают ID или имя этого аккаунта, но не ваш IP-адрес. При поиске по имени Steam получает введённый вами текст. Мы не ведём список запрошенных аккаунтов. Ответ хранится в кэше сервера до 10 минут, медали — до часа, картинки — до 7 дней.', 'Последний открытый аккаунт, профиль, который вы назвали своим, с именем и адресом картинки, и записанный вами уровень хранятся в вашем браузере. Кнопка «Другой игрок» удаляет первый, а «Удалить мой профиль с этого устройства» — всё сразу. Сохранённые вами игроки остаются в браузере с именем и адресом картинки, пока вы их не уберёте. Если вы не хотите, чтобы другие видели здесь ваш аккаунт, закройте инвентарь в Steam и скройте матчи на Leetify.'],
        ['Google Analytics — только с вашего разрешения', 'Если нажать «{allow}», загружается Google Analytics и сохраняет файлы cookie {ga} и {ga2} на срок до двух лет. Мы узнаём, сколько людей заходит на сайт, какую страницу они открывают, с какого сайта пришли, их примерное местоположение и тип устройства. План из общей ссылки мы туда не передаём, рекламные функции отключены. Если нажать «{min}», от Google ничего не загружается.', 'Изменить выбор можно в любой момент: «{settings}» внизу страницы «{medal}» или калькулятора. При отключении эти cookie удаляются.'],
        ['Почему мы можем использовать эти данные', 'Google Analytics работает только с вашего согласия. Передача и защита сайта, а также подсчёт посещений без cookie основаны на нашем законном интересе в том, чтобы сайт работал.'],
        ['Кто ещё получает данные', 'Мы не продаём ваши данные. Их получают только {github}, {cloudflare} и, с вашего согласия, {google}. Они могут обрабатывать их в других странах, включая США, по своим правилам конфиденциальности. Steam, Leetify и csxp.gg получают только то, что указано выше в разделе о статистике.', 'У сайтов, на которые мы ссылаемся, например Discord, YouTube и Buy Me a Coffee, свои правила. Если вы нам напишете, сообщение нужно нам только для ответа.'],
        ['Ваши права', 'В зависимости от страны вы можете запросить копию своих данных, их исправление или удаление, возразить против их использования или пожаловаться в орган по защите данных. Аккаунтов у нас нет, поэтому обычно мы не можем определить, какое посещение было вашим.'],
        ['Дети', 'Сайт не предназначен для детей младше 13 лет, и мы сознательно не собираем их личные данные.'],
        ['Изменения и связь', 'Если политика изменится, новая версия появится здесь с новой датой. С вопросами и запросами о своих данных пишите на {mail} или обращайтесь к MrM7md30 в личной беседе в {discord}. Не публикуйте личные данные в открытом канале.']
      ]
    },
    terms: {
      title: 'Условия использования', says: 'Правила использования LVL CS2 — бесплатного независимого фанатского проекта по CS2, цифры которого являются оценками.',
      intro: 'Пользуясь LVL CS2, вы соглашаетесь с этими условиями. Если вы не согласны, пожалуйста, не пользуйтесь сайтом.',
      parts: [
        ['Что это за сайт', 'LVL CS2 — бесплатный гид и калькулятор медалей за службу в CS2. Аккаунт не нужен, и мы никогда не просим пароль от Steam.'],
        ['Мы не связаны с Valve', 'Это независимый фанатский проект. Он не связан с Valve, не одобрен и не спонсируется ею. Counter-Strike 2, Steam и изображения медалей принадлежат Valve, остальные названия и логотипы — их владельцам.'],
        ['Цифры — это оценки', 'Опыт, время игры и даты основаны на открытых данных, замерах и оценках игроков. Valve может изменить игру в любой момент. Мы не обещаем, что вы получите медаль или получите её к определённой дате.'],
        ['Что можно и нельзя', 'Можно пользоваться сайтом, делиться ссылками и своими карточками. Нельзя атаковать или перегружать сайт, обходить его защиту и выдавать его за свой.'],
        ['Наша работа', 'Исходный код, дизайн и тексты © 2026 MrM7md30. Спросите нас, прежде чем копировать или публиковать их, кроме случаев, разрешённых законом.'],
        ['Ваш сохранённый план', 'План хранится только в вашем браузере. Если очистить данные браузера, он пропадёт, поэтому сохраните резервную копию, если он вам важен.'],
        ['Поддержка и другие сайты', 'Поддержка через Buy Me a Coffee добровольна и не даёт товаров или дополнительных функций. Платежи проходят по условиям этого сервиса. Мы не отвечаем за содержание других сайтов, на которые ссылаемся.'],
        ['Ответственность', 'Сайт бесплатный и предоставляется «как есть». Мы не гарантируем, что в нём нет ошибок и что он всегда доступен. В пределах, допустимых законом, мы не отвечаем за убытки или ущерб от его использования. Ничто здесь не ограничивает права и ответственность, которые закон не позволяет ограничить.'],
        ['Изменения и связь', 'Мы можем изменить или закрыть сайт и обновить эти условия. Дата вверху указывает на текущую версию. Если перевод расходится с оригиналом, действует английская версия, если закон не требует иного. С вопросами пишите на {mail} или в {discord}.']
      ]
    }
  },
  tr: {
    updated: 'Son güncelleme: {d}',
    privacy: {
      title: 'Gizlilik Politikası', says: 'LVL CS2 tarayıcında neyi saklar, barındırma ve istatistik hizmetleri neyi görür ve seçimini nasıl değiştirirsin.',
      intro: 'Kısaca: hesap yok, reklam yok ve Steam giriş bilgilerini asla istemeyiz. Planın tarayıcında kalır.',
      parts: [
        ['Siteyi kim yönetiyor', 'LVL CS2 (lvlcs2.com), MrM7md30 tarafından geliştirilen bağımsız bir hayran projesidir. “Biz” bu projeyi ifade eder. Bize nasıl ulaşacağın sayfanın sonunda yazıyor.'],
        ['Cihazında kalanlar', 'Seviyen, XP’n, planın, kaydettiğin maçlar, takma adın, dilin, teman ve çerez seçimin tarayıcında saklanır. Bunlar bize ulaşmaz. Oyuncu kartı ve yedek dosyası da cihazında oluşturulur. Her şeyi silmek için tarayıcı ayarlarından bu sitenin verilerini temizle.', 'Paylaştığın plan bağlantısı adresinde sezon, seviye, XP ve hedef gibi plan ayrıntılarını taşır, takma adını taşımaz. Bağlantıya sahip olan herkes bunları okuyabilir ve bağlantı açıldığında adres barındırma sağlayıcılarımıza ulaşır.'],
        ['Barındırma sağlayıcılarımızın gördükleri', 'Site GitHub Pages’te barındırılır ve Cloudflare üzerinden sunulur. Her sitede olduğu gibi, her istekte IP adresin, tarayıcın, sayfanın adresi ve saat gibi teknik verileri alırlar. Bunları siteyi sunmak ve güvende tutmak için kullanırlar.', 'Cloudflare Web Analytics de ziyaretleri çerezsiz sayar. Bize sayfalar, ülkeler, tarayıcılar ve yükleme hızı gibi toplamları gösterir.'],
        ['Verilerim, yalnızca kullanırsan', 'Bir Steam hesabı yazdığında Cloudflare’deki küçük sunucumuz Steam’den herkese açık profilde görünenleri, yani adı, resmi, kimliği, katılım yılını, madalyaları, rozetleri ve VAC yasağı durumunu, Leetify’dan son maçları, csxp.gg’den de art arda XP Overload haftalarını ister. Steam, Leetify ve csxp.gg o hesabın kimliğini veya adını alır, senin IP adresini almaz. Adla arama yaparsan Steam yazdığın metni alır. Sorgulanan hesapların listesini tutmayız. Yanıt sunucunun önbelleğinde en fazla 10 dakika, madalyalar en fazla bir saat, resimler en fazla 7 gün kalır.', 'Son baktığın hesap, adı ve resim adresiyle birlikte kendi profilin olarak seçtiğin hesap ve girdiğin seviye tarayıcında saklanır. “Başka oyuncu” ilkini, “Profilimi bu cihazdan kaldır” hepsini siler. Kaydettiğin oyuncular, adları ve resim adresleriyle, sen çıkarana kadar tarayıcında kalır. Başkalarının hesabını burada görmesini istemiyorsan Steam envanterini gizli yap ve maçlarını Leetify’da gizle.'],
        ['Google Analytics, yalnızca izin verirsen', '“{allow}” düğmesine basarsan Google Analytics yüklenir ve en fazla iki yıl kalan {ga} ve {ga2} çerezlerini kaydeder. Bize kaç kişinin geldiğini, hangi sayfayı açtığını, hangi siteden geldiğini, yaklaşık konumunu ve cihaz türünü söyler. Paylaşılan bağlantıdaki planı ona göndermeyiz ve reklam özellikleri kapalıdır. “{min}” düğmesine basarsan Google’dan hiçbir şey yüklenmez.', 'Seçimini istediğin zaman {medal} sayfasının veya hesaplayıcının altındaki “{settings}” ile değiştirebilirsin. Kapatmak bu çerezleri de siler.'],
        ['Bu verileri neden kullanabiliyoruz', 'Google Analytics yalnızca onayınla çalışır. Siteyi sunmak, korumak ve ziyaretleri çerezsiz saymak, çalışan bir siteye yönelik meşru menfaatimize dayanır.'],
        ['Verileri başka kim alıyor', 'Verilerini satmayız. Veriler yalnızca {github}, {cloudflare} ve onay verirsen {google} hizmetlerine gider. Bu şirketler verileri ABD dahil başka ülkelerde kendi gizlilik politikalarına göre işleyebilir. Steam, Leetify ve csxp.gg yalnızca yukarıdaki Verilerim bölümünde yazanları alır.', 'Discord, YouTube ve Buy Me a Coffee gibi bağlantı verdiğimiz sitelerin kendi politikaları vardır. Bize yazarsan mesajını yalnızca sana yanıt vermek için kullanırız.'],
        ['Hakların', 'Yaşadığın yere göre verilerinin bir kopyasını, düzeltilmesini veya silinmesini isteyebilir, kullanılmasına itiraz edebilir ya da veri koruma kurumuna şikâyette bulunabilirsin. Hesap olmadığı için genellikle hangi ziyaretin sana ait olduğunu bilemeyiz.'],
        ['Çocuklar', 'Site 13 yaşından küçüklere yönelik değildir ve onların kişisel verilerini bilerek toplamayız.'],
        ['Değişiklikler ve iletişim', 'Bu politika değişirse yeni sürüm burada yeni bir tarihle yayımlanır. Soruların veya verilerinle ilgili taleplerin için {mail} adresine yaz ya da {discord} üzerinden MrM7md30 ile özel bir görüşme iste. Kişisel bilgilerini herkese açık bir kanalda paylaşma.']
      ]
    },
    terms: {
      title: 'Kullanım Koşulları', says: 'Ücretsiz ve bağımsız bir CS2 hayran projesi olan, rakamları tahmin niteliğindeki LVL CS2’yi kullanma kuralları.',
      intro: 'LVL CS2’yi kullanarak bu koşulları kabul edersin. Kabul etmiyorsan lütfen siteyi kullanma.',
      parts: [
        ['Site nedir', 'LVL CS2, CS2 Hizmet Madalyaları için ücretsiz bir rehber ve hesaplayıcıdır. Hesap gerekmez ve Steam şifreni asla istemeyiz.'],
        ['Valve ile bağlantımız yok', 'Bu bağımsız bir hayran projesidir. Valve ile bağlantılı değildir, Valve tarafından onaylanmamış veya desteklenmemiştir. Counter-Strike 2, Steam ve madalya görselleri Valve’a, diğer adlar ve logolar sahiplerine aittir.'],
        ['Rakamlar tahmindir', 'XP, oyun süresi ve tarihler herkese açık bilgilere, oyuncu testlerine ve tahminlerine dayanır. Valve oyunu istediği zaman değiştirebilir. Madalya alacağına veya onu belirli bir tarihe kadar alacağına söz vermiyoruz.'],
        ['İzin verilen kullanım', 'Siteyi kullanabilir, bağlantılarını ve oluşturduğun kartları paylaşabilirsin. Siteye saldırma, onu aşırı yükleme, korumasını aşmaya çalışma ve kendi siten gibi gösterme.'],
        ['Çalışmamız', 'Özgün kod, tasarım ve metinler © 2026 MrM7md30. Yasanın izin verdiği durumlar dışında kopyalamadan veya yeniden yayımlamadan önce bize sor.'],
        ['Kayıtlı planın', 'Planın yalnızca tarayıcında saklanır. Tarayıcı verilerini temizlersen kaybolur, senin için önemliyse yedeğini dışa aktar.'],
        ['Destek ve diğer siteler', 'Buy Me a Coffee ile destek isteğe bağlıdır ve bir ürün ya da ek özellik satın almaz. Ödemeler o hizmetin koşullarına tabidir. Bağlantı verdiğimiz diğer sitelerin içeriğinden sorumlu değiliz.'],
        ['Sorumluluk', 'Site ücretsizdir ve “olduğu gibi” sunulur. Hatasız veya her zaman erişilebilir olacağını garanti etmeyiz. Yasanın izin verdiği ölçüde, kullanımından doğan kayıp veya zararlardan sorumlu değiliz. Buradaki hiçbir şey, yasanın sınırlandırılmasına izin vermediği hakları veya sorumlulukları sınırlamaz.'],
        ['Değişiklikler ve iletişim', 'Siteyi değiştirebilir veya kapatabilir, bu koşulları güncelleyebiliriz. Yukarıdaki tarih geçerli sürümü gösterir. Bir çeviri farklıysa, yasa aksini söylemedikçe İngilizce sürüm geçerlidir. Soruların için {mail} adresine yaz veya bize {discord} üzerinden ulaş.']
      ]
    }
  },
  de: {
    updated: 'Zuletzt aktualisiert: {d}',
    privacy: {
      title: 'Datenschutzerklärung', says: 'Was LVL CS2 in deinem Browser speichert, was Hosting und Statistik sehen und wie du deine Wahl änderst.',
      intro: 'Kurz gesagt: keine Konten, keine Werbung, und wir fragen nie nach deinen Steam-Zugangsdaten. Dein Plan bleibt in deinem Browser.',
      parts: [
        ['Wer diese Seite betreibt', 'LVL CS2 (lvlcs2.com) ist ein unabhängiges Fanprojekt von MrM7md30. Mit „wir“ ist dieses Projekt gemeint. Wie du uns erreichst, steht am Ende.'],
        ['Was auf deinem Gerät bleibt', 'Level, XP, Plan, eingetragene Matches, Spitzname, Sprache, Farbschema und deine Cookie-Wahl werden in deinem Browser gespeichert. Wir erhalten sie nicht. Auch die Spielerkarte und die Sicherungsdatei entstehen auf deinem Gerät. Um alles zu löschen, entferne die Daten dieser Website in den Browsereinstellungen.', 'Ein geteilter Plan-Link enthält in der Adresse die Angaben deines Plans, etwa Saison, Level, XP und Ziel, aber nicht deinen Spitznamen. Wer den Link hat, kann das lesen, und unsere Hosting-Anbieter erhalten die Adresse beim Öffnen.'],
        ['Was unsere Hosting-Anbieter sehen', 'Die Seite liegt bei GitHub Pages und wird über Cloudflare ausgeliefert. Wie bei jeder Website erhalten beide mit jeder Anfrage technische Daten, etwa deine IP-Adresse, den Browser, die Seitenadresse und die Uhrzeit. Sie nutzen sie, um die Seite auszuliefern und zu schützen.', 'Cloudflare Web Analytics zählt außerdem Besuche ohne Cookies. Wir sehen dort Summen, etwa Seiten, Länder, Browser und Ladezeiten.'],
        ['Meine Werte, nur wenn du sie nutzt', 'Wenn du ein Steam-Konto eingibst, fragt unser kleiner Server bei Cloudflare Steam nach dem, was das öffentliche Profil zeigt, also Name, Bild, ID, Beitrittsjahr, Medaillen, Abzeichen und VAC-Bann, Leetify nach den letzten Matches und csxp.gg nach den XP-Overload-Wochen in Folge. Steam, Leetify und csxp.gg erhalten die ID oder den Namen dieses Kontos, nicht deine IP-Adresse. Bei der Suche nach einem Namen erhält Steam den eingegebenen Text. Wir führen keine Liste der abgefragten Konten. Die Antwort bleibt bis zu 10 Minuten im Zwischenspeicher des Servers, Medaillen bis zu einer Stunde, Bilder bis zu 7 Tage.', 'Das zuletzt angesehene Konto, das Profil, das du als deines gewählt hast, mit Name und Bildadresse, und die eingetragene Stufe werden in deinem Browser gespeichert. „Anderer Spieler“ löscht das erste, „Mein Profil von diesem Gerät entfernen“ löscht alles. Gemerkte Spieler bleiben mit Name und Bildadresse in deinem Browser, bis du sie entfernst. Wenn andere dein Konto hier nicht sehen sollen, stell dein Steam-Inventar auf privat und verbirg deine Matches bei Leetify.'],
        ['Google Analytics, nur mit deiner Erlaubnis', 'Wenn du auf „{allow}“ drückst, wird Google Analytics geladen und setzt die Cookies {ga} und {ga2}, die bis zu zwei Jahre bleiben. Wir erfahren, wie viele Menschen die Seite besuchen, welche Seite sie öffnen, von welcher Website sie kommen, ihren ungefähren Standort und ihren Gerätetyp. Den Plan aus einem geteilten Link senden wir nicht mit, und die Werbefunktionen sind aus. Wenn du auf „{min}“ drückst, wird nichts von Google geladen.', 'Du kannst deine Wahl jederzeit unter „{settings}“ am Ende der Seite „{medal}“ oder des Rechners ändern. Beim Ausschalten werden diese Cookies auch gelöscht.'],
        ['Warum wir diese Daten nutzen dürfen', 'Google Analytics läuft nur mit deiner Einwilligung. Auslieferung und Schutz der Seite sowie das Zählen von Besuchen ohne Cookies beruhen auf unserem berechtigten Interesse an einer funktionierenden Seite.'],
        ['Wer sonst Daten erhält', 'Wir verkaufen deine Daten nicht. Sie gehen nur an {github}, {cloudflare} und, mit deiner Einwilligung, {google}. Diese Anbieter können sie in anderen Ländern, auch in den USA, nach ihren eigenen Datenschutzregeln verarbeiten. Steam, Leetify und csxp.gg erhalten nur, was oben unter „Meine Werte“ steht.', 'Verlinkte Seiten wie Discord, YouTube und Buy Me a Coffee haben eigene Regeln. Wenn du uns schreibst, nutzen wir deine Nachricht nur, um dir zu antworten.'],
        ['Deine Rechte', 'Je nach Wohnort kannst du eine Kopie deiner Daten, ihre Berichtigung oder Löschung verlangen, ihrer Nutzung widersprechen oder dich bei deiner Datenschutzbehörde beschweren. Da es keine Konten gibt, können wir meist nicht erkennen, welcher Besuch deiner war.'],
        ['Kinder', 'Die Seite richtet sich nicht an Kinder unter 13 Jahren, und wir erheben nicht wissentlich deren personenbezogene Daten.'],
        ['Änderungen und Kontakt', 'Wenn sich diese Erklärung ändert, steht die neue Fassung hier mit neuem Datum. Bei Fragen oder Anliegen zu deinen Daten schreib an {mail} oder bitte MrM7md30 auf {discord} um ein privates Gespräch. Poste keine persönlichen Daten in einem öffentlichen Kanal.']
      ]
    },
    terms: {
      title: 'Nutzungsbedingungen', says: 'Die Regeln für LVL CS2, ein kostenloses und unabhängiges CS2-Fanprojekt, dessen Zahlen Schätzungen sind.',
      intro: 'Mit der Nutzung von LVL CS2 stimmst du diesen Bedingungen zu. Wenn du nicht einverstanden bist, nutze die Seite bitte nicht.',
      parts: [
        ['Was die Seite ist', 'LVL CS2 ist ein kostenloser Ratgeber und Rechner für die CS2-Dienstmedaillen. Du brauchst kein Konto, und wir fragen nie nach deinem Steam-Passwort.'],
        ['Keine Verbindung zu Valve', 'Dies ist ein unabhängiges Fanprojekt. Es ist weder mit Valve verbunden noch von Valve gebilligt oder gesponsert. Counter-Strike 2, Steam und die Medaillenbilder gehören Valve, andere Namen und Logos ihren Eigentümern.'],
        ['Die Zahlen sind Schätzungen', 'XP, Spielzeit und Termine beruhen auf öffentlichen Angaben sowie auf Tests und Schätzungen von Spielern. Valve kann das Spiel jederzeit ändern. Wir versprechen nicht, dass du eine Medaille bekommst oder sie bis zu einem bestimmten Datum bekommst.'],
        ['Erlaubte Nutzung', 'Du darfst die Seite nutzen, Links zu ihr und deine erstellten Karten teilen. Greife sie nicht an, überlaste sie nicht, umgehe ihren Schutz nicht und gib sie nicht als deine eigene aus.'],
        ['Unsere Arbeit', 'Der eigene Code, das Design und die Texte sind © 2026 MrM7md30. Frag uns, bevor du sie kopierst oder neu veröffentlichst, außer das Gesetz erlaubt es.'],
        ['Dein gespeicherter Plan', 'Dein Plan liegt nur in deinem Browser. Wenn du die Browserdaten löschst, ist er weg. Exportiere eine Sicherung, wenn er dir wichtig ist.'],
        ['Unterstützung und andere Seiten', 'Unterstützung über Buy Me a Coffee ist freiwillig und kauft weder ein Produkt noch eine Zusatzfunktion. Für Zahlungen gelten die Bedingungen dieses Dienstes. Für Inhalte anderer Seiten, die wir verlinken, sind wir nicht verantwortlich.'],
        ['Haftung', 'Die Seite ist kostenlos und wird „wie sie ist“ bereitgestellt. Wir garantieren nicht, dass sie fehlerfrei oder immer erreichbar ist. Soweit gesetzlich zulässig, haften wir nicht für Verluste oder Schäden aus ihrer Nutzung. Rechte und Haftung, die das Gesetz nicht einschränken lässt, bleiben unberührt.'],
        ['Änderungen und Kontakt', 'Wir können die Seite ändern oder schließen und diese Bedingungen aktualisieren. Das Datum oben zeigt die aktuelle Fassung. Weicht eine Übersetzung ab, gilt die englische Fassung, soweit das Gesetz nichts anderes vorsieht. Bei Fragen schreib an {mail} oder erreiche uns auf {discord}.']
      ]
    }
  },
  pl: {
    updated: 'Ostatnia aktualizacja: {d}',
    privacy: {
      title: 'Polityka prywatności', says: 'Co LVL CS2 zapisuje w twojej przeglądarce, co widzą hosting i statystyki oraz jak zmienić swój wybór.',
      intro: 'W skrócie: bez kont, bez reklam i nigdy nie prosimy o dane logowania do Steam. Twój plan zostaje w twojej przeglądarce.',
      parts: [
        ['Kto prowadzi tę stronę', 'LVL CS2 (lvlcs2.com) to niezależny projekt fanowski, którego autorem jest MrM7md30. „My” oznacza ten projekt. Kontakt znajdziesz na końcu.'],
        ['Co zostaje na twoim urządzeniu', 'Poziom, XP, plan, zapisane mecze, nick, język, motyw i wybór dotyczący cookie są zapisane w twojej przeglądarce. Nie otrzymujemy ich. Karta gracza i kopia zapasowa też powstają na twoim urządzeniu. Aby usunąć wszystko, wyczyść dane tej strony w ustawieniach przeglądarki.', 'Udostępniany link do planu zawiera w adresie szczegóły planu, takie jak sezon, poziom, XP i cel, ale nie nick. Może je odczytać każdy, kto ma link, a po jego otwarciu adres trafia do naszych dostawców hostingu.'],
        ['Co widzą nasi dostawcy', 'Strona działa na GitHub Pages i jest dostarczana przez Cloudflare. Jak w każdej witrynie, z każdym żądaniem otrzymują oni dane techniczne, takie jak adres IP, przeglądarka, adres strony i godzina. Używają ich, by dostarczać stronę i ją chronić.', 'Cloudflare Web Analytics liczy też wizyty bez plików cookie. Pokazuje nam sumy, takie jak strony, kraje, przeglądarki i szybkość ładowania.'],
        ['Moje dane, tylko jeśli z nich korzystasz', 'Gdy wpiszesz konto Steam, nasz mały serwer w Cloudflare pyta Steam o to, co pokazuje profil publiczny, czyli nazwę, obraz, ID, rok dołączenia, medale, odznaki i ban VAC, Leetify o ostatnie mecze, a csxp.gg o serię XP Overload. Steam, Leetify i csxp.gg otrzymują ID lub nazwę tego konta, a nie twój adres IP. Przy wyszukiwaniu po nazwie Steam otrzymuje wpisany tekst. Nie prowadzimy listy sprawdzanych kont. Odpowiedź pozostaje w pamięci podręcznej serwera do 10 minut, medale do godziny, a obrazy do 7 dni.', 'Ostatnio oglądane konto, profil wybrany jako twój z nazwą i adresem obrazu oraz podany poziom są zapisane w twojej przeglądarce. „Inny gracz” usuwa pierwsze, a „Usuń mój profil z tego urządzenia” usuwa wszystko. Zapisani gracze pozostają w przeglądarce z nazwą i adresem obrazu, dopóki ich nie usuniesz. Jeśli nie chcesz, by inni widzieli tu twoje konto, ustaw ekwipunek Steam jako prywatny i ukryj mecze w Leetify.'],
        ['Google Analytics, tylko za twoją zgodą', 'Jeśli naciśniesz „{allow}”, wczyta się Google Analytics i zapisze pliki cookie {ga} i {ga2}, które działają do dwóch lat. Dowiadujemy się, ile osób odwiedza stronę, którą podstronę otwierają, z jakiej witryny przyszły, jakie jest ich przybliżone położenie i typ urządzenia. Nie wysyłamy tam planu z udostępnionego linku, a funkcje reklamowe są wyłączone. Jeśli naciśniesz „{min}”, nic nie wczyta się z Google.', 'Wybór możesz zmienić w każdej chwili przez „{settings}” na dole strony „{medal}” lub kalkulatora. Wyłączenie usuwa też te pliki cookie.'],
        ['Dlaczego możemy używać tych danych', 'Google Analytics działa tylko za twoją zgodą. Dostarczanie i ochrona strony oraz liczenie wizyt bez cookie opierają się na naszym prawnie uzasadnionym interesie, jakim jest działająca strona.'],
        ['Kto jeszcze otrzymuje dane', 'Nie sprzedajemy twoich danych. Trafiają tylko do {github}, {cloudflare} i, za twoją zgodą, {google}. Firmy te mogą przetwarzać je w innych krajach, w tym w USA, według własnych zasad prywatności. Steam, Leetify i csxp.gg otrzymują tylko to, co opisano wyżej w części Moje dane.', 'Strony, do których linkujemy, takie jak Discord, YouTube i Buy Me a Coffee, mają własne zasady. Jeśli do nas napiszesz, użyjemy wiadomości tylko po to, by odpowiedzieć.'],
        ['Twoje prawa', 'Zależnie od miejsca zamieszkania możesz poprosić o kopię swoich danych, ich poprawienie lub usunięcie, sprzeciwić się ich użyciu albo złożyć skargę do organu ochrony danych. Nie ma tu kont, więc zwykle nie wiemy, która wizyta była twoja.'],
        ['Dzieci', 'Strona nie jest skierowana do dzieci poniżej 13 lat i nie zbieramy świadomie ich danych osobowych.'],
        ['Zmiany i kontakt', 'Jeśli ta polityka się zmieni, nowa wersja pojawi się tutaj z nową datą. W razie pytań lub próśb dotyczących twoich danych napisz na {mail} lub poproś MrM7md30 o prywatną rozmowę na {discord}. Nie publikuj danych osobowych na publicznym kanale.']
      ]
    },
    terms: {
      title: 'Warunki korzystania', says: 'Zasady korzystania z LVL CS2, darmowego i niezależnego projektu fanów CS2, którego liczby są szacunkami.',
      intro: 'Korzystając z LVL CS2, akceptujesz te warunki. Jeśli się z nimi nie zgadzasz, nie korzystaj ze strony.',
      parts: [
        ['Czym jest ta strona', 'LVL CS2 to darmowy poradnik i kalkulator medali za służbę w CS2. Nie potrzebujesz konta i nigdy nie prosimy o hasło do Steam.'],
        ['Brak związku z Valve', 'To niezależny projekt fanowski. Nie jest powiązany z Valve ani przez nią zatwierdzony czy sponsorowany. Counter-Strike 2, Steam i grafiki medali należą do Valve, a inne nazwy i logotypy do ich właścicieli.'],
        ['Liczby są szacunkami', 'XP, czas gry i daty opierają się na publicznych informacjach oraz testach i szacunkach graczy. Valve może zmienić grę w każdej chwili. Nie obiecujemy, że zdobędziesz medal ani że zdobędziesz go do określonego dnia.'],
        ['Dozwolone użycie', 'Możesz korzystać ze strony, udostępniać linki do niej i swoje karty. Nie atakuj jej ani nie przeciążaj, nie próbuj omijać jej zabezpieczeń i nie podawaj jej za własną.'],
        ['Nasza praca', 'Oryginalny kod, projekt graficzny i teksty © 2026 MrM7md30. Zapytaj nas, zanim je skopiujesz lub opublikujesz ponownie, chyba że pozwala na to prawo.'],
        ['Twój zapisany plan', 'Plan jest zapisany tylko w twojej przeglądarce. Po wyczyszczeniu jej danych przepadnie, więc wyeksportuj kopię, jeśli jest dla ciebie ważny.'],
        ['Wsparcie i inne strony', 'Wsparcie przez Buy Me a Coffee jest dobrowolne i nie daje produktu ani dodatkowych funkcji. Płatności podlegają warunkom tej usługi. Nie odpowiadamy za treść innych stron, do których linkujemy.'],
        ['Odpowiedzialność', 'Strona jest darmowa i udostępniana „tak jak jest”. Nie gwarantujemy, że jest wolna od błędów ani zawsze dostępna. W zakresie dozwolonym przez prawo nie odpowiadamy za straty lub szkody wynikające z jej używania. Nic tutaj nie ogranicza praw ani odpowiedzialności, których prawo nie pozwala ograniczyć.'],
        ['Zmiany i kontakt', 'Możemy zmienić lub zamknąć stronę i zaktualizować te warunki. Data powyżej wskazuje aktualną wersję. Jeśli tłumaczenie się różni, obowiązuje wersja angielska, chyba że prawo stanowi inaczej. W razie pytań napisz na {mail} lub skontaktuj się z nami na {discord}.']
      ]
    }
  }
};

module.exports = { DATE, TEXT };
