// A self-contained card. Only the displayed plan and its public artwork are used.
globalThis.PanoramaShare = (() => {
  'use strict';

  const gold = '#E4AE39', white = '#F3F5F7', muted = '#AAB4C1';
  const bodyFont = 'LVLCalibri, "Noto Sans Arabic", Plex, sans-serif';
  const displayFont = 'Barlow, ' + bodyFont;

  async function image(src) {
    if (!src) return null;
    const img = new Image();
    img.src = src;
    try { await img.decode(); return img; }
    catch { return null; }
  }

  function logo() {
    const svg = document.querySelector('.brand svg')?.cloneNode(true);
    if (!svg) return null;
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    svg.setAttribute('width', '402');
    svg.setAttribute('height', '76');
    svg.setAttribute('fill', white);
    svg.querySelectorAll('path[fill]').forEach(path => path.setAttribute('fill', gold));
    return image('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.outerHTML));
  }

  function drawMedal(ctx, medal, x) {
    ctx.save();
    ctx.translate(x, 314);
    ctx.fillStyle = '#202730';
    for (let p = -136; p <= 136; p += 34) {
      ctx.fillRect(p, -170, 1, 340);
      ctx.fillRect(-170, p, 340, 1);
    }
    ctx.strokeStyle = '#303946';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 160, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.fillStyle = '#616B77';
    for (const i of [-1, 1]) {
      for (const j of [-1, 1]) {
        ctx.fillRect(i * 170, j * 170, -i * 23, -j * 2);
        ctx.fillRect(i * 170, j * 170, -i * 2, -j * 23);
      }
    }
    if (medal) {
      // Both seasons' 512 × 384 textures include horizontal transparent padding.
      const w = 300 * medal.naturalWidth / medal.naturalHeight;
      ctx.drawImage(medal, -w / 2, -150, w, 300);
    }
    ctx.restore();
  }

  async function paint(canvas, {lang, year, tier, medalSrc, medalName, mode, headline, label, metrics}) {
    const rtl = lang === 'ar';
    const [mark, medal] = await Promise.all([
      logo(), image(medalSrc),
      document.fonts?.load('700 100px ' + displayFont, '2027').catch(() => {}),
      document.fonts?.load('700 24px ' + bodyFont, label + mode).catch(() => {})
    ]);
    const ctx = canvas.getContext('2d');
    const start = x => rtl ? canvas.width - x : x;
    const upper = text => String(text).toLocaleUpperCase(lang);
    function block(x, y, width, height, color) {
      ctx.fillStyle = color;
      ctx.fillRect(start(x), y, rtl ? -width : width, height);
    }
    // Fit the actual shaped glyphs without horizontally squeezing Arabic or long translations.
    function line(text, x, y, max, size, color, family = bodyFont, alignEnd = false) {
      ctx.fillStyle = color;
      // Mirror the layout without reversing number + XP values in Arabic cards.
      ctx.direction = rtl && /[\u0600-\u06ff]/u.test(text) ? 'rtl' : 'ltr';
      ctx.textAlign = rtl !== alignEnd ? 'right' : 'left';
      ctx.font = '700 ' + size + 'px ' + family;
      const width = ctx.measureText(text).width;
      if (width > max) ctx.font = '700 ' + Math.floor(size * max / width) + 'px ' + family;
      const {actualBoundingBoxAscent, actualBoundingBoxDescent} = ctx.measureText(text);
      ctx.fillText(text, start(x), y + (actualBoundingBoxAscent - actualBoundingBoxDescent) / 2);
    }

    block(0, 0, 1200, 675, '#0D1117');
    if (mark) ctx.drawImage(mark, start(56) - (rtl ? 201 : 0), 41, 201, 38);
    else line('LVL CS2', 56, 60, 220, 48, gold, displayFont);
    line('LVLCS2.COM', 1144, 60, 220, 28, muted, displayFont, true);
    block(56, 116, 1088, 2, '#262C36');
    block(56, 116, 92, 3, gold);

    drawMedal(ctx, medal, start(974));
    line(upper(mode), 56, 186, 702, 32, gold);
    line(upper(label), 56, 242, 702, 25, muted);
    line(upper(headline), 56, 332, 702, rtl ? 88 : 130, white, displayFont);
    line('\u2066' + year + '  /  T' + tier + '\u2069   ·   ' + upper(medalName), 56, 444, 702, 29, white);

    block(0, 512, 1200, 163, '#161B22');
    block(0, 512, 1200, 2, '#262C36');
    metrics.forEach(({label, value}, i) => {
      const x = 56 + i * 376;
      if (i) block(x - 40, 550, 2, 88, '#303946');
      line(upper(label), x, 563, 334, 23, muted);
      line(value, x, 619, 334, rtl ? 44 : 52, white, displayFont);
    });
  }

  function render(plan) {
    const {copy, summary, year, lang} = plan;
    const card = document.createElement('div');
    card.className = 'share-card';
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 675;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', summary);
    const actions = document.createElement('div');
    actions.className = 'dialog-actions';
    card.append(canvas, actions);

    function button(text, action) {
      const control = document.createElement('button');
      control.type = 'button';
      control.className = 'secondary';
      control.textContent = text;
      control.onclick = action;
      return control;
    }
    function selectText() {
      let field = card.querySelector('textarea');
      if (!field) {
        field = document.createElement('textarea');
        field.readOnly = true;
        field.dir = lang === 'ar' ? 'rtl' : 'ltr';
        field.setAttribute('aria-label', copy.copy);
        field.value = summary;
        card.insertBefore(field, actions);
      }
      field.focus();
      field.select();
    }
    const copyText = button(copy.copy, async () => {
      try {
        await navigator.clipboard.writeText(summary);
        copyText.textContent = copy.copied;
      } catch { selectText(); }
    });
    actions.append(copyText);

    paint(canvas, plan).then(() => {
      const save = document.createElement('a');
      save.className = 'primary';
      save.textContent = copy.download;
      save.download = 'LVL-CS2-' + year + '-plan.png';
      save.href = canvas.toDataURL('image/png');
      actions.prepend(save);
      if (!navigator.share || !navigator.canShare) return;
      canvas.toBlob(blob => {
        if (!blob) return;
        const files = [new File([blob], save.download, {type: 'image/png'})];
        if (!navigator.canShare({files})) return;
        actions.append(button(copy.share, async () => {
          try { await navigator.share({files}); }
          catch (error) { if (error.name !== 'AbortError') save.focus(); }
        }));
      }, 'image/png');
    }).catch(() => {
      // Some file:// previews restrict canvas export. Keep the text plan available.
      if (card.isConnected) selectText();
    });
    return card;
  }

  return {render};
})();
