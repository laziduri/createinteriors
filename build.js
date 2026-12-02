#!/usr/bin/env node
/* ==========================================================================
   Static site generator for CREATE Interior Design.
   Usage:  node build.js
   Reads data/projects.json and writes every HTML page.
   To add a project: drop its images into assets/img/orig, run
   `node optimize.js`, add an entry to data/projects.json, rebuild.
   ========================================================================== */
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const projects = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/projects.json'), 'utf8'));

const BUILD = Date.now().toString(36);   // cache-buster for css/js
const SITE = {
  name: 'CREATE Interior Architects',
  tagline: "Singapore's award-winning interior design studio",
  email: 'create1sg@gmail.com',
  formTo: 'create1sg@gmail.com',    // contact form enquiries are delivered here (via FormSubmit)
  phone: '+65 9105 6001',
  phoneHref: '+6591056001',
  instagram: 'https://www.instagram.com/create.interiors',
  facebook: 'https://www.facebook.com/createinteriors',
  year: new Date().getFullYear(),
};

const WA_PATH = 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z';   // WhatsApp glyph (Simple Icons, CC0)
const NAV = [
  ['Home', 'index.html'],
  ['About Us', 'about.html'],
  ['Portfolio', 'portfolio.html'],
  ['Contact Us', 'contact.html'],
];

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const web = (r, n) => `${r}assets/img/web/${n}.jpg`;
const thumb = (r, n) => `${r}assets/img/thumb/${n}.jpg`;
const exists = n => fs.existsSync(path.join(ROOT, 'assets/img/web', n + '.jpg'));

