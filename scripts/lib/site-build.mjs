// Builds the crawlable parts of the site at deploy time from data/tracker.json: one page per news
// article, a news archive, an RSS feed, the sitemap and the IndexNow key file.
// Pure functions with no Node or DOM APIs, so the same code can be checked in a browser;
// scripts/build-site.mjs does the file I/O in GitHub Actions.

import { esc, NEWS_ID_RE, articlePath, coverHtml, newsTime, byNewest, noticesHtml } from '../../assets/js/news-shared.js';

const configuredSiteUrl = typeof process !== 'undefined' ? process.env.SITE_URL : '';
export const SITE_URL = new URL(configuredSiteUrl || 'http://localhost:8080/').toString().replace(/\/$/, '') + '/';
const SITE_NAME = 'Build Tracker VI';
const SOCIAL_IMAGE = `${SITE_URL}assets/img/social-build-tracker.png`;
// IndexNow lets Bing, Yandex and others know a URL changed, without an account. The key is public by
// design: it's served as <key>.txt so the search engines can check the ping came from this site.
export const INDEXNOW_KEY = '0ab068a65fdde3463a6633b508a2fae0';

// Cloudflare Pages answers /x.html with a 308 to /x, so links that leave the site (canonical, sitemap,
// RSS, IndexNow) use the address without .html. The files themselves are still written as .html.
const articleUrl = (n) => `${SITE_URL}${articlePath(n).replace(/\.html$/, '')}`;
const isDay = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || '');
const httpsOnly = (u) => (/^https:\/\/[^\s"'<>]+$/.test(u || '') ? u : null);
const fmtDay = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
// Static pages can't know the reader's time zone, so a post's time is shown in UTC ("25 November 2026, 11:02 UTC").
const fmtWhen = (n) => {
  const at = newsTime(n);
  if (!at) return fmtDay(n.date);
  const d = new Date(at);
  const hm = `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
  return `${fmtDay(at.slice(0, 10))}, ${hm} UTC`;
};
const whenTag = (n) => `<time datetime="${esc(newsTime(n) || n.date)}">${esc(fmtWhen(n))}</time>`;
const categoryLabel = (category) => ({ Leak: 'Vazamento', Takedown: 'Remoção', Security: 'Segurança', Legal: 'Jurídico', Safety: 'Proteção', Lab: 'Laboratório', Port: 'Portabilidade', Official: 'Oficial' }[category] || category);
const jsonLd = (o) => JSON.stringify(o, null, 1).replace(/</g, '\\u003c');
const isoTime = (s) => { const t = Date.parse(s || ''); return Number.isFinite(t) ? new Date(t).toISOString() : null; };

/** News entries that get a page: valid slug id, date and title; newest first; duplicate ids dropped. */
export function publishableNews(data) {
  const seen = new Set();
  return (data.news || [])
    .filter((n) => n && NEWS_ID_RE.test(n.id || '') && isDay(n.date) && n.title && !seen.has(n.id) && seen.add(n.id))
    .sort(byNewest);
}

const BRAND = `<span class="brand-mark brand-badge" aria-hidden="true">VI</span>`;

// Article pages live in news/, so every site link is relative to the parent folder.
function shell({ title, description, canonical, ogType = 'website', image, imageIsSocial, head = '', main, track }) {
  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${esc(canonical)}">
  <meta name="robots" content="max-image-preview:large">
  <meta property="og:site_name" content="${SITE_NAME}">
  <meta property="og:type" content="${ogType}">
  <meta property="og:url" content="${esc(canonical)}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:image" content="${esc(image)}">${imageIsSocial ? `
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">` : ''}
  <meta name="twitter:card" content="summary_large_image">
  <meta name="theme-color" content="#08060c">
  <link rel="icon" href="../assets/img/favicon.svg" type="image/svg+xml" sizes="any">
  <link rel="alternate" type="application/rss+xml" title="Notícias do Build Tracker VI" href="${SITE_URL}news/feed.xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet" media="print" onload="this.media='all'">
  <noscript><link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet"></noscript>
  <link rel="stylesheet" href="../assets/css/style.css">
  <script src="../assets/js/theme.js"></script>${head}
</head>
<body class="page-news">
  <header class="nav is-scrolled">
    <div class="wrap nav-inner">
      <a class="brand" href="../" aria-label="Build Tracker VI home">
        ${BRAND}
        <span>Build Tracker<b>VI</b></span>
      </a>
      <nav class="nav-links" aria-label="Seções">
        <a href="../#race">Corrida</a>
        <a href="./" class="is-current">Notícias</a>
        <a href="../#method">Pontuação</a>
      </nav>
    </div>
  </header>

  <main class="wrap page">
${main}
  </main>

  <footer class="footer">
    <div class="wrap footer-inner">
      <div>
        <a class="brand brand-sm" href="../"><span>Build Tracker<b>VI</b></span></a>
        <p>Um painel comunitário independente para acompanhar compatibilidade e recompilação no PC. Marcas e jogos pertencem aos seus titulares. Não hospedamos nem indicamos arquivos, chaves ou executáveis vazados.</p>
      </div>
      <div class="footer-meta">
        <p><a href="../">Voltar ao painel de compatibilidade.</a></p>
        <p><a href="feed.xml">Feed RSS de notícias</a></p>
      </div>
    </div>
  </footer>
  <script type="module">
    import { trackView } from '../assets/js/backend.js';
    trackView(${JSON.stringify(track)});
  </script>
</body>
</html>
`;
}

// Cover art sits under the photo, so a photo that fails to load (hotlink blocked, gone) shows the cover instead.
function media(n, cls = '') {
  const img = httpsOnly(n.image?.url);
  return `<div class="story-media page-media ${cls}">${coverHtml(n.category)}${img ? `<img src="${esc(img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<span class="story-cat">${esc(categoryLabel(n.category))}</span></div>`;
}

const card = (n, small) => `
      <a class="story ${small ? 'is-small' : ''}" href="${esc(n.id)}.html">
        ${media(n)}
        <div class="story-body">
          ${whenTag(n)}
          <h3>${esc(n.title)}</h3>
          <p>${esc(n.dek)}</p>
        </div>
      </a>`;

function sourceItem(s) {
  const label = `${esc(s.outlet)}${s.title ? `: ${esc(s.title)}` : ''}`;
  if (/^#[\w-]+$/.test(s.url || '')) return `<li><a href="../${esc(s.url)}">${label}</a></li>`;
  const url = httpsOnly(s.url);
  return url ? `<li><a href="${esc(url)}" target="_blank" rel="noopener">${label}</a></li>` : `<li>${label}</li>`;
}

function articlePage(n, others) {
  const url = articleUrl(n);
  const img = httpsOnly(n.image?.url);
  const modified = isDay(n.updatedAt) ? n.updatedAt : newsTime(n) || n.date;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: String(n.title).slice(0, 110),
    description: n.dek || undefined,
    datePublished: newsTime(n) || n.date,
    dateModified: modified,
    image: [img || SOCIAL_IMAGE],
    articleSection: n.category || undefined,
    mainEntityOfPage: url,
    author: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
    publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
    citation: (n.sources || []).map((s) => httpsOnly(s.url)).filter(Boolean),
    isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: SITE_URL },
  };
  const credit = n.image?.credit && img
    ? `Image: ${httpsOnly(n.image.link) ? `<a href="${esc(httpsOnly(n.image.link))}" target="_blank" rel="noopener">${esc(n.image.credit)}</a>` : esc(n.image.credit)}. `
    : '';
  const byline = n.by === 'claude' ? 'Texto preparado automaticamente a partir das fontes vinculadas.'
    : n.by === 'report' ? 'Apuração do Build Tracker; ainda sem confirmação por fonte pública.'
    : n.by === 'announcement' ? 'Comunicado do Build Tracker sobre o próprio painel.'
    : 'Texto do Build Tracker baseado nas fontes vinculadas.';
  const more = others.slice(0, 6);
  const main = `    <nav class="crumbs" aria-label="Caminho"><a href="../">Build Tracker VI</a><span aria-hidden="true">/</span><a href="./">Notícias</a></nav>
    <article class="reader reader-page">
      ${media(n)}
      <div class="reader-inner">
        <p class="meta">${esc(categoryLabel(n.category))} · ${whenTag(n)}</p>
        <h1>${esc(n.title)}</h1>
        ${n.dek ? `<p class="dek">${esc(n.dek)}</p>` : ''}
        <div class="article">
          ${(n.body || []).map((p, i) => `<p>${esc(p)}</p>${i === 0 ? noticesHtml(n) : ''}`).join('\n          ')}
        </div>
        <div class="sources">
          <h2>${n.by === 'announcement' ? 'Links' : 'Fontes'}</h2>
          <ul>${(n.sources || []).map(sourceItem).join('')}</ul>
          <p class="fine">${credit}${byline}</p>
        </div>
      </div>
    </article>
${more.length ? `    <section class="more-news" aria-labelledby="more-title">
      <h2 class="mini-title" id="more-title">Mais notícias</h2>
      <div class="news-list">${more.map((o) => card(o, true)).join('')}
      </div>
      <p><a class="more-link" href="./">Todas as notícias</a> <a class="more-link" href="../">Painel principal</a></p>
    </section>` : ''}`;
  return shell({
    title: `${n.title} · ${SITE_NAME}`,
    description: n.dek || n.title,
    canonical: url,
    ogType: 'article',
    image: img || SOCIAL_IMAGE,
    imageIsSocial: !img,
    head: `
  <meta property="article:published_time" content="${esc(newsTime(n) || n.date)}">
  <meta property="article:modified_time" content="${modified}">
  <meta property="article:section" content="${esc(n.category)}">
  <script type="application/ld+json">${jsonLd(ld)}</script>`,
    main,
    track: `/news/${n.id}`,
  });
}

function archivePage(news) {
  const url = `${SITE_URL}news/`;
  const description = 'Atualizações do Build Tracker VI sobre compatibilidade de GTA VI no PC, remoções, segurança e marcos técnicos, com links para as fontes originais.';
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Notícias do Build Tracker VI',
    description,
    url,
    isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: SITE_URL },
    mainEntity: { '@type': 'ItemList', itemListElement: news.map((n, i) => ({ '@type': 'ListItem', position: i + 1, url: articleUrl(n) })) },
  };
  const main = `    <nav class="crumbs" aria-label="Caminho"><a href="../">Build Tracker VI</a><span aria-hidden="true">/</span><span>Notícias</span></nav>
    <div class="section-head">
      <div>
        <p class="kicker">DIÁRIO DE COMPATIBILIDADE</p>
        <h1 class="page-title">Notícias e atualizações</h1>
        <p class="sub">Acompanhe mudanças no cenário, alertas de segurança e novos marcos técnicos, sempre com referências para consulta.</p>
      </div>
      <a class="more-link" href="feed.xml">Feed RSS</a>
    </div>
    <div class="archive">${news.map((n) => card(n, false)).join('') || '\n      <p class="empty">Ainda não há notícias publicadas.</p>'}
    </div>`;
  return shell({
    title: `Notícias e atualizações · ${SITE_NAME}`,
    description,
    canonical: url,
    image: SOCIAL_IMAGE,
    imageIsSocial: true,
    head: `
  <script type="application/ld+json">${jsonLd(ld)}</script>`,
    main,
    track: '/news',
  });
}

