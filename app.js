'use strict';

/* ============================================================
   বিজ্ঞাপনের সেটিং — নতুন কোড পেলে শুধু এখানে বদলাতে হবে
   ============================================================ */
const ADS = {
  // ৭২৮×৯০ ব্যানার: শুধু বড় স্ক্রিনে (কম্পিউটার/ট্যাবলেট) দেখাবে
  wide: { key: '128d2735609e6f64caaab5e680a7ad41', src: 'https://brijmohan.org/22/128d2735609e6f64caaab5e680a7ad41', width: 728, height: 90 },
  // ৩২০×৫০ ব্যানার: ফোনে দেখাবে
  mobile: { key: 'e8a650d936146010664de2a7da693306', src: 'https://brijmohan.org/22/e8a650d936146010664de2a7da693306', width: 320, height: 50 },
};

/* ============================================================
   হিসাবের অংশ (এখানে কোনো স্ক্রিন বা বাটনের কাজ নেই)
   ============================================================ */
const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
const bn = (s) => String(s).replace(/\d/g, (d) => BN_DIGITS[d]);
const bnNum = (n) => bn(Math.round(n).toLocaleString('en-IN'));

const WEEKDAYS = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
const EN_MONTHS = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
const BN_MONTHS = ['বৈশাখ', 'জ্যৈষ্ঠ', 'আষাঢ়', 'শ্রাবণ', 'ভাদ্র', 'আশ্বিন', 'কার্তিক', 'অগ্রহায়ণ', 'পৌষ', 'মাঘ', 'ফাল্গুন', 'চৈত্র'];
const HIJRI_MONTHS = ['মুহাররম', 'সফর', 'রবিউল আউয়াল', 'রবিউস সানি', 'জমাদিউল আউয়াল', 'জমাদিউস সানি', 'রজব', 'শাবান', 'রমজান', 'শাওয়াল', 'জিলকদ', 'জিলহজ'];

const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const dim = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate(); // m: ১-১২
const toUTC = (a) => Date.UTC(a.y, a.m - 1, a.d);
const cmp = (a, b) => toUTC(a) - toUTC(b);
const daysBetween = (a, b) => Math.round((toUTC(b) - toUTC(a)) / 86400000);

function parseISO(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  if (!m) return null;
  const d = { y: +m[1], m: +m[2], d: +m[3] };
  if (d.m < 1 || d.m > 12 || d.d < 1 || d.d > dim(d.y, d.m)) return null;
  return d;
}

function todayLocal(now = new Date()) {
  return { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
}

// জন্মতারিখ থেকে নির্দিষ্ট মাস পরের তারিখ; মাসে দিন কম হলে শেষ দিন ধরা হয় (যেমন ২৯ ফেব্রুয়ারি → ২৮ ফেব্রুয়ারি)
function addMonthsClamped(b, months) {
  const total = b.y * 12 + (b.m - 1) + months;
  const y = Math.floor(total / 12);
  const m = (total % 12) + 1;
  return { y, m, d: Math.min(b.d, dim(y, m)) };
}

function ageYMD(birth, today) {
  let months = (today.y - birth.y) * 12 + (today.m - birth.m);
  let anchor = addMonthsClamped(birth, months);
  if (cmp(anchor, today) > 0) {
    months -= 1;
    anchor = addMonthsClamped(birth, months);
  }
  return { years: Math.floor(months / 12), months: months % 12, days: daysBetween(anchor, today) };
}

function nextBirthday(birth, today) {
  let next = { y: today.y, m: birth.m, d: Math.min(birth.d, dim(today.y, birth.m)) };
  if (cmp(next, today) < 0) {
    const y = today.y + 1;
    next = { y, m: birth.m, d: Math.min(birth.d, dim(y, birth.m)) };
  }
  return { date: next, daysLeft: daysBetween(today, next), turning: next.y - birth.y };
}

// বাংলাদেশের সংশোধিত বঙ্গাব্দ (২০১৯ থেকে): ১৪ এপ্রিল = ১ বৈশাখ
function toBangla(date) {
  let gy = date.y;
  if (cmp(date, { y: gy, m: 4, d: 14 }) < 0) gy -= 1;
  const start = { y: gy, m: 4, d: 14 };
  const lens = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, isLeap(gy + 1) ? 30 : 29, 30];
  let n = daysBetween(start, date);
  let i = 0;
  while (n >= lens[i]) { n -= lens[i]; i += 1; }
  return { y: gy - 593, m: i, d: n + 1 };
}

