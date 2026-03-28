/**
 * =================================================================
 * 🧠 Web Worker: Motor de Recomendação de Filmes com TensorFlow.js
 * =================================================================
 *
 * Adaptado do projeto de referência de e-commerce para filmes.
 *
 * Feature Engineering para Filmes:
 * - Gênero (peso 0.5): One-hot encoding dos gêneros
 * - Década/Ano (peso 0.2): Normalizado entre min/max anos
 * - Rating IMDB (peso 0.2): Normalizado entre 0-10
 * - Idade do Usuário (peso 0.1): Normalizado entre min/max idades
 *
 * Arquitetura do Modelo:
 * - Rede neural sequencial: 128 → 64 → 32 → 1
 * - Ativação: ReLU nas camadas ocultas, Sigmoid na saída
 * - Otimizador: Adam (lr=0.01)
 * - Loss: Binary Crossentropy (classificação: viu/não viu)
 *
 * Cold Start:
 * - Usuários sem histórico recebem vetor neutro
 * - Recomendações baseadas em popularidade geral para novos usuários
 */

import 'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js';
import { workerEvents } from '../events/constants.js';

let _globalCtx = {};
let _model = null;

// Pesos das features para a recomendação
const WEIGHTS = {
    genre: 0.5,   // Gênero é o fator mais importante
    year: 0.2,    // Época/década do filme
    rating: 0.2,  // Nota IMDB do filme
    age: 0.1,     // Idade do usuário (perfil demográfico)
};

// 10 gêneros do sistema
const GENRES = [
    'Ação', 'Drama', 'Comédia', 'Terror', 'Ficção Científica',
    'Romance', 'Suspense/Thriller', 'Animação', 'Documentário', 'Super-Heróis'
];

// 🔢 Normalizar valor contínuo para intervalo 0-1
const normalize = (value, min, max) => (value - min) / ((max - min) || 1);

/**
 * Cria o contexto de treinamento com metadados dos filmes e usuários
 * Calcula índices, limites min/max e média de idade por filme
 */
function makeContext(movies, users) {
    const ages = users.map(u => u.age);
    const years = movies.map(m => m.year);
    const ratings = movies.map(m => m.rating || 5);

    const minAge = Math.min(...ages);
    const maxAge = Math.max(...ages);
    const minYear = Math.min(...years);
    const maxYear = Math.max(...years);
    const minRating = Math.min(...ratings);
    const maxRating = Math.max(...ratings);

    // Índice de gêneros para one-hot encoding
    const genreIndex = Object.fromEntries(
        GENRES.map((g, i) => [g, i])
    );

    // Calcular média de idade dos usuários que assistiram cada filme
    // (ajuda o modelo a aprender perfis demográficos)
    const midAge = (minAge + maxAge) / 2;
    const ageSums = {};
    const ageCounts = {};

    users.forEach(user => {
        if (user.watchHistory) {
            user.watchHistory.forEach(w => {
                const movieId = w.movieId;
                ageSums[movieId] = (ageSums[movieId] || 0) + user.age;
                ageCounts[movieId] = (ageCounts[movieId] || 0) + 1;
            });
        }
    });

    const movieAvgAgeNorm = Object.fromEntries(
        movies.map(movie => {
            const avg = ageCounts[movie.id]
                ? ageSums[movie.id] / ageCounts[movie.id]
                : midAge;
            return [movie.id, normalize(avg, minAge, maxAge)];
        })
    );

    return {
        movies,
        users,
        genreIndex,
        movieAvgAgeNorm,
        minAge, maxAge,
        minYear, maxYear,
        minRating, maxRating,
        numGenres: GENRES.length,
        // Dimensão total: rating_norm + year_norm + age_norm + genres_one_hot
        dimensions: 3 + GENRES.length
    };
}

/**
 * One-hot encoding ponderado por peso
 * Exemplo: gênero "Ação" (índice 0) com peso 0.5 → [0.5, 0, 0, 0, ...]
 */
