/**
 * =================================================================
 * 🎬 CineMatch - Ponto de Entrada da Aplicação
 * =================================================================
 *
 * Inicializa todos os componentes do padrão MVC:
 * - Services: MovieService, UserService, RatingService, WatchHistoryService
 * - Views: LoginView, RecommendationView
 * - Controllers: UserController, MovieController, WorkerController
 * - Event Bus: Comunicação desacoplada entre componentes
 * - Web Worker: TensorFlow.js para recomendações ML
 */

import { UserService } from './service/UserService.js';
import { MovieService } from './service/MovieService.js';
import { RatingService } from './service/RatingService.js';
import { WatchHistoryService } from './service/WatchHistoryService.js';

import { LoginView } from './view/LoginView.js';
import { RecommendationView } from './view/RecommendationView.js';

import { UserController } from './controller/UserController.js';
import { MovieController } from './controller/MovieController.js';
import { WorkerController } from './controller/WorkerController.js';

import Events from './events/events.js';

// ============================================================
// Instanciar Services
// ============================================================
const userService = new UserService();
const movieService = new MovieService();
const ratingService = new RatingService();
const watchHistoryService = new WatchHistoryService();

// ============================================================
// Instanciar Views
// ============================================================
const loginView = new LoginView();
const recView = new RecommendationView();

// ============================================================
// Web Worker TensorFlow.js
// ============================================================
const mlWorker = new Worker('/src/workers/modelTrainingWorker.js', { type: 'module' });
const workerCtrl = WorkerController.init({ worker: mlWorker, events: Events });

// ============================================================
// Controllers
// ============================================================
const userController = UserController.init({ loginView, userService, events: Events });

let movieController = null;
let allMovies = [];
let currentUser = null;

// ============================================================
// Fluxo: Quando o usuário faz login
// ============================================================
Events.onUserLoggedIn(async (user) => {
    currentUser = user;
    console.log('Usuário logado:', user.name);

    // Carregar gêneros para o filtro
    const genres = await movieService.getGenres();

    // Carregar dados do usuário
    const userRatings = await ratingService.getUserRatings(user.id);
    const userHistory = await watchHistoryService.getHistory(user.id);

    // Configurar view de recomendações
    recView.setUserData(userRatings, userHistory);
    recView.setCallbacks({
        onMovieClick: async (movie) => {
            // Se recebeu só o ID, buscar dados completos
            if (!movie.title) {
                movie = await movieService.getMovieById(movie.id);
            }
            recView.showMovieDetail(movie);
        },
        onRateMovie: async (movieId, rating) => {
            await ratingService.addRating(user.id, movieId, rating);
            Events.dispatchRatingAdded({ movieId, rating });
        },
        onWatchMovie: async (movieId) => {
            const result = await watchHistoryService.toggleHistory(user.id, movieId);
            Events.dispatchWatchAdded({ movieId, action: result.action });
        },
        onLogout: async () => {
            await userService.logout();
            Events.dispatchUserLoggedOut();
        },
        onSearch: async (query) => {
            const filtered = await movieService.getMovies({ search: query });
            recView.renderMovieRows(filtered, movieService.groupByGenre(filtered));
        },
        onFilter: async (filters) => {
            const filtered = await movieService.getMovies(filters);
            recView.renderMovieRows(filtered, movieService.groupByGenre(filtered));
        }
    });

    // Renderizar layout principal
    recView.renderLayout(user, genres);

    // Carregar e exibir filmes
    allMovies = await movieService.getMovies();
    recView.renderMovieRows(allMovies, movieService.groupByGenre(allMovies));

    // Renderizar histórico
    recView.renderHistory(userHistory);

    // Iniciar treinamento do modelo TF.js
    recView.showTrainingProgress(1);
    const allUsers = await userService.getAllUsersData();
    workerCtrl.triggerTrain(allUsers);
});

// ============================================================
// Fluxo: Quando o modelo termina de treinar
// ============================================================
Events.onTrainingComplete(async () => {
    console.log('✅ Modelo treinado! Gerando recomendações...');
    recView.showTrainingProgress(100);

    if (currentUser) {
        // Obter dados completos do usuário para recomendação
        const userData = await userService.getUserData(currentUser.id);
        Events.dispatchRecommend(userData);
    }
});

// ============================================================
// Fluxo: Progresso do treinamento
// ============================================================
Events.onProgressUpdate((progress) => {
    recView.showTrainingProgress(progress.progress || 0);
});

// ============================================================
// Fluxo: Recomendações prontas
// ============================================================
Events.onRecommendationsReady((data) => {
    console.log('📊 Recomendações recebidas:', data.recommendations?.length);
    if (data.recommendations) {
        recView.renderRecommendations(data.recommendations);
    }
});

// ============================================================
// Fluxo: Após avaliar um filme, retreinar se necessário
// ============================================================
Events.onRatingAdded(async (data) => {
    console.log('⭐ Avaliação adicionada:', data);
    // Atualizar ratings locais
    if (currentUser) {
        const updatedRatings = await ratingService.getUserRatings(currentUser.id);
        const history = await watchHistoryService.getHistory(currentUser.id);
        recView.setUserData(updatedRatings, history);
    }
});

// ============================================================
// Fluxo: Após assistir um filme
// ============================================================
Events.onWatchAdded(async (data) => {
    console.log(`📺 Filme ${data.action === 'added' ? 'adicionado ao' : 'removido do'} histórico:`, data);
    if (currentUser) {
        const history = await watchHistoryService.getHistory(currentUser.id);
        const ratings = await ratingService.getUserRatings(currentUser.id);
        recView.setUserData(ratings, history);
        recView.renderHistory(history);

        // Re-renderizar cards de filmes para atualizar badge "Visto"
        if (allMovies.length > 0) {
            recView.renderMovieRows(allMovies, movieService.groupByGenre(allMovies));
        }
    }
});

// ============================================================
// Fluxo: Logout
// ============================================================
Events.onUserLoggedOut(() => {
    currentUser = null;
    loginView.render();
});

// ============================================================
// Inicialização: Verificar sessão existente ou mostrar login
// ============================================================
async function init() {
    const hasSession = await userController.checkExistingSession();
    if (!hasSession) {
        loginView.render();
    }
}

init();
