/**
 * Sistema de Event Bus usando CustomEvents do DOM
 * Permite comunicação desacoplada entre componentes (MVC)
 */
import { events } from './constants.js';

export default class Events {

    // --- Autenticação ---
    static onUserLoggedIn(cb) { document.addEventListener(events.userLoggedIn, e => cb(e.detail)); }
    static dispatchUserLoggedIn(data) { document.dispatchEvent(new CustomEvent(events.userLoggedIn, { detail: data })); }

    static onUserLoggedOut(cb) { document.addEventListener(events.userLoggedOut, e => cb(e.detail)); }
    static dispatchUserLoggedOut() { document.dispatchEvent(new CustomEvent(events.userLoggedOut)); }

    // --- Filmes ---
    static onMoviesLoaded(cb) { document.addEventListener(events.moviesLoaded, e => cb(e.detail)); }
    static dispatchMoviesLoaded(data) { document.dispatchEvent(new CustomEvent(events.moviesLoaded, { detail: data })); }

    static onMovieSelected(cb) { document.addEventListener(events.movieSelected, e => cb(e.detail)); }
    static dispatchMovieSelected(data) { document.dispatchEvent(new CustomEvent(events.movieSelected, { detail: data })); }

    static onMovieDetailClosed(cb) { document.addEventListener(events.movieDetailClosed, e => cb(e.detail)); }
    static dispatchMovieDetailClosed() { document.dispatchEvent(new CustomEvent(events.movieDetailClosed)); }

    // --- Avaliações ---
    static onRatingAdded(cb) { document.addEventListener(events.ratingAdded, e => cb(e.detail)); }
    static dispatchRatingAdded(data) { document.dispatchEvent(new CustomEvent(events.ratingAdded, { detail: data })); }

    static onRatingsUpdated(cb) { document.addEventListener(events.ratingsUpdated, e => cb(e.detail)); }
    static dispatchRatingsUpdated(data) { document.dispatchEvent(new CustomEvent(events.ratingsUpdated, { detail: data })); }

    // --- Histórico ---
    static onWatchAdded(cb) { document.addEventListener(events.watchAdded, e => cb(e.detail)); }
    static dispatchWatchAdded(data) { document.dispatchEvent(new CustomEvent(events.watchAdded, { detail: data })); }

    static onHistoryUpdated(cb) { document.addEventListener(events.historyUpdated, e => cb(e.detail)); }
    static dispatchHistoryUpdated(data) { document.dispatchEvent(new CustomEvent(events.historyUpdated, { detail: data })); }

    // --- TF.js Modelo ---
    static onTrainModel(cb) { document.addEventListener(events.modelTrain, e => cb(e.detail)); }
    static dispatchTrainModel(data) { document.dispatchEvent(new CustomEvent(events.modelTrain, { detail: data })); }

    static onTrainingComplete(cb) { document.addEventListener(events.trainingComplete, e => cb(e.detail)); }
    static dispatchTrainingComplete(data) { document.dispatchEvent(new CustomEvent(events.trainingComplete, { detail: data })); }

    static onProgressUpdate(cb) { document.addEventListener(events.modelProgressUpdate, e => cb(e.detail)); }
    static dispatchProgressUpdate(data) { document.dispatchEvent(new CustomEvent(events.modelProgressUpdate, { detail: data })); }

    static onRecommendationsReady(cb) { document.addEventListener(events.recommendationsReady, e => cb(e.detail)); }
    static dispatchRecommendationsReady(data) { document.dispatchEvent(new CustomEvent(events.recommendationsReady, { detail: data })); }

    static onRecommend(cb) { document.addEventListener(events.recommend, e => cb(e.detail)); }
    static dispatchRecommend(data) { document.dispatchEvent(new CustomEvent(events.recommend, { detail: data })); }

    // --- Busca e Filtros ---
    static onSearchUpdated(cb) { document.addEventListener(events.searchUpdated, e => cb(e.detail)); }
    static dispatchSearchUpdated(data) { document.dispatchEvent(new CustomEvent(events.searchUpdated, { detail: data })); }

    static onFilterUpdated(cb) { document.addEventListener(events.filterUpdated, e => cb(e.detail)); }
    static dispatchFilterUpdated(data) { document.dispatchEvent(new CustomEvent(events.filterUpdated, { detail: data })); }
}