/* ---------- shared chrome ---------- */
function head(r, title, desc, extra = '', active = '') {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<link rel="icon" href="${r}assets/img/favicon.svg" type="image/svg+xml">
<link rel="icon" href="${r}assets/img/favicon-32.png" sizes="32x32">
<link rel="icon" href="${r}assets/img/favicon-192.png" sizes="192x192">
<link rel="apple-touch-icon" href="${r}assets/img/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Jost:ital,wght@0,300;0,400;0,500;1,300&family=Poppins:wght@300;400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${r}assets/css/style.css?v=${BUILD}">
<script>try{var c=sessionStorage.getItem('curtain');if(c&&c.indexOf('shutter')===0)document.documentElement.classList.add('is-shutter');}catch(e){}</script>
${extra}
</head>
<body>
<div class="curtain" aria-hidden="true"></div>
<div class="shutter" aria-hidden="true"><i style="--k:0"></i><i style="--k:1"></i><i style="--k:2"></i><i style="--k:3"></i><i style="--k:4"></i><i style="--k:5"></i><div class="shutter__label"></div></div>
<header class="header">
  <a class="header__logo" href="${r}index.html" aria-label="${esc(SITE.name)} — home">
    <img class="logo-dark" src="${r}assets/img/logo.png" alt="CREATE">
    <img class="logo-white" src="${r}assets/img/logo-white.png" alt="CREATE">
  </a>
  <nav class="header__nav" aria-label="Main">
    ${NAV.map(([t, h]) => `<a href="${r}${h}"${h === active ? ' class="is-active"' : ''}>${t}</a>`).join('\n    ')}
  </nav>
  <button class="menu-btn" aria-label="Menu" aria-expanded="false"><span></span></button>
</header>
`;
}

function menu(r, active) {
  const links = NAV.map(([t, h]) => `<a href="${r}${h}"${h === active ? ' class="is-active"' : ''}>${t}</a>`).join('\n      ');
  return `
<nav class="menu" aria-label="Main">
  <div class="menu__inner">
    <div class="menu__nav">
      ${links}
    </div>
    <div class="menu__aside">
      <a href="${SITE.instagram}" target="_blank" rel="noopener" aria-label="Instagram"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="0.8" fill="currentColor"/></svg></a>
      <a href="${SITE.facebook}" target="_blank" rel="noopener" aria-label="Facebook"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M13.5 8.5h1.5V6h-1.5a3 3 0 0 0-3 3v1.5H9v2.5h1.5V21H13v-8h1.8l.4-2.5H13V9a.5.5 0 0 1 .5-.5z"/></svg></a>
      <a href="https://wa.me/${SITE.phoneHref.replace('+', '')}" target="_blank" rel="noopener" aria-label="WhatsApp"><svg class="is-fill" viewBox="0 0 24 24"><path d="${WA_PATH}"/></svg></a>
    </div>
  </div>
  <div class="menu__foot">
    <span>&copy; ${SITE.year} CREATE Interior Design Co. All rights reserved.</span>
    <span>Singapore</span>
  </div>
</nav>`;
}

function footer(r) {
  const projectLinks = projects.slice(0, 6).map(p => `<li><a href="${r}projects/${p.slug}/">${esc(p.title)}</a></li>`).join('\n        ');
  return `
<footer class="footer">
  <div class="wrap footer__top">
    <div class="footer__brand">
      <a href="${r}index.html"><img src="${r}assets/img/logo-white.png" alt="CREATE"></a>
      <p>Singapore's award winning interior design studio. Thoughtful, immersive homes and spaces that blend concept, craft and culture.</p>
    </div>
    <div class="footer__col">
      <div class="h-section">Pages</div>
      <ul class="ul">
        ${NAV.map(([t, h]) => `<li><a href="${r}${h}">${t}</a></li>`).join('\n        ')}
      </ul>
    </div>
    <div class="footer__col">
      <div class="h-section">Projects</div>
      <ul class="ul">
        ${projectLinks}
        <li><a href="${r}portfolio.html">All projects</a></li>
      </ul>
    </div>
    <div class="footer__col">
      <div class="h-section">Contact</div>
      <ul class="ul">
        <li><a href="mailto:${SITE.email}">${SITE.email}</a></li>
        <li><a href="https://wa.me/${SITE.phoneHref.replace('+', '')}" target="_blank" rel="noopener">${SITE.phone} (WhatsApp)</a></li>
        <li>8 Ubi Road 2, #06-10, Zervex<br>Singapore 408538</li>
      </ul>
      <div class="footer__social">
        <a href="${SITE.instagram}" target="_blank" rel="noopener" aria-label="Instagram"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="0.8" fill="currentColor"/></svg></a>
        <a href="${SITE.facebook}" target="_blank" rel="noopener" aria-label="Facebook"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M13.5 8.5h1.5V6h-1.5a3 3 0 0 0-3 3v1.5H9v2.5h1.5V21H13v-8h1.8l.4-2.5H13V9a.5.5 0 0 1 .5-.5z"/></svg></a>
        <a href="https://wa.me/${SITE.phoneHref.replace('+', '')}" target="_blank" rel="noopener" aria-label="WhatsApp"><svg class="is-fill" viewBox="0 0 24 24"><path d="${WA_PATH}"/></svg></a>
      </div>
    </div>
  </div>
  <div class="wrap footer__bottom">
    <span>&copy; ${SITE.year} CREATE Interior Design Co. All rights reserved.</span>
  </div>
</footer>
<a class="wa-float" href="https://wa.me/${SITE.phoneHref.replace('+', '')}?text=${encodeURIComponent('Hi CREATE, I would like to find out more about designing my home.')}" target="_blank" rel="noopener" aria-label="Chat with us on WhatsApp">
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${WA_PATH}"/></svg>
  <span>WhatsApp us</span>
</a>
<script src="${r}assets/js/main.js?v=${BUILD}"></script>
</body>
</html>
`;
}

/* ---------- milestones (home page timeline) ----------
   Years are placeholders: confirm with the client and edit here. The image is a
   project slug + photo index. */
const MILESTONES = [
  { when: '2014', title: 'The beginning', img: ['anchorvale', 0],
    text: 'Rick, a multifaceted designer with a background in product design, founds CREATE in Singapore to craft spaces, forms and experiences that reflect each client’s passions and aspirations.' },
  { when: '2016', title: 'In print', img: ['everitt-road', 1],
    text: 'Early homes catch the eye of Singapore Tatler, The Straits Times, Home & Decor and Home + Living, the first of twelve media features to date.' },
  { when: '2018', title: 'A community of designers', img: ['cassia', 0],
    text: 'The studio grows into a community of passionate designers and planners from Singapore, Malaysia and the Philippines, working as an integrated spatial-design practice.' },
  { when: '2021', title: 'Awards', img: ['mandarin-gallery', 0],
    text: 'Five design awards and recognition from Qanvast and Houzz, with over 150 projects designed and 120 realised across residential and commercial work.' },
  { when: 'Today', title: 'World building', img: ['maplewoods', 2],
    text: 'From HDB flats and condominiums to landed homes and galleries, every project begins upstream with a single idea strong enough to guide the whole world we build around it.' },
];

function milestones(r) {
  const byslug = Object.fromEntries(projects.map(p => [p.slug, p]));
  const items = MILESTONES.map((m, i) => `
      <article class="ms ${i % 2 ? 'ms--right' : 'ms--left'}">
        <div class="ms__media fade"><img src="${web(r, byslug[m.img[0]].images[m.img[1]].name)}" alt="" loading="lazy"></div>
        <div class="ms__text fade">
          <div class="ms__dot"></div>
          <div class="ms__when">${esc(m.when)}</div>
          <h3 class="h-title">${esc(m.title)}</h3>
          <p>${esc(m.text)}</p>
        </div>
      </article>`).join('');
  return `
  <section class="section wrap milestones" id="milestones">
    <div class="intro" style="min-height:0">
      <div class="label words">Our milestones</div>
      <h2 class="h-light h-statement words">A decade of homes, spaces<br>and the people who live in them.</h2>
    </div>
    <div class="ms-list">
      <div class="ms-line"><i class="ms-line__fill"></i></div>${items}
    </div>
  </section>`;
}

/* ---------- our process (home): four steps that stack as you scroll ---------- */
const PROCESS = [
  { n: '01', title: 'Discovery', img: ['cck', 1],
    text: 'We start by listening: how you live, what you love, your budget and your key dates. A site visit and measurements follow, so every decision after this is grounded in the real space.',
    outcome: 'A clear brief and a realistic plan.' },
  { n: '02', title: 'Concept & Atmosphere', img: ['maplewoods', 3],
    text: 'Mood, materials, lighting and layout come together in a concept with a single idea at its centre, strong enough to guide every choice that follows.',
    outcome: 'Concept boards, space plan and a material palette.' },
  { n: '03', title: 'Technical Design', img: ['everitt-road', 4],
    text: 'Detailed drawings for joinery, electrical, lighting and finishes, with specifications ready for costing and approvals. Nothing is left to be guessed on site.',
    outcome: 'A complete design package, priced and approved.' },
  { n: '04', title: 'Execution & Oversight', img: ['grand_duchess', 1],
    text: 'We coordinate the works, manage sourcing and check every detail on site so the finished home matches the drawings, layer by layer.',
    outcome: 'A refined, completed space, handed over ready to live in.' },
];

function process(r) {
  const byslug = Object.fromEntries(projects.map(p => [p.slug, p]));
  const cards = PROCESS.map((s, i) => `
        <article class="pcard" style="--i:${i}">
          <div class="pcard__bar"><span>${s.n}</span><span class="dash"></span><span>${esc(s.title)}</span></div>
          <div class="pcard__photo">
            <img src="${web(r, byslug[s.img[0]].images[s.img[1]].name)}" alt="" loading="lazy">
            <div class="pcard__text">
              <p>${esc(s.text)}</p>
              <div class="pcard__out">Outcome: ${esc(s.outcome)}</div>
            </div>
          </div>
        </article>`).join('');
  return `
  <section class="process" id="process">
    <div class="wrap process__grid">
      <div class="process__head">
        <div class="label">Our process</div>
        <h2 class="process__title">Our<br>Process</h2>
        <p class="process__note">Four steps, one idea carried all the way through.</p>
      </div>
      <div class="pstack">${cards}
      </div>
    </div>
  </section>`;
}

/* ---------- "as featured in" logo slider ----------
   Drop a logo file at assets/img/logos/<file> and set `img`; until then the name is
   shown as a wordmark. */
const LOGOS = [
  { name: 'Hafary', img: 'hafary.png' },
  { name: 'Hansgrohe', img: 'hansgrohe.svg' },
  { name: 'Light Craft', img: 'lightcraft.png' },
  { name: 'SPACE Furniture', img: 'space.svg' },
  { name: 'Floor Xpert', img: 'floorxpert.svg' },
  { name: 'Miele', img: 'miele.svg' },
  { name: 'Goodrich', img: 'goodrich.png' },
];
function logoSlider(r) {
  const item = l => fs.existsSync(path.join(ROOT, 'assets/img/logos', l.img))
    ? `<div class="logos__item"><img src="${r}assets/img/logos/${l.img}" alt="${esc(l.name)}" loading="lazy"></div>`
    : `<div class="logos__item"><span>${esc(l.name)}</span></div>`;
  const reel = (list, cls) => `<div class="logos__reel"><div class="logos__track${cls}">
        ${list.concat(list).map(item).join('\n        ')}
    </div></div>`;
  return `
  <section class="logos" aria-label="Brands we work with">
    <div class="wrap"><div class="label logos__label">Brands we work with</div></div>
    ${reel(LOGOS, '')}
  </section>`;
}

/* ---------- "As featured in": publication logos on the hero ----------
   White, transparent files in assets/img/press/. `h` is each logo's display height in
   px on desktop, tuned so the four marks carry the same visual weight. */
const PRESS = [
  { name: 'Singapore Tatler', img: 'tatler.svg', h: 30 },
  { name: 'The Straits Times', img: 'straits-times.svg', h: 11 },
  { name: 'Home & Decor', img: 'home-and-decor.svg', h: 17 },
  { name: 'Home + Living', img: 'home-plus-living.png', h: 25 },
];
const PRESS_COLOUR = false;
function pressStrip(r) {
  // bottom-left of the hero; the list is written twice so the reel loops without a gap (the copy is hidden from screen readers)
  // PRESS_COLOUR: true = the publications' own colours on a beige band, false = white logos straight on the video
  const dir = PRESS_COLOUR ? 'press/original' : 'press';
  const li = (p, copy) => `<li${copy ? ' aria-hidden="true"' : ''}><img src="${r}assets/img/${dir}/${p.img}" alt="${copy ? '' : esc(p.name)}" style="--h:${p.h}px"></li>`;
  return `<a class="hero__press${PRESS_COLOUR ? ' hero__press--colour' : ''}" href="${r}about.html#featured" aria-label="As featured in: see our press features">
        <div class="hero__press-label">As featured in</div>
        <div class="hero__press-reel">
          <ul class="hero__press-logos">
            ${PRESS.map(p => li(p, false)).join('\n            ')}
            ${PRESS.map(p => li(p, true)).join('\n            ')}
          </ul>
        </div>
      </a>`;
}

/* ---------- Featured (About page, #featured): the press, newest first ----------
   The "As featured in" strip on the home hero links here. Only Tatler has been found
   online so far (Cape Royale, April 2024, where Rick is credited as Ricky Tay of Livspace).
   For the other titles we have the logo and, for Home & Decor, the framed cover in the
   studio; add the article title, date and link when the client sends them. */
const FEATURES = [
  { pub: 'Tatler Homes Singapore', logo: 'tatler.svg', h: 34, when: 'Apr 2024',
    title: 'State of the Art', note: 'Print feature on an art collector’s Cape Royale apartment in Sentosa, 2,500 sq ft with ocean views.' },
  { pub: 'Tatler Asia', logo: 'tatler.svg', h: 34, when: 'Apr 2024',
    title: 'Home tour: An art collector’s elevated Sentosa apartment with enviable ocean views',
    url: 'https://www.tatlerasia.com/homes/home-tours/art-collector-sentosa-apartment-with-ocean-views-livspace' },
  { pub: 'Tatler Asia', logo: 'tatler.svg', h: 34, when: 'Jan 2025',
    title: '7 gorgeous waterfront homes in Singapore’s prestigious Sentosa Cove',
    url: 'https://www.tatlerasia.com/homes/home-tours/most-beautiful-stunning-houses-sentosa-cove-singapore' },
  { pub: 'The Straits Times', logo: 'straits-times.svg', h: 13, title: 'In print' },
  { pub: 'Home + Living', logo: 'home-plus-living.png', h: 30, title: 'In print' },
];
function featured(r) {
  const row = f => `
      <li class="feat__row">
        <div class="feat__when">${esc(f.when || '')}</div>
        <div class="feat__logo"><img src="${r}assets/img/press/original/${f.logo}" alt="${esc(f.pub)}" style="height:${f.h}px"></div>
        <div class="feat__what"><div class="feat__pub">${esc(f.pub)}</div><div class="feat__title">${esc(f.title)}</div>${f.note ? `<p>${esc(f.note)}</p>` : ''}</div>
        <div class="feat__go">${f.url ? `<a href="${f.url}" target="_blank" rel="noopener">Read article</a>` : (f.img ? `<img class="feat__cover" src="${r}assets/img/press/${f.img}" alt="${esc(f.pub)} cover" loading="lazy">` : '')}</div>
      </li>`;
  return `
  <section class="section--tight feat" id="featured">
    <div class="row-2">
      <h2 class="svc__title feat__title-big">Featured</h2>
      <div class="feat__intro"><p>Rick’s homes have been published in Singapore’s leading titles, from Tatler to The Straits Times, Home &amp; Decor and Home + Living.</p></div>
    </div>
    <ol class="feat__list">${FEATURES.map(row).join('')}
    </ol>
  </section>`;
}

/* ---------- Featured (home): a scroll scene ----------
   The photo starts small in the middle under "As featured in", zooms open to fill the
   screen, then slides over to the left while the words come in on the right. The section
   is tall and the scene is sticky, so the scroll drives it (main.js, "featured zoom"). */
function featuredHome(r) {
  return `
  <section class="fz" id="featured">
    <div class="fz__stage">
      <div class="fz__label">As featured in</div>
      <a class="fz__ph" href="${r}about.html#featured" aria-label="See our press features"><img src="${r}assets/img/press/cape-royale-living.jpg" alt="Cape Royale apartment, featured in Tatler Homes Singapore, April 2024" loading="lazy"></a>
      <div class="fz__text">
        <h2 class="svc__title fz__in">Featured</h2>
        <p class="fz__in">Rick’s homes have been published in Singapore’s leading titles. Most recently, an art collector’s Cape Royale apartment in Tatler Homes Singapore, April 2024.</p>
        <div class="fh__reel fz__in"><ul class="fh__logos">
        ${PRESS.concat(PRESS).map((p, i) => `<li${i >= PRESS.length ? ' aria-hidden="true"' : ''}><img src="${r}assets/img/press/original/${p.img}" alt="${i >= PRESS.length ? '' : esc(p.name)}" style="height:${Math.round(p.h * 1.2)}px"></li>`).join('\n        ')}
        </ul></div>
        <a class="svc__link fz__in" href="${r}about.html#featured">See all features</a>
      </div>
    </div>
  </section>`;
}

/* ---------- FAQ (home): questions homeowners ask first. DRAFT answers, for Rick to check. ---------- */
const FAQS = [
  { q: 'What kinds of projects do you take on?',
    a: 'HDB flats, condominiums, landed homes and Good Class Bungalows, shophouses and conservation houses, and commercial spaces such as galleries. We also design facades and architecture for landed homes.' },
  { q: 'Do you only design, or do you build it too?',
    a: 'Both. The same team takes your home from the first sketch through detailed drawings, sourcing and the works on site, to handover. You have one point of contact the whole way.' },
  { q: 'What happens at the first meeting?',
    a: 'We listen. We ask how you live, what you love, your budget and your key dates. A site visit and measurements follow, so the design starts from the real space.' },
  { q: 'How much will my renovation cost?',
    a: 'It depends on the size of the space and how much is built in. Every item is drawn and priced before work starts, so you see the full quotation up front, with no surprises on site.' },
  { q: 'How long does it take?',
    a: 'It depends on the scope. At the start we agree a schedule with your key dates, including when to choose appliances and furniture, so the works stay on track. Our clients’ reviews mention homes handed over on time.' },
  { q: 'How do we get started?',
    a: 'Send us a message on WhatsApp or through the contact page with your property type, size and a rough budget. A floor plan helps if you have one.' },
];
function faq(r) {
  return `
  <section class="section wrap faq" id="faq">
    <div class="faq__head">
      <h2 class="svc__title">FAQ</h2>
      <p>Still deciding? These are the questions homeowners ask us first.</p>
      <a class="svc__link" href="${r}contact.html">Ask us something else</a>
    </div>
    <div class="faq__list">
      ${FAQS.map((f, i) => `<details class="faq__item"${i === 0 ? ' open' : ''}>
        <summary><span>${esc(f.q)}</span><i aria-hidden="true"></i></summary>
        <div class="faq__a"><p>${esc(f.a)}</p></div>
      </details>`).join('\n      ')}
    </div>
  </section>`;
}

/* ---------- testimonials: one quote at a time, fading in ----------
   All seven verified homeowner reviews of CREATE on Qanvast
   (qanvast.com/sg/reviews/company/1154), quoted in the reviewers' own words, shortened to
   the key sentences. Each shows the Qanvast logo as its source. */
const REVIEWS_URL = 'https://qanvast.com/sg/reviews/company/1154';
const TESTIMONIALS = [
  { quote: 'What Rick comes across to my wife and I is that he is a responsible ID who takes care of and thinks about the needs of homeowners. His keen eye in details is second to none.', who: 'Charles', where: 'Anchorvale Crescent', year: '2017' },
  { quote: 'Our ID, Ricky really cares about his design & work. He is a very passionate & artistic ID. Overall, I am very happy the outcome of my house.', who: 'Tristan', where: 'Whampoa Dew', year: '2017' },
  { quote: 'Andrew was clear and detailed in his planning and worked closely with us to meet the different deadlines. He provided prompt updates and pics of the reno work and this really gave us assurance on the quality of the work.', who: 'Raymond Teng', where: 'BTO', year: '2022' },
  { quote: 'Rick’s designs were impressive and I really like his bold choices in materials and colours. Rick was very prompt in his replies and delivered the house on time.', who: 'Noor Ashah', where: 'Geylang Bahru', year: '2017' },
  { quote: 'The overall experience working with them was fantastic. We really love how the kitchen came up to be, was beyond my expectations.', who: 'Nur Shazlina', where: 'Yishun', year: '2017' },
  { quote: 'They have forward thinking designs which are unique and they are able to meet my needs. The whole renovation went on very smoothly and was completed on time.', who: 'Wee Ng', where: 'Fort Canning', year: '2017' },
  { quote: 'We really like the service and workmanship done by this firm. Overall, the id is good and managed the whole project very well. We are very happy with how our house turned out to be.', who: 'Mdm Sujirah', where: 'Woodlands Avenue 5', year: '2017' },
];
function testimonials(r) {
  const items = TESTIMONIALS.map((t, i) => `
      <figure class="quote${i === 0 ? ' is-on' : ''}">
        <blockquote>${esc(t.quote)}</blockquote>
        <figcaption>
          <span class="quote__by"><span class="who">${esc(t.who)}</span><span class="where">${esc(t.where)}</span></span>
          <a class="quote__src" href="${REVIEWS_URL}" target="_blank" rel="noopener" aria-label="Verified review on Qanvast"><span>Verified review on</span><img src="${r}assets/img/press/qanvast.svg" alt="Qanvast"></a>
        </figcaption>
      </figure>`).join('');
  return `
  <section class="section wrap testimonials" id="testimonials">
    <div class="label words" style="text-align:center">What clients say</div>
    <div class="quotes">${items}
    </div>
    <div class="quotes__dots">${TESTIMONIALS.map((_, i) => `<button${i === 0 ? ' class="is-on"' : ''} aria-label="Review ${i + 1}"></button>`).join('')}</div>
  </section>`;
}

/* ---------- home ---------- */
function home() {
  const r = '';
  // hero: the centre photo (index 0, the bed) flashes through `flash` during the
  // preloader, then settles into a collage with the 7 photos around it.
  const byslug = Object.fromEntries(projects.map(p => [p.slug, p]));
  const pick = (slug, i) => byslug[slug].images[i].name;
  const centre = pick('maplewoods', 0);
  const collage = [
    pick('cassia', 0),          // top centre (landscape)
    pick('bedok-south', 0),     // bottom centre (landscape)
    pick('cck', 0),             // left top
    pick('everitt-road', 0),    // left bottom (portrait)
    pick('mandarin-gallery', 0),// right top
    pick('grand_duchess', 0),   // right middle
    pick('cck', 2),             // right bottom (portrait)
  ];
  // HERO_VIDEO: the two-part house video (front, then zoom inside on first scroll). Set to null for the photo collage hero.
  const HERO_VIDEO = { startOnScroll: true, rate: 1.0, words: ['Imagine', 'Design', 'Create'] };   // the clip file is already sped up 2.4x (about 5 s)   // starts still on the front with the logo; first scroll plays it all the way at `rate`, the words run till the end, then the header
  // preloader (photos zooming from tiny to full screen). Switched OFF: set HERO_FLASH to true to bring it back.
  const HERO_FLASH = false;
  const flash = !HERO_FLASH ? '' : [pick('mandarin-gallery', 3), pick('cassia', 0), pick('grand_duchess', 9), centre]
    .map(n => web(r, n)).join('|');
  const tiles = [`<div class="hero__tile is-hero" data-full="${web(r, centre)}"><img src="${thumb(r, centre)}" alt="" fetchpriority="high"></div>`]
    .concat(collage.map(n => `<div class="hero__tile"><img src="${thumb(r, n)}" alt="" loading="eager"></div>`)).join('\n      ');

  const reel = projects.concat(projects).map(p => `<a class="reel__item" href="${r}projects/${p.slug}/" tabindex="-1">
          <img src="${thumb(r, p.images[0].name)}" alt="${esc(p.title)}" loading="lazy">
          <div class="reel__cap"><span class="t">${esc(p.title)}</span><span class="s">${esc(p.location)}</span></div>
        </a>`).join('\n        ');

  return head(r, 'CREATE Interior Architects — Singapore', SITE.tagline + '. Residential and commercial interiors crafted with concept, craft and culture.', '', 'index.html') + `
<main>
${HERO_VIDEO ? `
  <section class="hero hero--video" aria-label="Introduction" data-cut="${HERO_VIDEO.cut || 0}" data-rate="${HERO_VIDEO.rate || 1}" data-start="${HERO_VIDEO.startOnScroll ? 'scroll' : 'auto'}">
    <div class="hero__stage">
      <video muted playsinline ${HERO_VIDEO.startOnScroll ? '' : 'autoplay'} preload="auto" poster="${r}assets/video/hero-poster.jpg">
        <source src="${r}assets/video/hero-1080.mp4" type="video/mp4" media="(min-width: 800px)">
        <source src="${r}assets/video/hero-720.mp4" type="video/mp4">
      </video>
      <img class="hero__intro-logo" src="${r}assets/img/logo-white.png" alt="" aria-hidden="true">
      ${HERO_VIDEO.startOnScroll ? `<div class="hero__cue" aria-hidden="true"><span class="hero__cue-txt hero__cue-txt--mouse">Scroll to enter</span><span class="hero__cue-txt hero__cue-txt--touch">Swipe up to enter</span><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></div>` : ''}
      <div class="hero__words" aria-hidden="true">${(HERO_VIDEO.words || []).map(w => `<span>${esc(w)}</span>`).join('')}</div>
      <div class="hero__copy">
        <h1>Singapore's award winning designers</h1>
        <div class="sub">Create Interior Architects</div>
      </div>
      ${pressStrip(r)}
    </div>
  </section>` : `
  <section class="hero" aria-label="Introduction">
    <div class="hero__stage" data-flash="${flash}">
      <img class="hero__bg" alt="" aria-hidden="true">
      ${tiles}
      <img class="hero__intro-logo" src="${r}assets/img/logo-white.png" alt="" aria-hidden="true">
      ${HERO_VIDEO.startOnScroll ? `<div class="hero__cue" aria-hidden="true"><span class="hero__cue-txt hero__cue-txt--mouse">Scroll to enter</span><span class="hero__cue-txt hero__cue-txt--touch">Swipe up to enter</span><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></div>` : ''}
      <div class="hero__copy">
        <h1>Singapore's award winning designers</h1>
        <div class="sub">Create Interior Architects</div>
      </div>
    </div>
  </section>`}
` + logoSlider(r) + services(r) + featuredHome(r) + `
  <section class="section--tight reel-section" id="portfolio">
    <div class="wrap reel-head">
      <h2 class="svc__title reel-title">Portfolio</h2>
      <a class="reel-all" href="${r}portfolio.html">View all projects</a>
    </div>
    <div class="reel" aria-label="Selected projects">
      <div class="reel__track">
        ${reel}
      </div>
    </div>
  </section>
` + process(r) + faq(r) + testimonials(r) + `
</main>
` + menu(r, 'index.html') + footer(r).replace('</body>', '<script src="assets/js/' + (HERO_VIDEO ? 'hero-video' : 'hero') + '.js?v=' + BUILD + '"></script>\n</body>');
}

/* ---------- Our services (home): text on the left, 2 rows of 4 photos on the right ----------
   Each service is shown with a photo from a project of that kind. The photos are the
   hand-picked portrait-safe ones from HOVER, so they crop well into the tall cards. */
const SERVICES = [
  { t: 'HDB Homes',              img: ['anchorvale', 3],       href: 'projects/anchorvale/' },
  { t: 'Condominiums',           img: ['grand_duchess', 1],    href: 'projects/grand_duchess/' },
  { t: 'Landed & Bungalows',     img: ['cassia', 3],           href: 'projects/cassia/' },
  { t: 'Shophouses',             img: ['everitt-road', 3],     href: 'projects/everitt-road/' },
  { t: 'Conservation Houses',    img: ['chan', 3],             href: 'projects/chan/' },
  { t: 'Commercial & Galleries', img: ['mandarin-gallery', 2], href: 'projects/mandarin-gallery/' },
  { t: 'Architecture & Facade',  img: ['cassia', 0],           href: 'projects/cassia/' },
  { t: 'Design & Build',         img: ['maplewoods', 2],       href: 'contact.html' },
];
function services(r) {
  const card = s => {
    const p = projects.find(x => x.slug === s.img[0]);
    const f = p.images[s.img[1]] || p.images[0];
    return `<a class="svc__item q-ph" href="${r}${s.href}"><img src="${web(r, f.name)}" alt="${esc(s.t)}" loading="lazy" decoding="async"><span class="svc__name">${esc(s.t)}</span></a>`;
  };
  return `
  <section class="section wrap svc" id="services">
    <div class="svc__text">
      <h2 class="svc__title">Our Services</h2>
      <p>From a first HDB home to a Good Class Bungalow, a heritage shophouse or a gallery, we design the whole space: layout, materials, lighting and joinery, through to building it and handing it over ready to live in.</p>
      <a class="svc__link" href="${r}contact.html">Start a project</a>
    </div>
    <div class="svc__grid">
      ${SERVICES.map(card).join('\n      ')}
    </div>
  </section>`;
}

/* ---------- every portfolio photo, for the full-screen viewer ---------- */
const PHOTOS = [];
projects.forEach(p => p.images.forEach(f => PHOTOS.push({ s: f.name, t: p.title })));
const photoIndex = (slug, name) => PHOTOS.findIndex(x => x.s === name && x.t === projects.find(p => p.slug === slug).title);

/* ---------- portfolio page: the full mosaic grid ----------
   HOVER: the photos each project plays in the hover panel, as indexes into its curated
   list in data/projects.json. The panel is two cards wide (close to 16:9), so only
   landscape photos are played after the cover; any portrait pick is skipped and the
   project's other landscape photos fill in, up to six. The cover (0) comes first so the
   panel opens on the same picture as the tile. */
const HOVER = {
  'maplewoods':       [0, 2, 6, 11, 12, 5],
  'bedok-south':      [0, 2, 4, 6, 7, 8],
  'cck':              [0, 3, 4, 6, 1, 7],
  'cassia':           [0, 3, 1, 5, 6],
  'anchorvale':       [0, 1, 3, 4, 5, 7],
  'mandarin-gallery': [0, 2, 5, 8, 10, 14],
  'grand_duchess':    [0, 1, 2, 5, 6, 11],
  'crescent_heights': [0, 1, 3, 5, 4],
  'everitt-road':     [0, 3, 4, 6, 7, 10],
  'chan':             [0, 3, 4, 6, 8, 11],
};
function gridMarkup(r) {
  return projects.map(p => {
    const cover = p.images[0].name;
    const wide = i => p.images[i] && (!p.images[i].w || p.images[i].w / p.images[i].h > 1.2);
    const pick = [0, ...(HOVER[p.slug] || []).filter(i => i && wide(i))];
    p.images.forEach((f, i) => { if (pick.length < 6 && !pick.includes(i) && wide(i)) pick.push(i); });
    const cycle = pick.map(i => thumb(r, p.images[i].name)).join('|');
    const search = [p.title, p.subtitle, p.location, p.type, p.style, p.tags.join(' ')].filter(Boolean).join(' ');
    return `<a class="tile ${p.size}" href="${r}projects/${p.slug}/" data-tags="${p.tags.join(' ')}" data-search="${esc(search)}" data-imgs="${cycle}">
        <div class="tile__img">
          <img class="is-on" src="${p.size ? web(r, cover) : thumb(r, cover)}" alt="${esc(p.title)}" loading="lazy">
          <img src="" alt="" aria-hidden="true">
        </div>
        <div class="tile__border"></div>
        <div class="tile__info">
          <div class="tile__slogan">${esc(p.slogan)}</div>
          <div class="tile__meta"><div class="t">${esc(p.title)}</div><div class="s">${esc(p.location)}</div></div>
          <div class="tile__count">1 / ${Math.min(7, p.images.length)}</div>
        </div>
        <div class="tile__name"><span class="t">${esc(p.title)}</span><span class="s">${esc(p.location.replace(/, Singapore$/, '') || 'Singapore')}</span></div>
      </a>`;
  }).join('\n      ');
}

/* Intro screen for the portfolio page: "Our Portfolio" in the middle while photos of his
   work drift down around it, then the screen lifts away. Positions are fixed (seeded), so
   the layout is the same on every visit. */
function portfolioLoader(r) {
  let seed = 7;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const pics = [];
  projects.forEach(p => p.images.slice(0, 2).forEach(f => pics.push(f)));
  const COLS = 6;
  const items = pics.slice(0, 18).map((f, i) => {
    const col = i % COLS;
    const depth = rnd();                                   // 0 = far (small, slow), 1 = near (big, fast)
    const w = (5.5 + depth * 9).toFixed(1);                // vw
    const x = (col * (100 / COLS) + rnd() * (100 / COLS - w * 0.6)).toFixed(1);
    const dur = (16 - depth * 8).toFixed(1);               // s to cross the screen
    const delay = (-rnd() * dur).toFixed(2);               // start mid-flight so the screen is full at once
    const ar = f.w && f.h ? (f.w / f.h).toFixed(3) : '0.75';
    return `<img class="ploader__img" src="${thumb(r, f.name)}" alt="" style="--x:${x}vw;--w:${w}vw;--d:${dur}s;--delay:${delay}s;--ar:${ar};--z:${Math.round(depth * 10)}">`;
  }).join('\n    ');
  return `
<div class="ploader" aria-hidden="true">
  <div class="ploader__field">
    ${items}
  </div>
  <div class="ploader__title">Our Portfolio</div>
</div>`;
}

function portfolio() {
  const r = '';
  return head(r, 'Portfolio — CREATE Interior Architects', 'Residential and commercial interior design projects by CREATE, Singapore.', '', 'portfolio.html') + portfolioLoader(r) + `
<main class="page">
  <div class="wrap page-title"><h1 class="label">Portfolio</h1></div>
  <section class="section--tight intro" style="min-height:0;padding-top:0">
    <h2 class="h-light h-statement words">Homes, galleries and spaces<br>across Singapore.</h2>
  </section>
  <section class="wrap" id="grid">
    <div class="gbar">
      <label class="gbar__search">
        <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
        <input type="search" placeholder="Search" aria-label="Search projects" maxlength="30" autocomplete="off">
      </label>
      <div class="gbar__nav" role="tablist" aria-label="Filter projects">
        <button class="is-active" data-tag="selected"><i>&bull;</i>Selected</button>
        <span class="sep"></span>
        <button data-tag="residential"><i>&bull;</i>Residential</button>
        <button data-tag="commercial"><i>&bull;</i>Commercial</button>
        <span class="sep"></span>
        <button data-tag="hdb"><i>&bull;</i>HDB</button>
        <button data-tag="condo"><i>&bull;</i>Condo</button>
        <button data-tag="landed"><i>&bull;</i>Landed</button>
      </div>
    </div>
    <div class="grid">
      ${gridMarkup(r)}
    </div>
    <p class="grid-empty label">No projects match that search.</p>
  </section>
  <div class="section--tight"></div>
</main>
` + menu(r, 'portfolio.html') + footer(r);
}

/* ---------- project pages ---------- */
/* Project page, after m2decor.com's project pages: a big title with the description and the
   facts, then the photos as mosaics with text between them. Here the whole story runs
   sideways: scrolling down slides the track to the left. Every photo still opens the
   lightbox (data-photo). */
function project(p, i) {
  const r = '../../';
  const prev = projects[(i - 1 + projects.length) % projects.length];
  const next = projects[(i + 1) % projects.length];
  const ratio = f => (f.w && f.h ? f.w / f.h : 1.5);
  const fig = (f, cls) => `<figure class="pj-ph ${cls}" data-photo="${photoIndex(p.slug, f.name)}"><img src="${web(r, f.name)}" alt="${esc(p.title)}" loading="lazy" decoding="async"></figure>`;

  // mosaics of four: the most upright photo takes the tall slot, the widest takes the wide one
  function mosaic(group, flip) {
    if (group.length === 4) {
      const byRatio = group.slice().sort((a, b) => ratio(a) - ratio(b));
      const tall = byRatio[0], wide = byRatio[3];
      const small = group.filter(f => f !== tall && f !== wide);
      return `<div class="pj-mz pj-mz--4${flip ? ' is-flip' : ''}">${fig(tall, 'is-tall')}${fig(small[0], 'is-s1')}${fig(small[1], 'is-s2')}${fig(wide, 'is-wide')}</div>`;
    }
    if (group.length === 3) {
      const byRatio = group.slice().sort((a, b) => ratio(a) - ratio(b));
      return `<div class="pj-mz pj-mz--3${flip ? ' is-flip' : ''}">${fig(byRatio[0], 'is-tall')}${fig(byRatio[1], 'is-s1')}${fig(byRatio[2], 'is-s2')}</div>`;
    }
    if (group.length === 2) return `<div class="pj-mz pj-mz--2">${fig(group[0], 'is-a')}${fig(group[1], 'is-b')}</div>`;
    return `<div class="pj-mz pj-mz--1">${fig(group[0], 'is-a')}</div>`;
  }
  const rest = p.images.slice(1);
  const groups = [];
  for (let k = 0; k < rest.length; k += 4) groups.push(rest.slice(k, k + 4));
  if (groups.length > 1 && groups[groups.length - 1].length === 1) groups[groups.length - 2].push(groups.pop()[0]);   // no lonely last photo
  const facts = [['Location', p.location], ['Property', p.type], ['Built area', p.area], ['Scope', p.services], ['Style', p.style]].filter(x => x[1]);

  // the panels of the sideways story, in order
  const panels = [];
  const cover = p.images[0];
  const metaTop = [p.location, p.area].filter(Boolean).join(' &middot; ');
  const metaSub = [p.type, p.style].filter(Boolean).join(' &middot; ');
  // the hero is the first panel of the strip: photo on the left, the place and its details on the right
  panels.push(`<div class="pj-panel pj-hero">
          ${fig(cover, 'pj-hero__ph')}
          <div class="pj-hero__text">
            <h1 class="pj-title">${esc(p.title)}</h1>
            ${p.subtitle ? `<div class="pj-sub">${esc(p.subtitle)}</div>` : ''}
            <p class="pj-lead">${esc(p.desc[0])}</p>
            <dl class="pj-hero__facts">${facts.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>
          </div>
        </div>`);
  if (p.desc[1]) panels.push(`<div class="pj-panel pj-text"><div class="pj-kicker">${esc(p.slogan).replace('\n', '<br>')}</div><p>${esc(p.desc[1])}</p></div>`);
  groups.forEach((g, k) => {
    panels.push(`<div class="pj-panel">${mosaic(g, k % 2 === 1)}</div>`);
    if (k === 0 && !p.desc[1]) panels.push(`<div class="pj-panel pj-text"><div class="pj-kicker">${esc(p.slogan).replace('\n', '<br>')}</div></div>`);
  });
  panels.push(`<div class="pj-panel pj-end"><a href="${r}projects/${next.slug}/"><span class="label">Next project</span><span class="pj-end__name">${esc(next.title)}</span><span class="pj-end__img"><img src="${thumb(r, next.images[0].name)}" alt="" loading="lazy"></span></a></div>`);

  const title = p.subtitle ? `${p.title} (${p.subtitle})` : p.title;
  return head(r, `${title} — CREATE Interior Architects`, `${p.style} ${p.type.toLowerCase()} interior design in ${p.location}. ${p.desc[0]}`) + `
<a class="back-side" href="${r}portfolio.html" aria-label="Back to all projects"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg><span>All projects</span></a>
<main class="pj">
  <section class="pj-hs" aria-label="${esc(p.title)}">
    <div class="pj-hs__stage">
      <div class="pj-track">
        ${panels.join('\n        ')}
      </div>
    </div>
  </section>

  <nav class="pj-nav wrap" aria-label="More projects">
    <a href="${r}projects/${prev.slug}/"><span class="pj-nav__ph" aria-hidden="true"><img src="${web(r, prev.images[0].name)}" alt="" loading="lazy" decoding="async"></span><span class="label">Previous</span><span class="pj-nav__name">${esc(prev.title)}</span></a>
    <a href="${r}projects/${next.slug}/"><span class="pj-nav__ph" aria-hidden="true"><img src="${web(r, next.images[0].name)}" alt="" loading="lazy" decoding="async"></span><span class="label">Next</span><span class="pj-nav__name">${esc(next.title)}</span></a>
  </nav>

  <section class="pj-cta">
    <img src="${web(r, p.images[Math.min(2, p.images.length - 1)].name)}" alt="" loading="lazy">
    <div class="wrap pj-cta__inner">
      <h2 class="pj-cta__title">Next step to<br>your dream home.</h2>
      <div class="pj-cta__side">
        <p>Tell us how you live, what you love and when you get your keys. We will advise, plan and build.</p>
        <a class="btn pj-cta__btn" href="${r}contact.html">Book a consultation</a>
      </div>
    </div>
  </section>
</main>
` + menu(r, 'index.html') + footer(r).replace('<script src="' + r + 'assets/js/main.js', '<script src="' + r + 'assets/js/photos.js?v=' + BUILD + '"></script>\n<script src="' + r + 'assets/js/main.js');
}

/* ---------- ABOUT US (passion, ethos, achievements, designers, studio) ---------- */
function about() {
  const r = '';
  const strip = ['anchorvale', 'everitt-road', 'cassia'].map(s => projects.find(p => p.slug === s));
  return head(r, 'About Us — CREATE Interior Architects', "Singapore's award-winning designers. Our passion, ethos, achievements and the people behind CREATE Interior Design.", '', 'about.html') + `
<main class="page wrap">
  <section class="about-hero">
    <img src="${r}assets/img/press/cape-royale-living.jpg" alt="Living room of the Cape Royale apartment in Sentosa, with a red sculpture and sea views" fetchpriority="high">
    <div class="about-hero__copy">
      <h1 class="about-hero__label">About us</h1>
      <p class="about-hero__title">Singapore's award winning designers.</p>
    </div>
  </section>

  <section class="section--tight row-2">
    <div class="col-label h-section fade">Our passion</div>
    <div class="text fade">
      <p class="lead">CREATE is a community of passionate &amp; creative designers &amp; planners from Singapore, Malaysia &amp; the Philippines, with a vision unto the future &amp; beyond the shores of the little red dot.</p>
      <p>Since inception, we have garnered much attention for design excellence from Singapore's main newspaper <strong>The Straits Times</strong>, top interior design magazines <strong>Home &amp; D&eacute;cor</strong>, <strong>Designaire</strong> and <strong>Home + Living</strong>, and leading design portals <strong>Qanvast</strong> &amp; <strong>Houzz</strong>.</p>
    </div>
  </section>
  <hr class="rule">

  <section class="section--tight row-2">
    <div class="col-label h-section fade">Ethos</div>
    <div class="text fade">
      <p class="lead">We craft spaces, forms &amp; experiences that reflect each client's passion &amp; aspirations.</p>
      <p>CREATE was formed by Rick as an integrated spatial-design practice. Our design process unfolds in a democratic &amp; explorative environment between our partners, clients &amp; craftsmen, before being integrated into form, site, object and space.</p>
      <p>We begin every project upstream. Before a single material is chosen we look for a central idea, a north star, strong enough to guide the whole project, then translate it through planning, joinery, lighting, materials and styling so that each home or space becomes a world of its own.</p>
      <p class="quote">&ldquo;A home should feel like it was always meant to be this way: considered, calm and unmistakably yours.&rdquo;</p>
      <div class="label">Rick, Principal Designer, CREATE</div>
    </div>
  </section>
  <hr class="rule">

  <section class="section--tight stats3">
    <div class="h-section stats3__label">Our achievements</div>
    <div class="stats3__row">
      <div><div class="n" data-count="153">153</div><div class="l label">Projects designed</div></div>
      <div><div class="n" data-count="5">5</div><div class="l label">Awards clinched</div></div>
      <div><div class="n" data-count="12">12</div><div class="l label">Media title features</div></div>
    </div>
  </section>
  <hr class="rule">
` + featured(r) + `
  <hr class="rule">
` + milestones(r) + `
  <hr class="rule">

  <section class="section--tight row-2">
    <div class="col-label h-section fade">Our designers</div>
    <div class="fade">
      <div class="person">
        <img src="${web(r, projects.find(p => p.slug === 'anchorvale').images[3].name)}" alt="" loading="lazy">
        <div class="text">
          <div class="h-title">Rick</div>
          <div class="label" style="margin-bottom:14px">Principal Designer</div>
          <p>Rick is an experienced, multifaceted designer with over ten years in the industry, ranging from product design to his current focus, interior design.</p>
          <p>He serves as Principal Designer of CREATE Interior Design Co., leading every project from first conversation to final styling.</p>
        </div>
      </div>
    </div>
  </section>
  <hr class="rule">

  <section class="section--tight row-2 studio">
    <div class="studio__side">
      <div class="col-label h-section fade">Our studio</div>
      <figure class="studio__ph"><img src="${r}assets/img/studio-shelf.jpg" alt="Magazine features of CREATE's work framed on a shelf in the studio" loading="lazy" width="1500" height="2000"></figure>
    </div>
    <div class="text fade">
      <p>CREATE Interior Design Studio is a Singapore-based design atelier known for crafting refined, meaningful spaces that balance aesthetic elegance with thoughtful functionality. Rooted in a passion for world-class design and a keen understanding of modern living, CREATE transforms lifestyle aspirations into environments that resonate with personality, harmony and purpose.</p>
      <p>With a collaborative spirit and a commitment to excellence, the studio brings bespoke creativity to every project, from residential sanctuaries to lifestyle-driven concepts, elevating the everyday into the exceptional.</p>
    </div>
  </section>

  <section class="section--tight see-work">
    <div class="reel-head">
      <h2 class="svc__title reel-title">See our work</h2>
      <a class="reel-all" href="${r}portfolio.html">View all projects</a>
    </div>
    <div class="strip">
    ${strip.map(p => `<a class="strip__item" href="${r}projects/${p.slug}/" aria-label="${esc(p.title)}"><img src="${web(r, p.images[1].name)}" alt="${esc(p.title)}" loading="lazy"></a>`).join('\n    ')}
    </div>
  </section>
</main>
` + menu(r, 'about.html') + footer(r);
}

/* ---------- CONTACT ---------- */
const MAP_QUERY = 'Zervex, 8 Ubi Road 2, Singapore 408538';   // pins the Zervex building (CREATE has no Google listing yet; the one at #06-10 is T Create, a different company)
function contact() {
  const r = '';
  return head(r, 'Contact Us — CREATE Interior Architects', 'Start a project with CREATE Interior Design, Singapore. Tell us about your home or space.', '', 'contact.html') + `
<main class="page">
  <div class="wrap page-title"><h1 class="label">Get in touch</h1></div>

  <section class="wrap contact">
    <div class="contact__intro">
      <h2 class="h-light h-statement words">We are always ready<br>to help you and answer<br>your questions.</h2>
      <p class="contact__lead">Tell us about your home or space, your key collection date and the feel you are after. We reply within one working day.</p>
      <div class="contact__details">
        <div><div class="h-section">Call / WhatsApp</div><a href="https://wa.me/${SITE.phoneHref.replace('+', '')}" target="_blank" rel="noopener">${SITE.phone}</a><span>Rick, Principal Designer</span></div>
        <div><div class="h-section">Our location</div><a href="https://www.google.com/maps?q=${encodeURIComponent(MAP_QUERY)}" target="_blank" rel="noopener">8 Ubi Road 2, #06-10</a><span>Zervex, Singapore 408538</span></div>
        <div><div class="h-section">Email</div><a href="mailto:${SITE.email}">${SITE.email}</a></div>
        <div><div class="h-section">Social</div>
          <div class="contact__social">
            <a href="${SITE.instagram}" target="_blank" rel="noopener" aria-label="Instagram"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="0.8" fill="currentColor"/></svg></a>
            <a href="${SITE.facebook}" target="_blank" rel="noopener" aria-label="Facebook"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M13.5 8.5h1.5V6h-1.5a3 3 0 0 0-3 3v1.5H9v2.5h1.5V21H13v-8h1.8l.4-2.5H13V9a.5.5 0 0 1 .5-.5z"/></svg></a>
            <a href="https://wa.me/${SITE.phoneHref.replace('+', '')}" target="_blank" rel="noopener" aria-label="WhatsApp"><svg class="is-fill" viewBox="0 0 24 24"><path d="${WA_PATH}"/></svg></a>
          </div>
        </div>
      </div>
    </div>

    <div class="contact__form">
      <h3 class="contact__title">Start a project</h3>
      <p class="contact__sub">Share the basics and we will come back with the next steps.</p>
      <form class="form fade" id="enquiry" action="https://formsubmit.co/${SITE.formTo}" method="POST" enctype="multipart/form-data" novalidate>
        <input type="hidden" name="_subject" value="New enquiry from the CREATE website">
        <input type="hidden" name="_template" value="table">
        <input type="hidden" name="_captcha" value="false">
        <input type="hidden" name="_next" value="">
        <input type="hidden" name="_replyto" value="">
        <input type="text" name="_honey" class="form__hp" tabindex="-1" autocomplete="off" aria-hidden="true">
        <div class="f"><label class="label" for="f-name">Name</label><input id="f-name" name="Name" required autocomplete="name"></div>
        <div class="f"><label class="label" for="f-phone">Phone number</label><input id="f-phone" name="Phone" type="tel" autocomplete="tel"></div>
        <div class="f"><label class="label" for="f-email">Email</label><input id="f-email" name="Email" type="email" required autocomplete="email"></div>
        <div class="f"><label class="label" for="f-addr">Site address</label><input id="f-addr" name="Site address"></div>
        <div class="f"><label class="label" for="f-date">Key collection date</label><input id="f-date" name="Key collection date" type="date"></div>
        <div class="f"><label class="label" for="f-type">Property type</label>
          <select id="f-type" name="Property type">
            <option value="">Select a property type</option>
            <option>HDB BTO</option><option>HDB Resale</option><option>Condo</option><option>Condo Resale</option><option>Landed</option><option>Commercial</option>
          </select>
        </div>
        <div class="f"><label class="label" for="f-budget">Budget</label>
          <select id="f-budget" name="Budget">
            <option value="">Select a budget range</option>
            <option>$60,000 to $80,000</option><option>$80,000 to $100,000</option><option>$100,000 to $120,000</option><option>Above $120,000</option>
          </select>
        </div>
        <div class="f"><label class="label" for="f-plan">Floor plan</label><input id="f-plan" name="attachment" type="file" accept=".pdf,.jpg,.jpeg,.png"></div>
        <div class="f full"><label class="label" for="f-scope">Project scope &amp; requirements</label><textarea id="f-scope" name="Project scope"></textarea></div>
        <div class="f full"><label class="label" for="f-insp">Design inspiration / interior styles / Pinterest board</label><textarea id="f-insp" name="Design inspiration"></textarea></div>
        <div class="f full"><label class="label" for="f-more">Additional information</label><textarea id="f-more" name="Additional information"></textarea></div>
        <div class="f full"><button class="btn btn--red" type="submit">Send a message</button></div>
        <div class="form__note" role="status">We reply within one working day. For anything urgent, WhatsApp us directly.</div>
      </form>
    </div>
  </section>

  <section class="wrap contact__map">
    <iframe title="Map" src="https://www.google.com/maps?q=${encodeURIComponent(MAP_QUERY)}&output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
  </section>
</main>
` + menu(r, 'contact.html') + footer(r);
}

/* ---------- write everything ---------- */
const out = (file, html) => { fs.mkdirSync(path.dirname(path.join(ROOT, file)), { recursive: true }); fs.writeFileSync(path.join(ROOT, file), html); console.log('wrote', file); };

// sanity: every referenced image must exist
projects.forEach(p => p.images.forEach(f => { if (!exists(f.name)) console.warn('MISSING image', p.slug, f.name); }));

out('assets/js/photos.js', 'window.PORTFOLIO_PHOTOS = ' + JSON.stringify(PHOTOS.map(x => ({ s: 'assets/img/web/' + x.s + '.jpg', t: x.t }))) + ';\n');
out('index.html', home());
out('portfolio.html', portfolio());
out('about.html', about());
out('contact.html', contact());
projects.forEach((p, i) => out(`projects/${p.slug}/index.html`, project(p, i)));