function rssFeed(news, updated) {
  const items = news.slice(0, 30).map((n) => {
    const link = articleUrl(n);
    return `  <item>
    <title>${esc(n.title)}</title>
    <link>${link}</link>
    <guid isPermaLink="true">${link}</guid>
    <pubDate>${new Date(newsTime(n) || `${n.date}T12:00:00Z`).toUTCString()}</pubDate>
    <category>${esc(n.category)}</category>
    <description>${esc(n.dek || '')}</description>
  </item>`;
  }).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>Notícias do Build Tracker VI</title>
  <link>${SITE_URL}news/</link>
  <description>Compatibilidade de GTA VI no PC, marcos técnicos, segurança e atualizações do Build Tracker VI.</description>
  <language>pt-BR</language>
  <lastBuildDate>${new Date(updated || Date.now()).toUTCString()}</lastBuildDate>
  <atom:link href="${SITE_URL}news/feed.xml" rel="self" type="application/rss+xml"/>
${items}
</channel>
</rss>
`;
}

function sitemap(entries) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.map((e) => `  <url><loc>${esc(e.loc)}</loc>${e.lastmod ? `<lastmod>${esc(e.lastmod)}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`;
}

/**
 * @returns {{ files: Record<string, string>, entries: { loc: string, lastmod?: string }[] }}
 *   files: path (relative to the site folder) → content; entries: what's in the sitemap.
 */
export function buildSite(data) {
  const news = publishableNews(data);
  const updated = isoTime(data.updated);
  const entries = [
    { loc: SITE_URL, lastmod: updated || undefined },
    { loc: `${SITE_URL}news/`, lastmod: news[0]?.date },
    ...news.map((n) => ({ loc: articleUrl(n), lastmod: isDay(n.updatedAt) ? n.updatedAt : n.date })),
  ];
  const files = {
    'news/index.html': archivePage(news),
    'news/feed.xml': rssFeed(news, updated),
    'sitemap.xml': sitemap(entries),
    [`${INDEXNOW_KEY}.txt`]: INDEXNOW_KEY,
  };
  for (const n of news) files[articlePath(n)] = articlePage(n, news.filter((o) => o !== n));
  return { files, entries };
}

/** URLs that are new or have a different lastmod than in the previously deployed sitemap (all of them if there was none). */
export function changedUrls(previousSitemap, entries) {
  if (!previousSitemap) return entries.map((e) => e.loc);
  const prev = new Map();
  for (const m of previousSitemap.matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*(?:<lastmod>([^<]+)<\/lastmod>)?/g)) prev.set(m[1].trim(), (m[2] || '').trim());
  return entries.filter((e) => !prev.has(e.loc) || prev.get(e.loc) !== (e.lastmod || '')).map((e) => e.loc);
}

export function indexNowPayload(urls) {
  return { host: new URL(SITE_URL).host, key: INDEXNOW_KEY, keyLocation: `${SITE_URL}${INDEXNOW_KEY}.txt`, urlList: urls };
}
