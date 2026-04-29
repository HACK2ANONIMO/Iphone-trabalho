/* ============================================================
   GIBÉLÉ NEWS — Buscador automático de notícias
   ------------------------------------------------------------
   • Busca notícias reais de desporto angolano da internet
     (Google News RSS — fonte pública, sem chave de API).
   • Guarda numa "base de dados" local em JSON (news-data.json).
   • Faz download das imagens (og:image) para img/news/.
   • Pode ser executado manualmente: `node news-fetcher.js`
   • Também é chamado automaticamente pelo server.js
     (no arranque + a cada 6 horas).
   ============================================================ */
const fs = require('fs');
const path = require('path');
const axios = require('axios');
const cheerio = require('cheerio');

const ROOT = __dirname;
const DATA_FILE = path.join(ROOT, 'news-data.json');
const IMG_DIR = path.join(ROOT, 'img', 'news');

// Garantir pasta de imagens
if (!fs.existsSync(IMG_DIR)) fs.mkdirSync(IMG_DIR, { recursive: true });

// Configurações por modalidade — query Google News + imagem fallback
const CATEGORIES = {
  futebol: {
    queries: [
      '"Palancas Negras" futebol Angola',
      'Girabola futebol Angola',
      'futebol angolano selecção',
      'Petro de Luanda futebol',
      '"1.º de Agosto" futebol Angola',
      'CAF Angola futebol',
      'site:abola.pt Angola futebol',
      'site:rfi.fr Angola futebol',
    ],
    fallbackImage: 'img/ANGOLA VS ARGENTINA.webp',
  },
  basquetebol: {
    queries: [
      'basquetebol Angola selecção',
      'Petro Luanda basquetebol',
      'AfroBasket Angola',
      '"1.º de Agosto" basquetebol',
      'BAL Angola basquetebol',
      'site:fiba.basketball Angola',
      'liga africana basquetebol Angola',
    ],
    fallbackImage: 'img/afrobasket 2026.png',
  },
  andebol: {
    queries: [
      'andebol Angola selecção',
      '"Pérolas Negras" andebol',
      'CAN andebol Angola',
      'mundial andebol Angola',
      'Petro Luanda andebol',
      '"1.º de Agosto" andebol',
      'IHF Angola handball',
    ],
    fallbackImage: 'img/andebol.png',
  },
  atletismo: {
    queries: [
      'atletismo Angola',
      'atleta angolano corrida',
      'atletismo africano Angola',
      'maratona Luanda Angola',
      'corrida Angola velocidade',
      'world athletics Angola',
      'Jogos Olímpicos Angola atletismo',
    ],
    fallbackImage: 'img/atletismo.png',
  },
};

const HTTP_TIMEOUT = 8000;
// User-Agent realista — alguns serviços (Bing News RSS) bloqueiam UAs de bot.
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

const httpGet = (url, opts = {}) =>
  axios.get(url, {
    timeout: HTTP_TIMEOUT,
    maxRedirects: 5,
    headers: { 'User-Agent': UA, 'Accept-Language': 'pt-PT,pt;q=0.9,en;q=0.8' },
    responseType: opts.responseType || 'text',
    validateStatus: (s) => s >= 200 && s < 400,
  });

// ---------- RSS parser simples ----------
function decodeEntities(s) {
  let prev, t = String(s || '');
  // Iterar para apanhar entidades duplamente escapadas (&amp;nbsp; → &nbsp; → ' ')
  for (let i = 0; i < 3; i++) {
    prev = t;
    t = t.replace(/&amp;/g, '&')
         .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
         .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
         .replace(/&nbsp;/g, ' ')
         .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(parseInt(n, 10)));
    if (t === prev) break;
  }
  return t;
}
function cleanText(s) {
  let t = decodeEntities(s || '');
  t = t.replace(/<[^>]+>/g, ' ');         // strip HTML
  t = t.replace(/https?:\/\/\S+/g, ' ');  // strip URLs cruas
  t = t.replace(/\s+/g, ' ').trim();
  return t;
}

