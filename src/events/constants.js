/**
 * Constantes de eventos do sistema
 * Padrão Event Bus para comunicação entre componentes
 */
export const events = {
    // Autenticação
    userLoggedIn: 'user:logged-in',
    userLoggedOut: 'user:logged-out',

    // Filmes
    moviesLoaded: 'movies:loaded',
    movieSelected: 'movie:selected',
    movieDetailClosed: 'movie:detail-closed',

    // Avaliações
    ratingAdded: 'rating:added',
    ratingsUpdated: 'ratings:updated',

    // Histórico
    watchAdded: 'watch:added',
    historyUpdated: 'history:updated',

    // Modelo TF.js
    modelTrain: 'training:train',
    trainingComplete: 'training:complete',
    modelProgressUpdate: 'model:progress-update',
    recommendationsReady: 'recommendations:ready',
    recommend: 'recommend',

    // Busca e Filtros
    searchUpdated: 'search:updated',
    filterUpdated: 'filter:updated',
};

export const workerEvents = {
    trainingComplete: 'training:complete',
    trainModel: 'train:model',
    recommend: 'recommend',
    trainingLog: 'training:log',
    progressUpdate: 'progress:update',
};
