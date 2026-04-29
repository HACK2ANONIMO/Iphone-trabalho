const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const newsFetcher = require('./news-fetcher');

const app = express();

app.use(cors());
app.use(express.urlencoded({ extended: true }));
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Retorna uma Date limite subtraindo meses do momento atual
function thresholdDateMonths(months) {
    const now = new Date();
    const thr = new Date(now.getTime());
    thr.setMonth(thr.getMonth() - months);
    return thr;
}
const PORT = process.env.PORT || 3000;

// ⚠️ IMPORTANTE: Rotas de API ANTES do middleware static
// Senão, ele tentará servir como arquivo estático

// Rota para servir notícias por categoria
app.get('/api/news/:category', (req, res) => {
    const category = req.params.category;
    const newsDataFile = path.join(__dirname, 'news-data.json');
    
    console.log(`[API] GET /api/news/${category}`);
    
    try {
        if (fs.existsSync(newsDataFile)) {
            const newsData = JSON.parse(fs.readFileSync(newsDataFile, 'utf8'));
            if (newsData[category]) {
                const threshold = thresholdDateMonths(7);
                const filtered = newsData[category].filter(item => {
                    if (!item.publishedAt) return false;
                    const d = new Date(item.publishedAt);
                    return !isNaN(d) && d >= threshold;
                });
                console.log(`[API] Retornando ${filtered.length} notícias de ${category} (filtradas por 7 meses)`);
                res.json(filtered);
            } else {
                console.warn(`[API] Categoria ${category} não encontrada`);
                res.status(404).json({ error: 'Categoria não encontrada', available: Object.keys(newsData) });
            }
        } else {
            console.error('[API] news-data.json não existe');
            res.status(404).json({ error: 'Arquivo de notícias não encontrado. Execute: node news-fetcher.js' });
        }
    } catch (error) {
        console.error('[API] Erro:', error.message);
        res.status(500).json({ error: error.message });
    }
});

// Static HTML pages are served directly via express.static below

// Rota para servir todas as notícias
app.get('/api/news', (req, res) => {
    const newsDataFile = path.join(__dirname, 'news-data.json');
    
    console.log('[API] GET /api/news (todas)');
    
    try {
        if (fs.existsSync(newsDataFile)) {
            const newsData = JSON.parse(fs.readFileSync(newsDataFile, 'utf8'));
            const threshold = thresholdDateMonths(7);
            const filteredAll = {};
            Object.keys(newsData).forEach(cat => {
                filteredAll[cat] = (newsData[cat] || []).filter(item => {
                    if (!item.publishedAt) return false;
                    const d = new Date(item.publishedAt);
                    return !isNaN(d) && d >= threshold;
                });
            });
            console.log('[API] Retornando todas as notícias (filtradas por 7 meses)');
            res.json(filteredAll);
        } else {
            console.error('[API] news-data.json não existe');
            res.status(404).json({ error: 'Arquivo de notícias não encontrado. Execute: node news-fetcher.js' });
        }
    } catch (error) {
        console.error('[API] Erro:', error.message);
        res.status(500).json({ error: error.message });
    }
});

// AGORA sim, middleware estático (depois das rotas de API)
app.use(express.static(__dirname));

// Refresh manual de notícias
app.post('/api/refresh', async (req, res) => {
  try {
    console.log('[REFRESH] Disparado manualmente');
    const data = await newsFetcher.run();
    res.json({ ok: true, updatedAt: data._updatedAt, counts: Object.fromEntries(
      Object.keys(data).filter(k => !k.startsWith('_')).map(k => [k, (data[k]||[]).length])
    )});
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// Auto-refresh: ao arrancar (se faltar ou estiver velho) + a cada 6h
const SIX_HOURS = 6 * 60 * 60 * 1000;
function shouldRefreshOnBoot() {
  if (!fs.existsSync(path.join(__dirname, 'news-data.json'))) return true;
  try {
    const stat = fs.statSync(path.join(__dirname, 'news-data.json'));
    return (Date.now() - stat.mtimeMs) > SIX_HOURS;
  } catch (_) { return true; }
}
function scheduleNewsRefresh() {
  if (shouldRefreshOnBoot()) {
    console.log('[NEWS] Disparando fetch inicial em segundo plano…');
    newsFetcher.run().catch(e => console.error('[NEWS] erro inicial:', e.message));
  } else {
    console.log('[NEWS] Cache recente — fetch inicial dispensado');
  }
  setInterval(() => {
    console.log('[NEWS] Refresh periódico (6h)…');
    newsFetcher.run().catch(e => console.error('[NEWS] erro periódico:', e.message));
  }, SIX_HOURS);
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🚀 Servidor rodando em http://localhost:${PORT}`);
  console.log(`📍 API: /api/news/:category  •  POST /api/refresh para forçar atualização\n`);
  scheduleNewsRefresh();
});