const oneHotWeighted = (index, length, weight) =>
    tf.oneHot(index, length).cast('float32').mul(weight);

/**
 * Codifica um filme como vetor numérico
 * Resultado: [rating_norm, year_norm, age_norm, ...genre_one_hot]
 */
function encodeMovie(movie, context) {
    // Rating IMDB normalizado e ponderado
    const ratingFeature = tf.tensor1d([
        normalize(movie.rating || 5, context.minRating, context.maxRating) * WEIGHTS.rating
    ]);

    // Ano normalizado e ponderado (filmes mais recentes vs clássicos)
    const yearFeature = tf.tensor1d([
        normalize(movie.year, context.minYear, context.maxYear) * WEIGHTS.year
    ]);

    // Idade média dos espectadores (perfil demográfico)
    const ageFeature = tf.tensor1d([
        (context.movieAvgAgeNorm[movie.id] ?? 0.5) * WEIGHTS.age
    ]);

    // Gênero como one-hot encoding ponderado
    const genreIdx = context.genreIndex[movie.genre] ?? 0;
    const genreFeature = oneHotWeighted(genreIdx, context.numGenres, WEIGHTS.genre);

    return tf.concat1d([ratingFeature, yearFeature, ageFeature, genreFeature]);
}

/**
 * Codifica um usuário como vetor de perfil
 * Se o usuário tem histórico: média dos vetores dos filmes assistidos
 * Cold start: vetor neutro baseado apenas na idade
 */
function encodeUser(user, context) {
    // Obter filmes que o usuário assistiu
    const watchedMovieIds = (user.watchHistory || []).map(w => w.movieId);
    const watchedMovies = context.movies.filter(m => watchedMovieIds.includes(m.id));

    if (watchedMovies.length > 0) {
        // Calcular perfil como média dos vetores dos filmes assistidos
        // Filmes com rating alto do usuário têm mais peso
        const userRatings = user.ratings || [];
        const vectors = watchedMovies.map(movie => {
            const userRating = userRatings.find(r => r.movieId === movie.id);
            const weight = userRating ? userRating.rating / 5.0 : 0.6;
            return encodeMovie(movie, context).mul(weight);
        });

        return tf.stack(vectors)
            .mean(0)
            .reshape([1, context.dimensions]);
    }

    // Cold start: vetor neutro com apenas a idade
    return tf.concat1d([
        tf.zeros([1]),  // rating ignorado
        tf.zeros([1]),  // ano ignorado
        tf.tensor1d([
            normalize(user.age, context.minAge, context.maxAge) * WEIGHTS.age
        ]),
        tf.zeros([context.numGenres])  // gêneros ignorados
    ]).reshape([1, context.dimensions]);
}

/**
 * Cria dados de treinamento a partir do histórico dos usuários
 * Label 1 = usuário assistiu o filme
 * Label 0 = usuário não assistiu
 */
function createTrainingData(context) {
    const inputs = [];
    const labels = [];

    context.users
        .filter(u => (u.watchHistory || []).length > 0)
        .forEach(user => {
            const userVector = encodeUser(user, context).dataSync();
            const watchedIds = new Set((user.watchHistory || []).map(w => w.movieId));

            context.movies.forEach(movie => {
                const movieVector = encodeMovie(movie, context).dataSync();
                const label = watchedIds.has(movie.id) ? 1 : 0;

                // Combinar user + movie vectors
                inputs.push([...userVector, ...movieVector]);
                labels.push(label);
            });
        });

    return {
        xs: tf.tensor2d(inputs),
        ys: tf.tensor2d(labels, [labels.length, 1]),
        inputDimension: context.dimensions * 2
    };
}

