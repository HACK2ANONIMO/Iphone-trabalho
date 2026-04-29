document.addEventListener('DOMContentLoaded', () => {
    // ============================================================
    // ATUALIZAR DATA AUTOMATICAMENTE
    // ============================================================
    // Função para formatar a data em português
    function formatarDataPT(data) {
        const meses = [
            'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
            'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
        ];
        
        const dia = data.getDate().toString().padStart(2, '0');
        const mes = meses[data.getMonth()];
        const ano = data.getFullYear();
        
        return `Luanda, Angola | ${dia} de ${mes} de ${ano}`;
    }
    
    // Atualizar todos os elementos com a classe 'header-date'
    const elementosData = document.querySelectorAll('.header-date');
    const dataAtual = new Date();
    const dataFormatada = formatarDataPT(dataAtual);
    
    elementosData.forEach(elemento => {
        elemento.textContent = dataFormatada;
    });
    
    // Atualizar a cada meia-noite (para sincronizar com mudança de dia)
    function atualizarDataMeiaNoite() {
        const agora = new Date();
        const proximaDataMeia = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + 1);
        const timeAteMeiaNoite = proximaDataMeia - agora;
        
        setTimeout(() => {
            const novaData = new Date();
            const novaDataFormatada = formatarDataPT(novaData);
            elementosData.forEach(elemento => {
                elemento.textContent = novaDataFormatada;
            });
            atualizarDataMeiaNoite(); // Recursivo para atualizar todos os dias
        }, timeAteMeiaNoite);
    }
    
    atualizarDataMeiaNoite();
    
    // ============================================================
    // RESTO DO CÓDIGO
    // ============================================================
    // Cache de elementos frequentemente usados
    const cards = document.querySelectorAll('.news-card');
    const body = document.body;
    
    // 1. Efeito de Carregamento Suave (Fade-in)
    // Adiciona uma classe ao body para controlar a entrada
    body.style.opacity = '0';
    body.style.transition = 'opacity 0.8s ease-in-out';
    setTimeout(() => {
        body.style.opacity = '1';
        // Após o fade-in, remover a transition e o opacity inline
        // para que o body deixe de ser stacking context (importante
        // para o card expandido em position:fixed ficar visível).
        setTimeout(() => {
            body.style.opacity = '';
            body.style.transition = '';
        }, 900);
    }, 100);

    // 2. Criação do Overlay para Visualização de Notícias
    let overlay = document.querySelector('.overlay-fundo');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'overlay-fundo';
        body.appendChild(overlay);
    }

    // 3. Sistema de Pesquisa Avançado (Debounced)
    const searchInput = document.querySelector('.search-input');
    if (searchInput) {
        let searchTimeout;
        searchInput.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                const term = e.target.value.toLowerCase().trim();
                
                cards.forEach(card => {
                    const title = card.querySelector('.news-card-title')?.textContent.toLowerCase() || "";
                    const excerpt = card.querySelector('.news-card-excerpt')?.textContent.toLowerCase() || "";
                    
                    if (title.includes(term) || excerpt.includes(term)) {
                        card.style.display = 'flex';
                        // Adiciona pequena animação ao reaparecer
                        card.animate([
                            { opacity: 0, transform: 'scale(0.95)' },
                            { opacity: 1, transform: 'scale(1)' }
                        ], { duration: 300, easing: 'ease-out' });
                    } else {
                        card.style.display = 'none';
                    }
                });
            }, 300); // 300ms delay para performance
        });
    }

    // 4. Interatividade dos Cartões de Notícias
    cards.forEach(card => {
        // Garantir que cada card tenha um botão de fechar para o modo expandido
        if (!card.querySelector('.btn-fechar-card')) {
            const btnFechar = document.createElement('button');
            btnFechar.className = 'btn-fechar-card';
            btnFechar.innerHTML = '×';
            btnFechar.setAttribute('aria-label', 'Fechar notícia');
            card.insertBefore(btnFechar, card.firstChild);
            
            btnFechar.addEventListener('click', (e) => {
                e.stopPropagation();
                fecharCard(card);
            });
        }

        // Evento de clique no card para expansão
        card.addEventListener('click', (e) => {
            // Não expandir se clicar em links internos ou no botão fechar
            if (e.target.closest('a') || e.target.closest('.btn-fechar-card')) return;

            const isExpanded = card.classList.contains('is-expanded');
            if (!isExpanded) {
                expandirCard(card);
            }
        });
    });

    // removed automatic remote news loader (fetch/news) per configuration

    // Fechar card ao clicar no overlay
    overlay.addEventListener('click', () => {
        const expandedCard = document.querySelector('.news-card.is-expanded');
        if (expandedCard) {
            // Reaproveita a lógica genérica (restaura placeholder)
            fecharCard(expandedCard);
            // Caso o card seja um dinâmico (data-expanded), também limpa
            expandedCard.setAttribute && expandedCard.setAttribute('data-expanded', 'false');
        }
    });
    // Esc fecha card expandido
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            const ec = document.querySelector('.news-card.is-expanded');
            if (ec) {
                fecharCard(ec);
                ec.setAttribute && ec.setAttribute('data-expanded', 'false');
            }
        }
    });

    // Funções de Expansão com controle de Scroll
    // Portal: ao expandir, mover o card para o body (escapa qualquer
    // ancestral com transform/overflow que estraga o position:fixed).
    function expandirCard(card) {
        if (card.classList.contains('is-expanded')) return;
        // Guardar referência da posição original para restaurar depois
        const placeholder = document.createElement('div');
        placeholder.style.display = 'none';
        placeholder._originalCard = card;
        card.parentNode.insertBefore(placeholder, card);
        card._placeholder = placeholder;

        // Limpar quaisquer transforms inline (tilt, hover) que iam estragar
        // o posicionamento fullscreen (top:0, left:0, width/height 100%).
        card.style.transform = 'none';
        card.style.transition = 'none';
        card.classList.remove('tilt');
        card.setAttribute('data-expanded', 'true');
        card.classList.add('is-expanded');
        document.body.appendChild(card);
        overlay.classList.add('active');
        body.style.overflow = 'hidden';
        // Garantir que o conteúdo expandido começa do topo (e não a meio)
        card.scrollTop = 0;

        // Fade-in simples — não traduzimos porque o card é fullscreen.
        card.animate(
            [{ opacity: 0 }, { opacity: 1 }],
            { duration: 250, easing: 'ease-out' }
        );
    }

    function fecharCard(card) {
        card.classList.remove('is-expanded');
        card.setAttribute('data-expanded', 'false');
        overlay.classList.remove('active');
        body.style.overflow = '';
        // Limpar inline styles aplicados em expandirCard
        card.style.transform = '';
        card.style.transition = '';
        // Restaurar para a posição original
        const placeholder = card._placeholder;
        if (placeholder && placeholder.parentNode) {
            placeholder.parentNode.insertBefore(card, placeholder);
            placeholder.remove();
            card._placeholder = null;
        }
    }

    // 5. Efeito de Scroll no Header (Troca de background)
    const header = document.querySelector('.site-header');
    if (header) {
        window.addEventListener('scroll', () => {
            if (window.scrollY > 50) {
                header.classList.add('header--scrolled');
            } else {
                header.classList.remove('header--scrolled');
            }
        });
    }

    // 6. Newsletter - Feedback Visual Melhorado
    const newsletterForm = document.querySelector('.newsletter-form');
    if (newsletterForm) {
        newsletterForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = newsletterForm.querySelector('button');
            const originalText = btn.textContent;
            
            // Simulação de envio
            btn.disabled = true;
            btn.textContent = 'Enviando...';
            
            await new Promise(r => setTimeout(r, 1500));
            
            btn.style.backgroundColor = '#4CAF50';
            btn.textContent = 'Inscrito com Sucesso!';
            
            // Guardar subscrição no localStorage
            localStorage.setItem('gibeleNewsSubscribed', 'true');
            
            // Notificação nativa se disponível
            if ("Notification" in window) {
                if (Notification.permission === "granted") {
                    new Notification("Gibélé News", { 
                        body: "Obrigado! Você agora receberá alertas das últimas notícias.",
                        icon: 'img/logo.png' 
                    });
                } else if (Notification.permission !== "denied") {
                    Notification.requestPermission();
                }
            }
            
            setTimeout(() => {
                btn.disabled = false;
                btn.style.backgroundColor = '';
                btn.textContent = originalText;
                newsletterForm.reset();
            }, 3000);
        });
    }

    // 7. Sistema de Opinião com Requirimento de Subscrição
    const addOpinionBtn = document.querySelector('.btn-add-opinion');
    const opinionModal = document.querySelector('.opinion-modal');
    const closeModalBtn = document.querySelector('.modal-close');
    const opinionForm = document.querySelector('.opinion-form');
    
    if (addOpinionBtn) {
        addOpinionBtn.addEventListener('click', () => {
            const isSubscribed = localStorage.getItem('gibeleNewsSubscribed') === 'true';
            
            if (!isSubscribed) {
                alert('Para adicionar uma opinião, primeiro deve subscrever-se à newsletter!\nScroll até à secção de Newsletter e preencha com o seu email.');
                document.querySelector('.newsletter-section')?.scrollIntoView({ behavior: 'smooth' });
                return;
            }
            
            opinionModal.classList.add('active');
        });
    }
    
    if (closeModalBtn) {
        closeModalBtn.addEventListener('click', () => {
            opinionModal.classList.remove('active');
        });
    }
    
    if (opinionModal) {
        opinionModal.addEventListener('click', (e) => {
            if (e.target === opinionModal) {
                opinionModal.classList.remove('active');
            }
        });
    }
    
    if (opinionForm) {
        opinionForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const nome = document.querySelector('#opinion-name').value;
            const cargo = document.querySelector('#opinion-role').value;
            const titulo = document.querySelector('#opinion-title').value;
            const texto = document.querySelector('#opinion-text').value;
            
            if (!nome || !cargo || !titulo || !texto) {
                alert('Por favor, preencha todos os campos!');
                return;
            }
            
            // Simular envio
            const btn = opinionForm.querySelector('button[type="submit"]');
            const originalText = btn.textContent;
            btn.disabled = true;
            btn.textContent = 'Enviando...';
            
            await new Promise(r => setTimeout(r, 1500));
            
            // Criar novo card de opinião
            const iniciais = nome.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
            const novoCard = document.createElement('article');
            novoCard.className = 'opinion-card';
            novoCard.innerHTML = `
                <div class="opinion-card-header">
                    <div class="opinion-avatar">${iniciais}</div>
                    <div>
                        <p class="opinion-author-name">${nome}</p>
                        <p class="opinion-author-role">${cargo}</p>
                    </div>
                </div>
                <h3 class="opinion-title font-display">
                    <a href="#">${titulo}</a>
                </h3>
                <p class="opinion-excerpt">${texto}</p>
                <a href="#" class="opinion-read-more">Ler Mais</a>
            `;
            
            // Adicionar no início da grid
            const opinionGrid = document.querySelector('.opinion-grid');
            opinionGrid.insertBefore(novoCard, opinionGrid.firstChild);
            
            btn.style.backgroundColor = '#4CAF50';
            btn.textContent = 'Opinião Adicionada!';
            
            setTimeout(() => {
                btn.disabled = false;
                btn.style.backgroundColor = '';
                btn.textContent = originalText;
                opinionForm.reset();
                opinionModal.classList.remove('active');
            }, 2000);
        });
    }

    // 8. Data Dinâmica em tempo real
    const dateElements = document.querySelectorAll('.header-top-bar span');
    if (dateElements.length > 0) {
        const updateDate = () => {
            const agora = new Date();
            const opcoes = { 
                day: 'numeric', 
                month: 'long', 
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            };
            const dataFormatada = agora.toLocaleDateString('pt-PT', opcoes);
            dateElements[0].textContent = `Luanda, Angola | ${dataFormatada}`;
        };
        updateDate();
        setInterval(updateDate, 60000); // Atualiza a cada minuto
    }

        // === Funcionalidades Adicionais: bookmarks, share, back-to-top, leitura ===
        (function initEnhancements(){
            // Lazy-load images
            document.querySelectorAll('img').forEach(img => {
                if (!img.getAttribute('loading')) img.setAttribute('loading','lazy');
            });

            // Ensure each card has an id for linking
            const allCards = Array.from(document.querySelectorAll('.news-card, .opinion-card'));
            allCards.forEach((card, idx) => {
                if (!card.id) card.id = `card-${idx}`;
            });

            // Reading mode toggle in header
            const headerMain = document.querySelector('.header-main');
            if (headerMain) {
                const btn = document.createElement('button');
                btn.className = 'btn-readmode';
                btn.type = 'button';
                btn.title = 'Modo de Leitura (aumentar legibilidade)';
                btn.textContent = 'A+' ;
                headerMain.appendChild(btn);

                const applyReadMode = (on) => {
                    document.body.classList.toggle('read-mode', !!on);
                    localStorage.setItem('gibeleReadMode', !!on);
                };

                // Restore preference
                const saved = localStorage.getItem('gibeleReadMode') === 'true';
                applyReadMode(saved);

                btn.addEventListener('click', () => {
                    const on = document.body.classList.toggle('read-mode');
                    localStorage.setItem('gibeleReadMode', on);
                });
            }

            // Create toolbar for cards (bookmark + share)
            const bookmarksKey = 'gibeleBookmarks';
            const getBookmarks = () => JSON.parse(localStorage.getItem(bookmarksKey) || '[]');
            const saveBookmarks = (list) => localStorage.setItem(bookmarksKey, JSON.stringify(list));

            function renderReadingList(){
                const list = getBookmarks();
                const panel = document.querySelector('.reading-list');
                if (!panel) return;
                const container = panel.querySelector('.reading-list-items');
                container.innerHTML = '';
                if (list.length === 0) {
                    container.innerHTML = '<p class="muted">Nenhum artigo salvo.</p>';
                    return;
                }
                list.forEach(item => {
                    const el = document.createElement('div');
                    el.className = 'reading-item';
                    el.innerHTML = `<a href="#${item.id}" class="reading-item-link">${item.title}</a><button class="reading-item-remove" data-id="${item.id}" aria-label="Remover">×</button>`;
                    container.appendChild(el);
                });
            }

            // Create reading-list panel
            if (!document.querySelector('.reading-list')){
                const panel = document.createElement('aside');
                panel.className = 'reading-list';
                panel.innerHTML = `<div class="reading-list-inner"><h4>Lista de Leitura</h4><div class="reading-list-items"></div><div class="reading-list-actions"><button class="reading-list-clear">Limpar</button><button class="reading-list-close">Fechar</button></div></div>`;
                document.body.appendChild(panel);

                panel.querySelector('.reading-list-close').addEventListener('click', () => panel.classList.remove('open'));
                panel.querySelector('.reading-list-clear').addEventListener('click', () => { saveBookmarks([]); renderReadingList(); });
                panel.addEventListener('click', (e) => { if (e.target === panel) panel.classList.remove('open'); });
            }

            // Insert toolbar into each news card
            allCards.forEach(card => {
                if (card.querySelector('.card-toolbar')) return;
                const toolbar = document.createElement('div');
                toolbar.className = 'card-toolbar';
                toolbar.innerHTML = `<button class="btn-bookmark" title="Salvar artigo">☆</button><button class="btn-share" title="Copiar link">🔗</button>`;
                card.appendChild(toolbar);

                const btnBookmark = toolbar.querySelector('.btn-bookmark');
                const btnShare = toolbar.querySelector('.btn-share');

                const updateBookmarkState = () => {
                    const list = getBookmarks();
                    const exists = list.find(i => i.id === card.id);
                    btnBookmark.classList.toggle('bookmarked', !!exists);
                    btnBookmark.textContent = exists ? '★' : '☆';
                };

                updateBookmarkState();

                btnBookmark.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const list = getBookmarks();
                    const idx = list.findIndex(i => i.id === card.id);
                    if (idx === -1){
                        const title = card.querySelector('.news-card-title')?.textContent.trim() || card.querySelector('.opinion-title')?.textContent.trim() || 'Sem título';
                        const excerpt = card.querySelector('.news-card-excerpt')?.textContent.trim() || card.querySelector('.opinion-excerpt')?.textContent.trim() || '';
                        list.unshift({ id: card.id, title, excerpt });
                    } else {
                        list.splice(idx,1);
                    }
                    saveBookmarks(list);
                    updateBookmarkState();
                    renderReadingList();
                    document.querySelector('.reading-list')?.classList.add('open');
                });

                btnShare.addEventListener('click', async (e) => {
                    e.stopPropagation();
                    const url = `${location.origin}${location.pathname}#${card.id}`;
                    try{
                        await navigator.clipboard.writeText(url);
                        showToast('Link copiado para a área de transferência');
                    } catch (err){
                        showToast('Não foi possível copiar o link');
                    }
                });
            });

            // Render reading list initially
            renderReadingList();

            // Delegate remove buttons
            document.body.addEventListener('click', (e) => {
                if (e.target.classList.contains('reading-item-remove')){
                    const id = e.target.getAttribute('data-id');
                    const list = getBookmarks().filter(i => i.id !== id);
                    saveBookmarks(list);
                    renderReadingList();
                }
                if (e.target.classList.contains('reading-item-link')){
                    // close panel when navigating
                    document.querySelector('.reading-list')?.classList.remove('open');
                }
            });

            // Back to top button
            if (!document.querySelector('.back-to-top')){
                const b = document.createElement('button');
                b.className = 'back-to-top';
                b.title = 'Voltar ao topo';
                b.textContent = '↑';
                document.body.appendChild(b);
                b.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
                window.addEventListener('scroll', () => { b.classList.toggle('visible', window.scrollY > 300); });
            }

            // Simple toast helper
            function showToast(msg){
                let toast = document.querySelector('.site-toast');
                if (!toast){
                    toast = document.createElement('div');
                    toast.className = 'site-toast';
                    document.body.appendChild(toast);
                }
                toast.textContent = msg;
                toast.classList.add('show');
                setTimeout(() => toast.classList.remove('show'), 2500);
            }

            // Keyboard shortcuts: '/' focus search, 'r' open reading list, Esc close overlays
            document.addEventListener('keydown', (e) => {
                const active = document.activeElement;
                if (e.key === '/') {
                    const s = document.querySelector('.search-input');
                    if (s) {
                        e.preventDefault();
                        s.focus();
                        s.select && s.select();
                    }
                }
                if (e.key === 'r' || (e.key === 'R')) {
                    const panel = document.querySelector('.reading-list');
                    if (panel) panel.classList.toggle('open');
                }
                if (e.key === 'Escape') {
                    // close opinion modal
                    document.querySelector('.opinion-modal')?.classList.remove('active');
                    // close reading list
                    document.querySelector('.reading-list')?.classList.remove('open');
                    // close expanded card
                    const expanded = document.querySelector('.news-card.is-expanded');
                    if (expanded) fecharCard(expanded);
                }
                // F2 toggles read-mode
                if (e.key === 'F2') {
                    e.preventDefault();
                    const on = document.body.classList.toggle('read-mode');
                    localStorage.setItem('gibeleReadMode', on);
                    const btn = document.querySelector('.btn-readmode');
                    if (btn) btn.classList.toggle('active', on);
                    if (on) showToast('Modo de leitura ativado (F2)'); else showToast('Modo de leitura desativado');
                }
            });

            // Reveal on scroll using IntersectionObserver
            const revealObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('show');
                        revealObserver.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.12 });

            document.querySelectorAll('.news-card, .opinion-card, .category-card').forEach(el => {
                el.classList.add('reveal');
                revealObserver.observe(el);
            });

            // Parallax effect for hero image
            const heroImg = document.querySelector('.hero-main-image img');
            if (heroImg) {
                window.addEventListener('scroll', () => {
                    const rect = heroImg.getBoundingClientRect();
                    const winH = window.innerHeight;
                    // compute progress of image inside viewport
                    const progress = Math.min(Math.max((winH - rect.top) / (winH + rect.height), 0), 1);
                    const translate = (progress - 0.5) * 8; // -4px .. 4px
                    heroImg.style.transform = `translateY(${translate}px) scale(1.02)`;
                }, { passive: true });
            }

            // Tilt effect on cards (mouse move)
            const tiltElements = document.querySelectorAll('.news-card, .opinion-card');
            tiltElements.forEach(el => {
                    el.addEventListener('mousemove', (ev) => {
                        // don't apply tilt while the card is expanded (avoids transform conflicts)
                        if (el.classList.contains('is-expanded')) return;
                        const r = el.getBoundingClientRect();
                        const px = (ev.clientX - r.left) / r.width;
                        const py = (ev.clientY - r.top) / r.height;
                        const rotY = (px - 0.5) * 8; // -4deg..4deg
                        const rotX = (0.5 - py) * 6;
                        el.style.transform = `perspective(800px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateZ(0)`;
                        el.classList.add('tilt');
                    });
                    el.addEventListener('mouseleave', () => {
                        // always clear transform on leave
                        el.style.transform = '';
                        el.classList.remove('tilt');
                    });
            });

        })();

        // === INFINITE SCROLL & AUTO-LOAD CONTENT FROM SERVER ===
        console.log('[INIT-SCROLL] Iniciando função initInfiniteScroll...');
        
        (function initInfiniteScroll(){
            console.log('[INIT-SCROLL] Função declarada, começando setup...');
            
            let isLoading = false;
            let loadedCategories = {};
            let newsPage = {}; // Controlar paginação por categoria
            const itemsPerPage = 4; // 4 notícias por "página"
            
            // Detectar categoria da página atual
            function getCurrentPageCategory() {
                const url = window.location.pathname;
                if (url.includes('basquetebol')) return 'basquetebol';
                if (url.includes('andebol')) return 'andebol';
                if (url.includes('atletismo')) return 'atletismo';
                if (url.includes('sobre')) return null; // Não carrega automático em sobre
                return 'futebol'; // Index e padrão
            }

            const currentCategory = getCurrentPageCategory();
            if (currentCategory) {
                newsPage[currentCategory] = 0; // Iniciar paginação
            }
            
            console.log(`[INIT-SCROLL] Categoria: ${currentCategory}`);
            console.log(`[INIT-SCROLL] URL: ${window.location.pathname}`);

            // Função para criar um card de notícia dinamicamente
            function createNewsCard(article) {
                const categoryMap = {
                    'futebol': 'Futebol',
                    'basquetebol': 'Basquetebol',
                    'atletismo': 'Atletismo',
                    'andebol': 'Andebol',
                    'desporto': 'Desporto',
                };

                const category = article.category || 'Desporto';
                const categoryName = typeof category === 'string' ? category : (categoryMap[category.toLowerCase()] || category);
                const badgeClass = ['futebol', 'palancas'].some(x => category.toLowerCase().includes(x)) ? 'badge--primary' : 'badge--secondary';
                
                // Formatar data
                let dateStr = 'Hoje';
                if (article.publishedAt) {
                    try {
                        const date = new Date(article.publishedAt);
                        dateStr = date.toLocaleDateString('pt-PT');
                    } catch (e) {
                        dateStr = new Date().toLocaleDateString('pt-PT');
                    }
                }

                const card = document.createElement('article');
                card.className = 'news-card';
                card.setAttribute('data-expanded', 'false');

                card.innerHTML = `
                    <div class="news-card-image">
                        <img src="${article.image || 'img/placeholder.png'}" alt="${article.title}" loading="lazy">
                        <div class="news-card-badge">
                            <span class="badge ${badgeClass}">${categoryName}</span>
                        </div>
                    </div>
                    <div class="news-card-body">
                        <h3 class="news-card-title font-display">
                            <a href="${article.url || '#'}">${article.title}</a>
                        </h3>
                        <p class="news-card-excerpt">
                            ${article.description || article.content || 'Saiba mais sobre esta notícia interessante do desporto angolano.'}
                        </p>
                        <div class="news-card-details">
                            <p>${article.content || article.description || 'Notícia do desporto angolano.'}</p>
                        </div>
                        <div class="news-card-meta">
                            <span>${article.author || 'Redação'}</span>
                            <span aria-hidden="true">|</span>
                            <time datetime="${article.publishedAt || new Date().toISOString()}">${dateStr}</time>
                        </div>
                    </div>
                `;

                // Aplicar interatividades ao novo card
                const btnFechar = document.createElement('button');
                btnFechar.className = 'btn-fechar-card';
                btnFechar.innerHTML = '×';
                btnFechar.setAttribute('aria-label', 'Fechar notícia');
                card.insertBefore(btnFechar, card.firstChild);

                btnFechar.addEventListener('click', (e) => {
                    e.stopPropagation();
                    fecharCard(card);
                    card.setAttribute('data-expanded', 'false');
                });

                card.addEventListener('click', (e) => {
                    if (e.target.closest('a') || e.target.closest('.btn-fechar-card')) return;
                    if (e.target.closest('.card-toolbar')) return;
                    if (!card.classList.contains('is-expanded')) {
                        expandirCard(card);
                        card.setAttribute('data-expanded', 'true');
                    }
                });

                // Adicionar ao toolbar (bookmark + share)
                const toolbar = document.createElement('div');
                toolbar.className = 'card-toolbar';
                toolbar.innerHTML = `<button class="btn-bookmark" title="Salvar artigo">☆</button><button class="btn-share" title="Copiar link">🔗</button>`;
                card.appendChild(toolbar);

                // Aplicar tilt effect
                card.addEventListener('mousemove', (ev) => {
                    if (card.getAttribute('data-expanded') === 'true') return;
                    const r = card.getBoundingClientRect();
                    const px = (ev.clientX - r.left) / r.width;
                    const py = (ev.clientY - r.top) / r.height;
                    const rotY = (px - 0.5) * 8;
                    const rotX = (0.5 - py) * 6;
                    card.style.transform = `perspective(800px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateZ(0)`;
                    card.classList.add('tilt');
                });

                card.addEventListener('mouseleave', () => {
                    card.style.transform = '';
                    card.classList.remove('tilt');
                });

                return card;
            }

            // Função para carregar notícias do servidor
            async function loadNewsFromServer(category) {
                if (!category) return [];
                
                console.log(`[API] Buscando notícias de ${category}...`);
                
                try {
                    const response = await fetch(`/api/news/${category}`);
                    console.log(`[API] Status: ${response.status}`);
                    
                    if (!response.ok) throw new Error(`HTTP ${response.status}`);
                    
                    const news = await response.json();
                    console.log(`[API] News recebido:`, news);
                    
                    // Armazenar em cache
                    localStorage.setItem(`gibele-news-${category}`, JSON.stringify({
                        data: news,
                        timestamp: Date.now()
                    }));
                    
                    return news;
                } catch (error) {
                    console.log(`[API] Erro: ${error.message}, tentando cache...`);
                    
                    // Tentar cache
                    const cached = localStorage.getItem(`gibele-news-${category}`);
                    if (cached) {
                        try {
                            const cachedData = JSON.parse(cached).data;
                            console.log(`[API] Usando dados em cache para ${category}`);
                            return cachedData;
                        } catch (e) {
                            console.error('[API] Erro ao parsear cache:', e);
                        }
                    }
                    
                    console.error(`[API] Erro ao carregar notícias de ${category}:`, error);
                    return [];
                }
            }

            // Função para carregar e inserir notícias (com paginação)
            async function loadMoreNews() {
                console.log('[NEWS] ===== loadMoreNews chamado =====');
                console.log(`[NEWS] isLoading=${isLoading}, currentCategory=${currentCategory}`);
                console.log(`[NEWS] newsPage=`, newsPage);
                
                if (isLoading) {
                    console.warn('[NEWS] Já está carregando');
                    return;
                }
                if (!currentCategory) {
                    console.warn('[NEWS] Sem categoria');
                    return;
                }
                
                // Garantir que newsPage[currentCategory] existe
                if (newsPage[currentCategory] === undefined) {
                    newsPage[currentCategory] = 0;
                    console.log(`[NEWS] Inicializando newsPage[${currentCategory}] = 0`);
                }
                
                isLoading = true;

                try {
                    // Carregar dados da categoria se não estiver em cache
                    if (!loadedCategories[currentCategory]) {
                        console.log(`[NEWS] Buscando ${currentCategory} do servidor...`);
                        const articles = await loadNewsFromServer(currentCategory);
                        loadedCategories[currentCategory] = articles;
                        console.log(`[NEWS] Recebido ${articles.length} artigos`);
                    }

                    const allArticles = loadedCategories[currentCategory] || [];
                    console.log(`[NEWS] Total de artigos em cache: ${allArticles.length}`);

                    // Obter grid (a marcada pelo setup, ou a primeira)
                    let newsGrid = document.getElementById('dynamic-news-grid')
                                || document.querySelector('.news-grid');
                    console.log(`[NEWS] newsGrid encontrado: ${!!newsGrid}`);
                    
                    if (!newsGrid) {
                        isLoading = false;
                        return;
                    }

                    // Calcular quais artigos adicionar
                    const startIdx = newsPage[currentCategory] * itemsPerPage;
                    const endIdx = startIdx + itemsPerPage;
                    const articlesToAdd = allArticles.slice(startIdx, endIdx);
                    
                    console.log(`[NEWS] Slicing de ${startIdx} a ${endIdx}: ${articlesToAdd.length} artigos`);

                    if (articlesToAdd.length === 0) {
                        console.log('[NEWS] Nenhum artigo para adicionar (fim da lista)');
                        isLoading = false;
                        return;
                    }

                    // Adicionar cards
                    articlesToAdd.forEach((article, i) => {
                        console.log(`[NEWS] Criando card ${i+1}: ${article.title.substring(0, 40)}`);
                        console.log(`[NEWS] article.image = ${article.image}, article.url = ${article.url}`);
                        const card = createNewsCard(article);
                        newsGrid.appendChild(card);
                    });

                    // Incrementar página
                    newsPage[currentCategory]++;
                    console.log(`[NEWS] newsPage[${currentCategory}] agora é ${newsPage[currentCategory]}`);

                    // Aplicar interatividades
                    updateBookmarkFeature();
                    updateShareFeature();

                    isLoading = false;
                    console.log('[NEWS] ===== loadMoreNews completo =====');

                } catch (error) {
                    console.error('[NEWS] Erro:', error);
                    isLoading = false;
                }
            }

            // Função para atualizar feature de bookmarks
            function updateBookmarkFeature() {
                const bookmarksKey = 'gibeleBookmarks';
                const getBookmarks = () => JSON.parse(localStorage.getItem(bookmarksKey) || '[]');
                const saveBookmarks = (list) => localStorage.setItem(bookmarksKey, JSON.stringify(list));

                document.querySelectorAll('.btn-bookmark:not([data-initialized])').forEach(btn => {
                    btn.setAttribute('data-initialized', 'true');
                    const card = btn.closest('.news-card');

                    const updateBookmarkState = () => {
                        const list = getBookmarks();
                        const exists = list.find(i => i.id === card.id);
                        btn.classList.toggle('bookmarked', !!exists);
                        btn.textContent = exists ? '★' : '☆';
                    };

                    updateBookmarkState();

                    btn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        const list = getBookmarks();
                        const idx = list.findIndex(i => i.id === card.id);
                        if (idx === -1) {
                            const title = card.querySelector('.news-card-title')?.textContent.trim() || 'Sem título';
                            const excerpt = card.querySelector('.news-card-excerpt')?.textContent.trim() || '';
                            list.unshift({ id: card.id, title, excerpt });
                        } else {
                            list.splice(idx, 1);
                        }
                        saveBookmarks(list);
                        updateBookmarkState();
                        
                        // Atualizar lista de leitura
                        const panel = document.querySelector('.reading-list');
                        if (panel) {
                            const container = panel.querySelector('.reading-list-items');
                            container.innerHTML = '';
                            list.forEach(item => {
                                const el = document.createElement('div');
                                el.className = 'reading-item';
                                el.innerHTML = `<a href="#${item.id}" class="reading-item-link">${item.title}</a><button class="reading-item-remove" data-id="${item.id}" aria-label="Remover">×</button>`;
                                container.appendChild(el);
                            });
                            if (list.length === 0) container.innerHTML = '<p class="muted">Nenhum artigo salvo.</p>';
                            panel.classList.add('open');
                        }
                    });
                });
            }

            // Função para atualizar feature de share
            function updateShareFeature() {
                document.querySelectorAll('.btn-share:not([data-initialized])').forEach(btn => {
                    btn.setAttribute('data-initialized', 'true');
                    const card = btn.closest('.news-card');

                    btn.addEventListener('click', async (e) => {
                        e.stopPropagation();
                        const url = `${location.origin}${location.pathname}#${card.id}`;
                        try {
                            await navigator.clipboard.writeText(url);
                            showToast('Link copiado para a área de transferência');
                        } catch (err) {
                            showToast('Não foi possível copiar o link');
                        }
                    });
                });
            }

            // Toast helper
            function showToast(msg) {
                let toast = document.querySelector('.site-toast');
                if (!toast) {
                    toast = document.createElement('div');
                    toast.className = 'site-toast';
                    document.body.appendChild(toast);
                }
                toast.textContent = msg;
                toast.classList.add('show');
                setTimeout(() => toast.classList.remove('show'), 2500);
            }

            // Criar e posicionar botão "Mais Notícias"
            function createLoadMoreButton() {
                const btnContainer = document.createElement('div');
                btnContainer.id = 'load-more-container';
                btnContainer.style.cssText = `
                    display: flex;
                    justify-content: center;
                    padding: 40px 20px;
                    margin-top: 40px;
                `;

                const btn = document.createElement('button');
                btn.id = 'btn-load-more-news';
                btn.className = 'btn-load-more';
                btn.textContent = 'Mais Notícias';
                btn.style.cssText = `
                    padding: 14px 40px;
                    font-size: 16px;
                    font-weight: 600;
                    background: linear-gradient(135deg, #e74c3c 0%, #c0392b 100%);
                    color: white;
                    border: none;
                    border-radius: 8px;
                    cursor: pointer;
                    transition: all 0.3s ease;
                    box-shadow: 0 4px 15px rgba(231, 76, 60, 0.3);
                    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                `;

                btnContainer.appendChild(btn);

                // Evento de clique
                btn.addEventListener('click', async (e) => {
                    e.preventDefault();
                    btn.disabled = true;
                    const originalText = btn.textContent;
                    btn.textContent = '⏳ Carregando...';
                    
                    await loadMoreNews();
                    
                    btn.disabled = false;
                    btn.textContent = originalText;
                });

                // Hover effects
                btn.addEventListener('mouseenter', () => {
                    btn.style.transform = 'translateY(-2px)';
                    btn.style.boxShadow = '0 6px 20px rgba(231, 76, 60, 0.4)';
                });

                btn.addEventListener('mouseleave', () => {
                    btn.style.transform = 'translateY(0)';
                    btn.style.boxShadow = '0 4px 15px rgba(231, 76, 60, 0.3)';
                });

                return btnContainer;
            }

            // Adicionar botão ao DOM
            // Estratégia:
            //   • Se existir um contentor explícito #load-more-target, usa esse.
            //   • Senão, descobre a secção "Últimas notícias" (a que tem
            //     id ou aria-label correspondente) ou usa a ÚLTIMA .news-section.
            let btnContainer = document.getElementById('load-more-container');
            const explicitTarget = document.getElementById('load-more-target');
            let targetSection = null;
            if (explicitTarget) {
                targetSection = explicitTarget;
            } else {
                const sections = document.querySelectorAll('.news-section');
                // Procurar pela secção "Últimas notícias" pelo aria-label/título
                for (const s of sections) {
                    const lbl = (s.getAttribute('aria-label') || '').toLowerCase();
                    const title = (s.querySelector('.section-title')?.textContent || '').toLowerCase();
                    if (lbl.includes('últim') || lbl.includes('ultim') ||
                        title.includes('últim') || title.includes('ultim')) {
                        targetSection = s;
                        break;
                    }
                }
                // Fallback: usa a última news-section da página
                if (!targetSection && sections.length) {
                    targetSection = sections[sections.length - 1];
                }
            }

            if (targetSection && !btnContainer) {
                console.log('[BUTTON] Criando botão "Mais Notícias" em', targetSection);
                const container = createLoadMoreButton();
                targetSection.appendChild(container);
                // Memoriza a grid alvo neste contentor
                container.dataset.targetGrid = '';
                const tgtGrid = targetSection.querySelector('.news-grid');
                if (tgtGrid && !tgtGrid.id) tgtGrid.id = 'dynamic-news-grid';
            } else if (!targetSection) {
                console.warn('[BUTTON] news-section não encontrada');
            } else {
                console.log('[BUTTON] Botão já existe');
            }

            // Carregar notícias inicialmente
            console.log('[LOAD] === INICIANDO CARREGAMENTO ===');
            console.log('[LOAD] currentCategory:', currentCategory);
            console.log('[LOAD] newsPage:', newsPage);
            
            // Notícias dinâmicas só são carregadas quando o utilizador
            // clicar no botão "Mais Notícias".
        })();

        // DEBUG: Teste direto após carregamento
        setTimeout(() => {
            console.log('[DEBUG] === VERIFICAÇÃO FINAL ===');
            const grid = document.querySelector('.news-grid');
            const cards = grid ? grid.querySelectorAll('.news-card') : [];
            console.log(`[DEBUG] news-grid encontrado: ${!!grid}`);
            console.log(`[DEBUG] cards dinâmicos: ${cards.length}`);
            
            if (cards.length === 0) {
                console.error('[DEBUG] Nenhum card foi criado!');
                console.log('[DEBUG] Tentando carregar manualmente...');
                
                // Teste de fetch direto
                fetch('/api/news/futebol')
                    .then(r => r.json())
                    .then(data => {
                        console.log('[DEBUG] API respondeu com:', data.length, 'artigos');
                        console.log('[DEBUG] Primeiro artigo:', data[0]);
                    })
                    .catch(e => console.error('[DEBUG] Erro de fetch:', e));
            }
        }, 3000);

    });