function parseGoogleNewsRss(xml) {
  const items = [];
  const itemRe = /<item>([\s\S]*?)<\/item>/g;
  let m;
  while ((m = itemRe.exec(xml)) !== null) {
    const block = m[1];
    const get = (tag) => {
      const r = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`).exec(block);
      if (!r) return '';
      return r[1].replace(/<!\[CDATA\[|\]\]>/g, '').trim();
    };
    const title = cleanText(get('title'));
    const link = decodeEntities(get('link').trim());
    const pubDate = get('pubDate');
    let description = cleanText(get('description'));
    // Descrições do Google News são uma lista de fontes — quase nunca úteis.
    // Se tiver poucas palavras "verdadeiras", descartar.
    if (description.split(' ').filter(w => w.length > 3).length < 6) description = '';
    const source = cleanText(get('source')) || 'Imprensa';
    if (!title || !link) continue;
    items.push({
      title,
      url: link,
      publishedAt: pubDate ? new Date(pubDate).toISOString() : new Date().toISOString(),
      description: description.slice(0, 280),
      author: source,
    });
  }
  return items;
}

async function fetchGoogleNews(query) {
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=pt-PT&gl=PT&ceid=PT:pt`;
  const { data } = await httpGet(url);
  return parseGoogleNewsRss(data);
}

// Bing News RSS — devolve URLs directos do artigo (sem redirect),
// o que permite extrair o og:image verdadeiro.
async function fetchBingNews(query) {
  const url = `https://www.bing.com/news/search?q=${encodeURIComponent(query)}&format=rss&setlang=pt-PT&cc=PT`;
  try {
    const { data } = await httpGet(url);
    return parseGoogleNewsRss(data); // mesmo formato RSS
  } catch (_) { return []; }
}

// Extrai URL real escondido em wrappers (Bing apiclick.aspx?...&url=...)
function unwrapUrl(url) {
  try {
    const u = new URL(url);
    if (u.hostname.includes('bing.com') && u.pathname.includes('apiclick')) {
      const real = u.searchParams.get('url');
      if (real) return decodeURIComponent(real);
    }
  } catch (_) {}
  return url;
}

// ---------- Resolver URL real e extrair og:image ----------
async function enrichArticle(article, fallbackImage) {
  try {
    article.url = unwrapUrl(article.url);
    const res = await httpGet(article.url);
    const finalUrl = res.request?.res?.responseUrl || article.url;
    const $ = cheerio.load(res.data);
    const og = $('meta[property="og:image"]').attr('content')
            || $('meta[name="twitter:image"]').attr('content')
            || $('meta[property="og:image:url"]').attr('content');
    let image = og || '';
    if (image && !/^https?:\/\//i.test(image)) {
      try { image = new URL(image, finalUrl).href; } catch (_) { image = ''; }
    }
    if (!article.description) {
      article.description = cleanText(
        $('meta[property="og:description"]').attr('content')
        || $('meta[name="description"]').attr('content')
        || ''
      ).slice(0, 280);
    }
    // Se ainda não há descrição, usar o título como conteúdo
    if (!article.description) article.description = article.title;
    article.url = finalUrl;
    article.image = image || fallbackImage;
  } catch (e) {
    article.image = article.image || fallbackImage;
    if (!article.description) article.description = article.title;
  }
  return article;
}

// ---------- Download da imagem ----------
async function downloadImage(url, idHint) {
  if (!url || !/^https?:\/\//i.test(url)) return url;
  try {
    const res = await httpGet(url, { responseType: 'arraybuffer' });
    const ct = (res.headers['content-type'] || '').toLowerCase();
    let ext = 'jpg';
    if (ct.includes('png')) ext = 'png';
    else if (ct.includes('webp')) ext = 'webp';
    else if (ct.includes('gif')) ext = 'gif';
    else if (ct.includes('jpeg') || ct.includes('jpg')) ext = 'jpg';
    const fname = `${idHint}.${ext}`;
    const fpath = path.join(IMG_DIR, fname);
    fs.writeFileSync(fpath, Buffer.from(res.data));
    return `img/news/${fname}`;
  } catch (e) {
    return url; // mantém URL externa se download falhar
  }
}

function makeId(article) {
  const s = (article.url || article.title || '').toLowerCase();
  let h = 0;
  for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  return 'n' + Math.abs(h).toString(36);
}

function dedupe(arr) {
  const seen = new Set();
  return arr.filter(a => {
    const k = (a.url || a.title || '').replace(/[?#].*$/, '').toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

// ---------- Pipeline por categoria ----------
async function fetchCategory(cat, conf) {
  console.log(`\n[FETCH] ${cat} — ${conf.queries.length} queries`);
  let all = [];
  for (const q of conf.queries) {
    // Bing primeiro (URLs directos com og:image fiável)
    try {
      const bing = await fetchBingNews(q);
      console.log(`  • bing "${q}" → ${bing.length}`);
      all = all.concat(bing);
    } catch (e) { console.warn(`  ! bing "${q}" falhou:`, e.message); }
    // Google News como complemento
    try {
      const items = await fetchGoogleNews(q);
      console.log(`  • google "${q}" → ${items.length}`);
      all = all.concat(items);
    } catch (e) {
      console.warn(`  ! google "${q}" falhou:`, e.message);
    }
  }
  // Filtra URLs do Google News wrapper (descartam o og:image real)
  // — preferimos artigos com URL directa.
  all.sort((a, b) => {
    const ag = a.url.includes('news.google.com') ? 1 : 0;
    const bg = b.url.includes('news.google.com') ? 1 : 0;
    return ag - bg;
  });
  all = dedupe(all).slice(0, 12);
  console.log(`[FETCH] ${cat} — a enriquecer ${all.length} artigos…`);

  const enriched = [];
  const imageHashCount = {};
  for (const art of all) {
    art.category = cat;
    art.id = makeId(art);
    await enrichArticle(art, conf.fallbackImage);
    if (art.image && /^https?:\/\//i.test(art.image)) {
      const localPath = await downloadImage(art.image, art.id);
      // Detecta imagens "default" repetidas (logo do Google News, etc.):
      // se o ficheiro tiver o mesmo tamanho que outro já visto >1×,
      // descarta-o e usa o fallback da modalidade.
      try {
        const fp = path.join(ROOT, localPath);
        if (fs.existsSync(fp)) {
          const sz = fs.statSync(fp).size;
          imageHashCount[sz] = (imageHashCount[sz] || 0) + 1;
          if (imageHashCount[sz] > 1 && sz < 25000) {
            try { fs.unlinkSync(fp); } catch (_) {}
            art.image = conf.fallbackImage;
          } else {
            art.image = localPath;
          }
        } else {
          art.image = localPath || conf.fallbackImage;
        }
      } catch (_) { art.image = localPath || conf.fallbackImage; }
    }
    art.content = art.description || `Notícia de ${cat} angolano.`;
    enriched.push(art);
  }
  // Mais recentes primeiro
  enriched.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
  return enriched;
}

// ---------- Main ----------
async function run() {
  const start = Date.now();
  console.log('🚀 GIBÉLÉ News Fetcher iniciado em', new Date().toISOString());

  // Carrega dados antigos (preserva caso falha de uma categoria)
  let existing = {};
  if (fs.existsSync(DATA_FILE)) {
    try { existing = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); } catch (_) {}
  }

  const result = { ...existing };
  for (const [cat, conf] of Object.entries(CATEGORIES)) {
    try {
      const items = await fetchCategory(cat, conf);
      if (items.length) result[cat] = items;
      else console.warn(`[FETCH] ${cat} sem itens novos — mantendo cache`);
    } catch (e) {
      console.error(`[FETCH] Erro em ${cat}:`, e.message);
    }
  }

  result._updatedAt = new Date().toISOString();
  fs.writeFileSync(DATA_FILE, JSON.stringify(result, null, 2));
  const dur = ((Date.now() - start) / 1000).toFixed(1);
  console.log(`\n✅ Concluído em ${dur}s — ${DATA_FILE}`);
  Object.keys(CATEGORIES).forEach(c => {
    console.log(`   ${c}: ${(result[c] || []).length} artigos`);
  });
  return result;
}

if (require.main === module) {
  run().catch(err => { console.error('Erro fatal:', err); process.exit(1); });
}

module.exports = { run, fetchCategory, CATEGORIES };
