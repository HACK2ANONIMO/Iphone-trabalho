# GIBÉLÉ NEWS - Sistema de Carregamento de Notícias

## 📰 O Que Foi Implementado

Um sistema completo que **busca notícias de desporto angolano da internet, baixa imagens localmente e as armazena por categoria**.

### ✨ Funcionalidades

- **Busca Automática de Notícias**: Script que busca notícias de desporto angolano
- **Armazenamento Local**: Notícias e imagens salvas localmente em `news-data.json` e `img/news/`
- **Organização por Categoria**:
  - 🏀 **Futebol** → `index.html`
  - 🏀 **Basquetebol** → `basquetebol.html`
  - 🎯 **Andebol** → `andebol.html`
  - 💨 **Atletismo** → `atletismo.html`
- **API Local**: Rotas para servir notícias por categoria
- **Cache Inteligente**: Armazena notícias no `localStorage` do navegador
- **Infinite Scroll**: Carregamento automático ao fazer scroll
- **Integração Completa**: Todas as interatividades funcionam com notícias dinâmicas

---

## 🚀 Como Usar

### **1. Instalação de Dependências**
```bash
npm install
```

### **2. Buscar Notícias da Internet**
```bash
npm run fetch-news
```

Ou diretamente:
```bash
node news-fetcher.js
```

**O que acontece:**
- ✅ Busca notícias de desporto angolano (com fallback para dados padrão)
- ✅ Baixa imagens e salva em `img/news/`
- ✅ Armazena tudo em `news-data.json`
- ✅ Organiza por categoria (futebol, basquetebol, andebol, atletismo)

### **3. Iniciar o Servidor**
```bash
npm start
```

Ou com um comando que faz tudo:
```bash
npm run dev
```

Servidor rodará em: **http://localhost:3000**

---

## 📁 Estrutura de Arquivos Criados

```
project/
├── news-fetcher.js           ← Script para buscar notícias
├── news-data.json            ← Notícias armazenadas (GERADO)
├── server.js                 ← Servidor com rotas de API
├── img/
│   └── news/                 ← Imagens baixadas (CRIADO AUTOMATICAMENTE)
└── package.json              ← Dependências atualizado
```

---

## 🔌 API Local

### Obter Notícias por Categoria
```
GET /api/news/:category
```

**Exemplos:**
- `http://localhost:3000/api/news/futebol`
- `http://localhost:3000/api/news/basquetebol`
- `http://localhost:3000/api/news/andebol`
- `http://localhost:3000/api/news/atletismo`

### Obter Todas as Notícias
```
GET /api/news
```

**Resposta:**
```json
{
  "futebol": [...],
  "basquetebol": [...],
  "andebol": [...],
  "atletismo": [...]
}
```

---

## 🎯 Como Integrar Notícias Reais

O script `news-fetcher.js` tenta buscar de **APIs públicas** (NewsAPI). Para usar notícias reais:

### **Opção 1: NewsAPI (Recomendado)**
1. Registre-se em https://newsapi.org/ (conta gratuita)
2. Copie sua API Key
3. Abra `news-fetcher.js` e atualize:
```javascript
newsapi: {
    url: 'https://newsapi.org/v2/everything',
    key: 'COLE-SUA-API-KEY-AQUI'  // ← Substitua
}
```
4. Execute: `npm run fetch-news`

### **Opção 2: RSS Feeds**
Pode-se adicionar feeds RSS de portais de notícias angolanos (a implementação atual suporta mock data que imita dados reais)

---

## 📊 Fluxo de Dados

```
┌─────────────────────┐
│  news-fetcher.js    │ ← Busca notícias (NewsAPI ou fallback)
└──────────┬──────────┘
           │
           ↓
┌─────────────────────┐
│  img/news/          │ ← Baixa e salva imagens
└─────────────────────┘
           │
           ↓
┌─────────────────────┐
│ news-data.json      │ ← Armazena notícias localmente
└──────────┬──────────┘
           │
           ↓
┌─────────────────────┐
│   /api/news/:cat    │ ← Servidor Express serve as notícias
└──────────┬──────────┘
           │
           ↓
┌─────────────────────┐
│  script.js (client) │ ← Frontend carrega automaticamente
└──────────┬──────────┘
           │
           ↓
┌─────────────────────┐
│ Página (HTML)       │ ← Exibe notícias dinâmicas
└─────────────────────┘
```

---

## 🔄 Atualizar Notícias Regularmente

Para atualizar as notícias periodicamente:

### **Windows (Task Scheduler)**
1. Abra "Agendador de Tarefas"
2. Crie tarefa que execute: `npm run fetch-news`
3. Configure para rodar diariamente

### **Linux/Mac (Cron)**
```bash
# Rodar todo dia às 6h da manhã
0 6 * * * cd /caminho/projeto && npm run fetch-news
```

### **Docker (Opcional)**
```dockerfile
FROM node:18
WORKDIR /app
COPY . .
RUN npm install
CMD ["npm", "run", "dev"]
```

---

## 🐛 Troubleshooting

### "Arquivo news-data.json não encontrado"
- Execute: `npm run fetch-news`

### "Notícias não carregam"
1. Verifique se servidor está rodando: `npm start`
2. Abra console do navegador (F12) e verifique erros
3. Verifique `/api/news/futebol` no navegador

### "Imagens não carregam"
- Certifique-se que `img/news/` existe
- Execute: `npm run fetch-news` novamente

### "NewsAPI não funciona"
- O script usa **dados fallback** automáticamente
- Você ainda verá notícias realistas (apenas não tão atualizadas)
- Para notícias reais, adicione sua API Key do NewsAPI

---

## 📝 Notas Importantes

- ✅ Notícias são organizadas **por categoria** em páginas diferentes
- ✅ Imagens são **baixadas e armazenadas localmente** para não depender de URLs externas
- ✅ Sistema é **offline-ready** com cache no `localStorage`
- ✅ Infinite scroll funciona automaticamente ao fazer scroll
- ✅ Todas interatividades (bookmark, share, expansão) funcionam com notícias dinâmicas
- ✅ Mobile-friendly e responsivo

---

## 🎉 Pronto!

Agora seu site carrega notícias de desporto angolano **automaticamente** e **localmente**!

```bash
npm run dev
```

Visite: **http://localhost:3000**
