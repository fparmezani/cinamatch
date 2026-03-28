/**
 * RecommendationView - Página principal de recomendações estilo Netflix
 * Hero banner, linhas de filmes por gênero, seção "Para Você"
 */
import { View } from './View.js';

export class RecommendationView extends View {
    #userRatings = [];
    #watchHistory = [];
    #onMovieClick = null;
    #onRateMovie = null;
    #onWatchMovie = null;
    #onLogout = null;
    #onSearch = null;
    #onFilter = null;

    constructor() {
        super();
    }

    setCallbacks({ onMovieClick, onRateMovie, onWatchMovie, onLogout, onSearch, onFilter }) {
        this.#onMovieClick = onMovieClick;
        this.#onRateMovie = onRateMovie;
        this.#onWatchMovie = onWatchMovie;
        this.#onLogout = onLogout;
        this.#onSearch = onSearch;
        this.#onFilter = onFilter;
    }

    setUserData(ratings, history) {
        this.#userRatings = ratings || [];
        this.#watchHistory = history || [];
    }

    renderLayout(user, genres) {
        const app = document.getElementById('app');
        app.innerHTML = `
        <div class="main-page">
            <!-- Navbar -->
            <nav class="navbar">
                <div class="nav-left">
                    <h1 class="logo">🎬 CineMatch</h1>
                    <a href="#" class="nav-link active" data-section="home">Início</a>
                    <a href="#" class="nav-link" data-section="history">Meu Histórico</a>
                </div>
                <div class="nav-right">
                    <div class="search-container">
                        <input type="text" id="searchInput" placeholder="Buscar filmes..." class="search-input">
                    </div>
                    <div class="filter-container">
                        <select id="genreFilter" class="genre-filter">
                            <option value="">Todos os Gêneros</option>
                            ${genres.map(g => `<option value="${g}">${g}</option>`).join('')}
                        </select>
                    </div>
                    <div class="user-menu">
                        <span class="user-name">👤 ${user.name}</span>
                        <button id="logoutBtn" class="btn-logout">Sair</button>
                    </div>
                </div>
            </nav>

            <!-- Training Progress -->
            <div id="trainingBar" class="training-bar" style="display:none;">
                <div class="training-text">🧠 Treinando modelo de recomendação...</div>
                <div class="progress-bar"><div id="progressFill" class="progress-fill"></div></div>
            </div>

            <!-- Main Content -->
            <div id="mainContent" class="main-content">
                <!-- Hero Banner -->
                <div id="heroBanner" class="hero-banner">
                    <div class="hero-overlay"></div>
                    <div class="hero-content">
                        <h2 class="hero-title">Carregando...</h2>
                        <p class="hero-synopsis"></p>
                        <div class="hero-actions">
                            <button class="btn-watch hero-watch">▶ Assistir</button>
                            <button class="btn-info hero-info">ℹ Mais Informações</button>
                        </div>
                    </div>
                </div>

                <!-- Personalized Recommendations -->
                <div id="recommendationsSection" class="movie-section" style="display:none;">
                    <h3 class="section-title">⭐ Recomendado Para Você</h3>
                    <div class="movie-row" id="recommendedRow"></div>
                </div>

                <!-- Movie Rows by Genre -->
                <div id="movieRows"></div>

                <!-- History Section (hidden by default) -->
                <div id="historySection" class="movie-section" style="display:none;">
                    <h3 class="section-title">📺 Meu Histórico</h3>
                    <div class="movie-row" id="historyRow"></div>
                </div>
            </div>

            <!-- Movie Detail Modal -->
            <div id="movieModal" class="movie-modal" style="display:none;">
                <div class="modal-content">
                    <button class="modal-close" id="modalClose">&times;</button>
                    <div class="modal-body" id="modalBody"></div>
                </div>
            </div>
        </div>
        `;

        this.setupEventListeners();
    }