/**
 * ====================================================================
 * 🧠 Configuração e Treinamento da Rede Neural
 * ====================================================================
 *
 * Arquitetura (funil):
 *   Entrada (inputDim) → 128 neurons → 64 → 32 → 1 (score)
 *
 * Por que funil? Cada camada comprime informação,
 * mantendo apenas os padrões mais relevantes.
 *
 * Saída sigmoid: score de 0 a 1
 *   0.9 = recomendação forte
 *   0.1 = recomendação fraca
 */
async function configureAndTrain(trainData) {
    const model = tf.sequential();

    // Camada de entrada: 128 neurônios, ReLU
    model.add(tf.layers.dense({
        inputShape: [trainData.inputDimension],
        units: 128,
        activation: 'relu'
    }));

    // Camada oculta 1: 64 neurônios
    model.add(tf.layers.dense({ units: 64, activation: 'relu' }));

    // Camada oculta 2: 32 neurônios
    model.add(tf.layers.dense({ units: 32, activation: 'relu' }));

    // Camada de saída: 1 neurônio, sigmoid (0-1)
    model.add(tf.layers.dense({ units: 1, activation: 'sigmoid' }));

    model.compile({
        optimizer: tf.train.adam(0.01),
        loss: 'binaryCrossentropy',
        metrics: ['accuracy']
    });

    await model.fit(trainData.xs, trainData.ys, {
        epochs: 50,
        batchSize: 32,
        shuffle: true,
        callbacks: {
            onEpochEnd: (epoch, logs) => {
                postMessage({
                    type: workerEvents.trainingLog,
                    epoch,
                    loss: logs.loss,
                    accuracy: logs.acc
                });
            }
        }
    });

    return model;
}

/**
 * Treinar o modelo com dados de todos os usuários
 */
async function trainModel({ users }) {
    console.log('Treinando modelo com', users.length, 'usuários');
    postMessage({ type: workerEvents.progressUpdate, progress: { progress: 1 } });

    // Carregar filmes do servidor
    const movies = await (await fetch('/data/movies.json')).json();

    const context = makeContext(movies, users);

    // Pré-computar vetores de todos os filmes
    context.movieVectors = movies.map(movie => ({
        id: movie.id,
        meta: { ...movie },
        vector: encodeMovie(movie, context).dataSync()
    }));

    _globalCtx = context;

    const trainData = createTrainingData(context);
    _model = await configureAndTrain(trainData);

    postMessage({ type: workerEvents.progressUpdate, progress: { progress: 100 } });
    postMessage({ type: workerEvents.trainingComplete });
}

/**
 * Gerar recomendações personalizadas para um usuário
 *
 * Processo:
 * 1. Codificar o usuário como vetor
 * 2. Para cada filme, concatenar vetor do usuário + vetor do filme
 * 3. Rodar predição do modelo
 * 4. Ordenar por score (maior = melhor recomendação)
 * 5. Filtrar filmes já assistidos
 */
function recommend({ user }) {
    if (!_model) return;

    const context = _globalCtx;
    const userVector = encodeUser(user, context).dataSync();

    // Criar pares (usuário, filme) para todos os filmes
    const inputs = context.movieVectors.map(({ vector }) => {
        return [...userVector, ...vector];
    });

    const inputTensor = tf.tensor2d(inputs);
    const predictions = _model.predict(inputTensor);
    const scores = predictions.dataSync();

    // Combinar scores com metadados
    const recommendations = context.movieVectors.map((item, index) => ({
        ...item.meta,
        score: scores[index]
    }));

    // Ordenar por score descendente
    const sortedItems = recommendations.sort((a, b) => b.score - a.score);

    // Enviar recomendações para a thread principal
    postMessage({
        type: workerEvents.recommend,
        user,
        recommendations: sortedItems
    });
}

// Handler de mensagens do worker
const handlers = {
    [workerEvents.trainModel]: trainModel,
    [workerEvents.recommend]: recommend,
};

self.onmessage = e => {
    const { action, ...data } = e.data;
    if (handlers[action]) handlers[action](data);
};