let hijriFmt = null;
function toHijri(date) {
  if (hijriFmt === null) {
    hijriFmt = false;
    for (const cal of ['islamic-umalqura', 'islamic-civil', 'islamic']) {
      try {
        const f = new Intl.DateTimeFormat('en-US-u-ca-' + cal, { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' });
        if (f.resolvedOptions().calendar.startsWith('islamic')) { hijriFmt = f; break; }
      } catch (e) { /* পরেরটা চেষ্টা */ }
    }
  }
  if (!hijriFmt) return null;
  const parts = {};
  for (const p of hijriFmt.formatToParts(new Date(toUTC(date)))) parts[p.type] = p.value;
  const y = parseInt(parts.year, 10), m = parseInt(parts.month, 10), d = parseInt(parts.day, 10);
  if (!y || !m || !d) return null;
  return { y, m, d };
}

function hijriAge(hb, ht) {
  let y = ht.y - hb.y, m = ht.m - hb.m, d = ht.d - hb.d;
  if (d < 0) { m -= 1; d += 30; }
  if (m < 0) { y -= 1; m += 12; }
  return { years: y, months: m, days: d };
}

function calculate(birth, today) {
  if (cmp(birth, today) > 0) return { error: 'জন্মতারিখ ভবিষ্যতের হতে পারে না।' };
  if (birth.y < 1900) return { error: '১৯০০ সালের পরের তারিখ দিন।' };
  const totalDays = daysBetween(birth, today);
  const minutes = totalDays * 24 * 60;
  const hb = toHijri(birth), ht = toHijri(today);
  const age = ageYMD(birth, today);
  return {
    age,
    totalDays,
    weeks: Math.floor(totalDays / 7),
    months: age.years * 12 + age.months,
    hours: totalDays * 24,
    minutes,
    heartbeats: minutes * 72,
    breaths: minutes * 16,
    weekday: WEEKDAYS[new Date(toUTC(birth)).getUTCDay()],
    next: nextBirthday(birth, today),
    bangla: toBangla(birth),
    hijri: hb,
    hijriAge: hb && ht ? hijriAge(hb, ht) : null,
  };
}

const ageText = (a) => {
  const parts = [`${bn(a.years)} বছর`];
  if (a.months) parts.push(`${bn(a.months)} মাস`);
  if (a.days || (!a.months && !a.years)) parts.push(`${bn(a.days)} দিন`);
  return parts.join(' ');
};

if (typeof module !== 'undefined') {
  module.exports = { calculate, ageYMD, nextBirthday, toBangla, toHijri, parseISO, bn, bnNum, ageText };
}

/* ============================================================
   স্ক্রিন আর বাটনের কাজ
   ============================================================ */
if (typeof document !== 'undefined') {
  const $ = (id) => document.getElementById(id);
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* না হলেও চলবে */ } },
  };
  let last = null;

  const dateInput = $('birth');
  const t = todayLocal();
  dateInput.max = `${t.y}-${String(t.m).padStart(2, '0')}-${String(t.d).padStart(2, '0')}`;
  dateInput.value = store.get('birth') || '';
  $('name').value = store.get('name') || '';

  function stat(label, value) {
    return `<div class="stat"><div class="v">${value}</div><div class="l">${label}</div></div>`;
  }

  function render(scroll = true) {
    const birth = parseISO(dateInput.value);
    const err = $('error');
    if (!birth) { err.textContent = 'জন্মতারিখ বেছে নিন।'; $('result').hidden = true; return; }
    const r = calculate(birth, todayLocal());
    if (r.error) { err.textContent = r.error; $('result').hidden = true; return; }
    err.textContent = '';
    store.set('birth', dateInput.value);
    store.set('name', $('name').value.trim());
    last = { birth, r, name: $('name').value.trim() };

    $('ageMain').textContent = ageText(r.age);
    $('bornOn').textContent = `জন্ম: ${bn(birth.d)} ${EN_MONTHS[birth.m - 1]} ${bn(birth.y)}, ${r.weekday}`;

    const nb = r.next;
    $('nextBday').innerHTML = nb.daysLeft === 0
      ? `🎉 <b>আজ আপনার জন্মদিন!</b> শুভ ${bn(nb.turning)}তম জন্মদিন।`
      : `🎂 পরের জন্মদিন আর <b>${bnNum(nb.daysLeft)} দিন</b> পর (${bn(nb.date.d)} ${EN_MONTHS[nb.date.m - 1]})। তখন বয়স হবে ${bn(nb.turning)} বছর।`;

    $('stats').innerHTML = [
      stat('মোট মাস', bnNum(r.months)),
      stat('মোট সপ্তাহ', bnNum(r.weeks)),
      stat('মোট দিন', bnNum(r.totalDays)),
      stat('মোট ঘণ্টা', bnNum(r.hours)),
      stat('মোট মিনিট', bnNum(r.minutes)),
      stat('হৃৎস্পন্দন (প্রায়)', bnNum(r.heartbeats)),
      stat('নিঃশ্বাস (প্রায়)', bnNum(r.breaths)),
      stat('জন্মবার', r.weekday),
    ].join('');

    const b = r.bangla;
    $('bangla').textContent = `${bn(b.d)} ${BN_MONTHS[b.m]} ${bn(b.y)} বঙ্গাব্দ`;
    if (r.hijri) {
      const h = r.hijri, ha = r.hijriAge;
      $('hijri').textContent = `${bn(h.d)} ${HIJRI_MONTHS[h.m - 1]} ${bn(h.y)} হিজরি`;
      $('hijriAge').textContent = `হিজরি হিসাবে বয়স প্রায় ${ageText(ha)}`;
      $('hijriRow').hidden = false;
    } else {
      $('hijriRow').hidden = true;
    }

    $('result').hidden = false;
    if (scroll) $('result').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  $('form').addEventListener('submit', (e) => { e.preventDefault(); render(); });

  /* ---------- শেয়ার কার্ড ---------- */
  const FONT = '"Hind Siliguri", "Noto Sans Bengali", "Nirmala UI", sans-serif';
  const siteUrl = () => 'alphaman365.github.io/age-calculator';

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  async function newCanvas() {
    try { await Promise.all([document.fonts.load(`700 80px ${FONT}`), document.fonts.load(`400 40px ${FONT}`)]); } catch (e) { /* নিজের ফন্টেই চলবে */ }
    const W = 1080, H = 1350;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#4338ca'); g.addColorStop(0.55, '#7c3aed'); g.addColorStop(1, '#db2777');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 0.12; ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(960, 120, 260, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(80, 1240, 220, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
    return { c, ctx, W, H };
  }

  function footer(ctx, W, line) {
    ctx.fillStyle = '#fff';
    ctx.font = `500 46px ${FONT}`;
    ctx.fillText(line, W / 2, 1180);
    ctx.font = `700 44px ${FONT}`;
    ctx.fillText(siteUrl(), W / 2, 1250);
  }

  // কার্ড ১: বয়স
  async function drawAgeCard() {
    const { r, name } = last;
    const { c, ctx, W } = await newCanvas();
    ctx.font = `120px ${FONT}`; ctx.fillText('🎂', W / 2, 220);
    ctx.font = `600 58px ${FONT}`;
    ctx.fillText(name ? `${name}-এর বয়স` : 'আমার বয়স', W / 2, 330);
    ctx.font = `700 200px ${FONT}`;
    ctx.fillText(`${bn(r.age.years)} বছর`, W / 2, 560);
    ctx.font = `600 72px ${FONT}`;
    const rest = [r.age.months ? `${bn(r.age.months)} মাস` : '', r.age.days ? `${bn(r.age.days)} দিন` : ''].filter(Boolean).join(' ');
    ctx.fillText(rest || 'আজ জন্মদিন 🎉', W / 2, 670);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    roundRect(ctx, 90, 740, W - 180, 330, 36); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = `400 44px ${FONT}`;
    ctx.fillText('পৃথিবীতে কাটিয়েছি', W / 2, 820);
    ctx.font = `700 96px ${FONT}`;
    ctx.fillText(`${bnNum(r.totalDays)} দিন`, W / 2, 925);
    ctx.font = `400 42px ${FONT}`;
    ctx.fillText(r.next.daysLeft === 0 ? 'আজ আমার জন্মদিন! 🎉' : `পরের জন্মদিন আর ${bnNum(r.next.daysLeft)} দিন পর`, W / 2, 1020);
    footer(ctx, W, 'আপনার বয়স কত? জেনে নিন 👇');
    return c;
  }

  // কার্ড ২: মজার হিসাব
  async function drawFunCard() {
    const { r, name } = last;
    const { c, ctx, W } = await newCanvas();
    ctx.font = `100px ${FONT}`; ctx.fillText('🤯', W / 2, 190);
    ctx.font = `700 60px ${FONT}`;
    ctx.fillText(name ? `${name}-এর জীবনের মজার হিসাব` : 'আমার জীবনের মজার হিসাব', W / 2, 300, W - 120);
    ctx.font = `400 40px ${FONT}`;
    ctx.fillText(`বয়স ${ageText(r.age)}`, W / 2, 365);

    const items = [
      ['❤️', 'হৃৎস্পন্দন', bnNum(r.heartbeats) + ' বার'],
      ['🌬️', 'নিঃশ্বাস', bnNum(r.breaths) + ' বার'],
      ['⏱️', 'মিনিট', bnNum(r.minutes)],
      ['⏰', 'ঘণ্টা', bnNum(r.hours)],
      ['🌍', 'দিন', bnNum(r.totalDays)],
      ['🎂', 'জন্মবার', r.weekday],
    ];
    const bw = 430, bh = 210, gap = 40, x0 = (W - bw * 2 - gap) / 2, y0 = 405;
    items.forEach(([icon, label, value], i) => {
      const x = x0 + (i % 2) * (bw + gap), y = y0 + Math.floor(i / 2) * (bh + 22);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      roundRect(ctx, x, y, bw, bh, 30); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = `52px ${FONT}`; ctx.fillText(icon, x + bw / 2, y + 64);
      let size = 60;
      ctx.font = `700 ${size}px ${FONT}`;
      while (ctx.measureText(value).width > bw - 40 && size > 30) { size -= 4; ctx.font = `700 ${size}px ${FONT}`; }
      ctx.fillText(value, x + bw / 2, y + 138);
      ctx.font = `400 36px ${FONT}`; ctx.fillText(label, x + bw / 2, y + 186);
    });
    footer(ctx, W, 'আপনার হিসাব কত? দেখে নিন 👇');
    return c;
  }

  // প্রিভিউ ছবি বদলালে ?v= নম্বর বাড়াবেন (index.html-এর og:url-এও), তাহলে ফেসবুক নতুন ছবি নেবে
  const SITE = 'https://alphaman365.github.io/age-calculator/?v=3';
  const CARDS = {
    age: {
      draw: drawAgeCard, file: 'amar-boyos.png',
      text: () => `আমার বয়স ${ageText(last.r.age)}! পৃথিবীতে কাটিয়েছি ${bnNum(last.r.totalDays)} দিন 🎂 আপনার বয়স কত? এক চাপে জেনে নিন 👇`,
    },
    fun: {
      draw: drawFunCard, file: 'amar-mojar-hisab.png',
      text: () => `জন্মের পর থেকে আমার হৃদয় স্পন্দিত হয়েছে প্রায় ${bnNum(last.r.heartbeats)} বার, নিঃশ্বাস নিয়েছি প্রায় ${bnNum(last.r.breaths)} বার! 🤯 আপনার হিসাব দেখুন 👇`,
    },
  };

  async function openCard(kind, btn) {
    if (!last) return;
    const card = CARDS[kind];
    const label = btn.textContent;
    btn.disabled = true; btn.textContent = 'কার্ড তৈরি হচ্ছে…';
    try {
      const canvas = await card.draw();
      const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
      const text = card.text();
      const imgUrl = URL.createObjectURL(blob);
      $('cardImg').src = imgUrl;
      $('downloadBtn').href = imgUrl;
      $('downloadBtn').setAttribute('download', card.file);

      // ফেসবুক: লিংক শেয়ার — পোস্টে চাপ দিলে সরাসরি অ্যাপে আসবে
      $('fbShare').href = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(SITE);
      // WhatsApp: লেখা + লিংক
      $('waShare').href = 'https://wa.me/?text=' + encodeURIComponent(`${text}\n${SITE}`);

      // ফোনের নিজের শেয়ার তালিকা: সম্ভব হলে ছবি + লেখা + লিংক, না হলে লেখা + লিংক
      const file = new File([blob], card.file, { type: 'image/png' });
      const withImage = !!(navigator.canShare && navigator.canShare({ files: [file] }));
      $('nativeShare').hidden = !navigator.share;
      $('nativeShare').textContent = withImage ? '📤 অন্য অ্যাপে শেয়ার (ছবিসহ)' : '📤 অন্য অ্যাপে শেয়ার';
      $('nativeShare').onclick = () => {
        const data = withImage ? { files: [file], text: `${text}\n${SITE}` } : { text, url: SITE };
        navigator.share(data).catch(() => {});
      };

      $('modal').hidden = false;
    } finally {
      btn.disabled = false; btn.textContent = label;
    }
  }

  $('shareBtn').addEventListener('click', (e) => openCard('age', e.currentTarget));
  $('shareFunBtn').addEventListener('click', (e) => openCard('fun', e.currentTarget));
  $('closeModal').addEventListener('click', () => { $('modal').hidden = true; });
  $('modal').addEventListener('click', (e) => { if (e.target.id === 'modal') $('modal').hidden = true; });

  /* ---------- ইনস্টল বাটন ---------- */
  let installEvt = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; $('installBtn').hidden = false; });
  $('installBtn').addEventListener('click', async () => {
    if (!installEvt) return;
    installEvt.prompt();
    await installEvt.userChoice.catch(() => {});
    installEvt = null; $('installBtn').hidden = true;
  });
  window.addEventListener('appinstalled', () => { $('installBtn').hidden = true; });

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  /* ---------- বিজ্ঞাপন ---------- */
  function placeBanner(slot, ad) {
    if (!slot || !ad || slot.dataset.filled) return;
    if (slot.clientWidth < ad.width) return; // জায়গা না থাকলে বসাবে না, যাতে স্ক্রিন ভেঙে না যায়
    const f = document.createElement('iframe');
    f.width = ad.width; f.height = ad.height;
    f.setAttribute('scrolling', 'no');
    f.setAttribute('title', 'বিজ্ঞাপন');
    f.style.border = '0';
    f.srcdoc = `<!DOCTYPE html><html><body style="margin:0"><script>atOptions={'key':'${ad.key}','format':'iframe','height':${ad.height},'width':${ad.width},'params':{}};<\/script><script data-cfasync="false" src="${ad.src}"><\/script></body></html>`;
    slot.appendChild(f);
    slot.dataset.filled = '1';
    slot.classList.add('filled');
  }
  function loadAds() {
    // একই বিজ্ঞাপন কোড এক পাতায় একবারই বসানো হয়
    const wide = window.innerWidth >= 760;
    placeBanner($('ad-top'), wide ? ADS.wide : ADS.mobile);
  }
  if (document.readyState === 'complete') loadAds(); else window.addEventListener('load', loadAds);

  if (dateInput.value) render(false);
}