    setupEventListeners() {
        // Logout
        document.getElementById('logoutBtn')?.addEventListener('click', () => {
            if (this.#onLogout) this.#onLogout();
        });

        // Search
        let searchTimeout;
        document.getElementById('searchInput')?.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                if (this.#onSearch) this.#onSearch(e.target.value);
            }, 300);
        });

        // Genre filter
        document.getElementById('genreFilter')?.addEventListener('change', (e) => {
            if (this.#onFilter) this.#onFilter({ genre: e.target.value });
        });

        // Modal close
        document.getElementById('modalClose')?.addEventListener('click', () => {
            document.getElementById('movieModal').style.display = 'none';
        });

        document.getElementById('movieModal')?.addEventListener('click', (e) => {
            if (e.target.id === 'movieModal') {
                document.getElementById('movieModal').style.display = 'none';
            }
        });

        // Nav links
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
                link.classList.add('active');
                const section = link.dataset.section;
                if (section === 'history') {
                    document.getElementById('heroBanner').style.display = 'none';
                    document.getElementById('recommendationsSection').style.display = 'none';
                    document.getElementById('movieRows').style.display = 'none';
                    document.getElementById('historySection').style.display = 'block';
                } else {
                    document.getElementById('heroBanner').style.display = 'block';
                    document.getElementById('recommendationsSection').style.display = '';
                    document.getElementById('movieRows').style.display = 'block';
                    document.getElementById('historySection').style.display = 'none';
                }
            });
        });
    }

    // Criar card de filme HTML
    createMovieCard(movie) {
        const userRating = this.#userRatings.find(r => r.movieId === movie.id);
        const watched = this.#watchHistory.some(h => h.movieId === movie.id);
        const stars = this.renderStars(movie.id, userRating?.rating || 0);

        return `
        <div class="movie-card" data-movie-id="${movie.id}">
            <div class="card-poster">
                <img src="${movie.poster}" alt="${movie.title}" loading="lazy"
                     onerror="this.src='/public/images/placeholder.svg'">
                ${watched ? '<div class="watched-badge">✓ Visto</div>' : ''}
                <div class="card-overlay">
                    <button class="btn-card-play" data-action="watch" data-id="${movie.id}">▶</button>
                    <button class="btn-card-info" data-action="info" data-id="${movie.id}">ℹ</button>
                </div>
            </div>
            <div class="card-info">
                <h4 class="card-title">${movie.title}</h4>
                <div class="card-meta">
                    <span class="card-year">${movie.year}</span>
                    <span class="card-rating">⭐ ${movie.rating?.toFixed(1) || 'N/A'}</span>
                </div>
                <div class="card-stars" data-movie-id="${movie.id}">${stars}</div>
            </div>
        </div>
        `;
    }

    // Renderizar estrelas de avaliação
    renderStars(movieId, currentRating) {
        let html = '';
        for (let i = 1; i <= 5; i++) {
            const filled = i <= currentRating ? 'filled' : '';
            html += `<span class="star ${filled}" data-action="rate" data-id="${movieId}" data-rating="${i}">★</span>`;
        }
        return html;
    }

    // Renderizar linhas de filmes por gênero
    renderMovieRows(movies, groupedMovies) {
        const container = document.getElementById('movieRows');
        if (!container) return;

        // Set hero banner com filme popular aleatório
        const topMovies = movies.filter(m => m.rating >= 8.0);
        if (topMovies.length > 0) {
            const hero = topMovies[Math.floor(Math.random() * topMovies.length)];
            this.setHeroBanner(hero);
        }

        let html = '';
        for (const [genre, genreMovies] of Object.entries(groupedMovies)) {
            html += `
            <div class="movie-section">
                <h3 class="section-title">${genre}</h3>
                <div class="movie-row">
                    ${genreMovies.map(m => this.createMovieCard(m)).join('')}
                </div>
            </div>
            `;
        }
        container.innerHTML = html;
        this.attachCardListeners();
    }

    // Renderizar recomendações personalizadas
    renderRecommendations(recommendations) {
        const section = document.getElementById('recommendationsSection');
        const row = document.getElementById('recommendedRow');
        if (!section || !row) return;

        // Filtrar filmes já assistidos e pegar top 20
        const watchedIds = new Set(this.#watchHistory.map(h => h.movieId));
        const filtered = recommendations.filter(r => !watchedIds.has(r.id)).slice(0, 20);

        if (filtered.length === 0) {
            section.style.display = 'none';
            return;
        }

        row.innerHTML = filtered.map(m => this.createMovieCard(m)).join('');
        section.style.display = 'block';
        this.attachCardListeners();
    }

    // Renderizar histórico
    renderHistory(history) {
        const row = document.getElementById('historyRow');
        if (!row) return;

        if (history.length === 0) {
            row.innerHTML = '<p class="empty-message">Você ainda não assistiu nenhum filme.</p>';
            return;
        }

        row.innerHTML = history.map(h => `
            <div class="movie-card" data-movie-id="${h.movieId}">
                <div class="card-poster">
                    <img src="${h.poster}" alt="${h.title}" loading="lazy"
                         onerror="this.src='/public/images/placeholder.svg'">
                    <div class="card-overlay">
                        <button class="btn-card-info" data-action="info" data-id="${h.movieId}">ℹ</button>
                    </div>
                </div>
                <div class="card-info">
                    <h4 class="card-title">${h.title}</h4>
                    <div class="card-meta">
                        <span class="card-year">${h.year || ''}</span>
                        <span class="card-genre">${h.genre || ''}</span>
                    </div>
                </div>
            </div>
        `).join('');
        this.attachCardListeners();
    }

    setHeroBanner(movie) {
        const banner = document.getElementById('heroBanner');
        if (!banner) return;

        banner.style.backgroundImage = `url(${movie.poster})`;
        banner.querySelector('.hero-title').textContent = movie.title;
        banner.querySelector('.hero-synopsis').textContent = movie.synopsis || '';

        const watchBtn = banner.querySelector('.hero-watch');
        const infoBtn = banner.querySelector('.hero-info');

        watchBtn.onclick = () => { if (this.#onWatchMovie) this.#onWatchMovie(movie.id); };
        infoBtn.onclick = () => { if (this.#onMovieClick) this.#onMovieClick(movie); };
    }

    // Mostrar modal de detalhes do filme
    showMovieDetail(movie) {
        const modal = document.getElementById('movieModal');
        const body = document.getElementById('modalBody');
        if (!modal || !body) return;

        const userRating = this.#userRatings.find(r => r.movieId === movie.id);
        const watched = this.#watchHistory.some(h => h.movieId === movie.id);
        const stars = this.renderStars(movie.id, userRating?.rating || 0);

        body.innerHTML = `
        <div class="modal-poster">
            <img src="${movie.poster}" alt="${movie.title}"
                 onerror="this.src='/public/images/placeholder.svg'">
        </div>
        <div class="modal-info">
            <h2>${movie.title}</h2>
            <div class="modal-meta">
                <span class="meta-year">${movie.year}</span>
                <span class="meta-genre">${movie.genre}</span>
                <span class="meta-rating">⭐ ${movie.rating?.toFixed(1) || 'N/A'}</span>
            </div>
            <p class="modal-synopsis">${movie.synopsis || 'Sem sinopse disponível.'}</p>
            <div class="modal-details">
                <p><strong>Diretor:</strong> ${movie.director || 'N/A'}</p>
                <p><strong>Elenco:</strong> ${(movie.cast || []).join(', ') || 'N/A'}</p>
            </div>
            <div class="modal-actions">
                <button class="btn-watch" data-action="watch" data-id="${movie.id}">
                    ${watched ? '✓ Assistido' : '▶ Assistir'}
                </button>
                <div class="modal-rating">
                    <span>Sua avaliação:</span>
                    <div class="card-stars modal-stars" data-movie-id="${movie.id}">${stars}</div>
                </div>
            </div>
        </div>
        `;

        modal.style.display = 'flex';
        this.attachCardListeners();
    }

    // Atualizar barra de progresso do treinamento
    showTrainingProgress(progress) {
        const bar = document.getElementById('trainingBar');
        const fill = document.getElementById('progressFill');
        if (!bar || !fill) return;

        if (progress >= 100) {
            bar.style.display = 'none';
        } else {
            bar.style.display = 'flex';
            fill.style.width = `${progress}%`;
        }
    }

    // Attach event listeners em todos os cards
    attachCardListeners() {
        // Click em cards
        document.querySelectorAll('[data-action="info"]').forEach(btn => {
            btn.onclick = (e) => {
                e.stopPropagation();
                const movieId = parseInt(btn.dataset.id);
                if (this.#onMovieClick) this.#onMovieClick({ id: movieId });
            };
        });

        // Watch buttons — toggle entre assistido e não assistido
        document.querySelectorAll('[data-action="watch"]').forEach(btn => {
            const movieId = parseInt(btn.dataset.id);
            const isWatched = this.#watchHistory.some(h => h.movieId === movieId);

            // Definir estado visual inicial correto
            if (isWatched) {
                btn.textContent = '✓ Assistido';
                btn.classList.add('watched');
            } else {
                // Só altera se for botão do modal (texto longo) vs card (ícone ▶)
                if (!btn.classList.contains('btn-card-play')) {
                    btn.textContent = '▶ Assistir';
                    btn.classList.remove('watched');
                }
            }

            btn.onclick = async (e) => {
                e.stopPropagation();
                if (this.#onWatchMovie) {
                    await this.#onWatchMovie(movieId);
                }
                // O estado será atualizado pelo evento onWatchAdded que re-renderiza
            };
        });

        // Star ratings
        document.querySelectorAll('.star[data-action="rate"]').forEach(star => {
            star.onclick = (e) => {
                e.stopPropagation();
                const movieId = parseInt(star.dataset.id);
                const rating = parseInt(star.dataset.rating);
                if (this.#onRateMovie) this.#onRateMovie(movieId, rating);

                // Update visual das estrelas
                document.querySelectorAll(`.card-stars[data-movie-id="${movieId}"] .star`).forEach(s => {
                    s.classList.toggle('filled', parseInt(s.dataset.rating) <= rating);
                });
            };

            // Hover effect
            star.onmouseenter = () => {
                const movieId = star.dataset.id;
                const rating = parseInt(star.dataset.rating);
                const container = star.closest('.card-stars');
                if (container) {
                    container.querySelectorAll('.star').forEach(s => {
                        s.classList.toggle('hover', parseInt(s.dataset.rating) <= rating);
                    });
                }
            };
            star.onmouseleave = () => {
                const container = star.closest('.card-stars');
                if (container) {
                    container.querySelectorAll('.star').forEach(s => s.classList.remove('hover'));
                }
            };
        });
    }
}
