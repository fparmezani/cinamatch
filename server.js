/**
 * Servidor Express para o Sistema de Recomendação de Filmes
 * Serve arquivos estáticos e APIs RESTful com PostgreSQL
 */
const express = require('express');
const session = require('express-session');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const { pool } = require('./db/connection');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
    secret: process.env.SESSION_SECRET || 'movie-secret',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 24 * 60 * 60 * 1000 } // 24h
}));

// Servir arquivos estáticos
app.use('/public', express.static(path.join(__dirname, 'public')));
app.use('/src', express.static(path.join(__dirname, 'src')));
app.use('/data', express.static(path.join(__dirname, 'data')));

// Servir index.html na raiz
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// ============================================================
// API DE AUTENTICAÇÃO
// ============================================================

// Login
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const result = await pool.query(
            'SELECT id, name, email, age, favorite_genres FROM users WHERE email = $1 AND password = $2',
            [email, password]
        );
        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Email ou senha inválidos' });
        }
        const user = result.rows[0];
        req.session.userId = user.id;
        res.json({ success: true, user: { id: user.id, name: user.name, email: user.email, age: user.age, favoriteGenres: user.favorite_genres } });
    } catch (err) {
        console.error('Erro no login:', err);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Logout
app.post('/api/logout', (req, res) => {
    req.session.destroy();
    res.json({ success: true });
});

// Sessão atual
app.get('/api/session', async (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({ error: 'Não autenticado' });
    }
    try {
        const result = await pool.query(
            'SELECT id, name, email, age, favorite_genres FROM users WHERE id = $1',
            [req.session.userId]
        );
        if (result.rows.length === 0) return res.status(401).json({ error: 'Usuário não encontrado' });
        const user = result.rows[0];
        res.json({ user: { id: user.id, name: user.name, email: user.email, age: user.age, favoriteGenres: user.favorite_genres } });
    } catch (err) {
        res.status(500).json({ error: 'Erro interno' });
    }
});

// ============================================================
// API DE FILMES
// ============================================================

// Listar todos os filmes
app.get('/api/movies', async (req, res) => {
    try {
        const { genre, year, search, minRating } = req.query;
        let query = 'SELECT * FROM movies WHERE 1=1';
        const params = [];
        let paramIndex = 1;

        if (genre) {
            query += ` AND genre = $${paramIndex++}`;
            params.push(genre);
        }
        if (year) {
            query += ` AND year = $${paramIndex++}`;
            params.push(parseInt(year));
        }
        if (search) {
            query += ` AND LOWER(title) LIKE $${paramIndex++}`;
            params.push(`%${search.toLowerCase()}%`);
        }
        if (minRating) {
            query += ` AND rating >= $${paramIndex++}`;
            params.push(parseFloat(minRating));
        }
        query += ' ORDER BY rating DESC, title ASC';

        const result = await pool.query(query, params);
        // Mapear cast_members de volta para cast no JSON
        const movies = result.rows.map(m => ({
            id: m.id, title: m.title, genre: m.genre, year: m.year,
            synopsis: m.synopsis, cast: m.cast_members, director: m.director,
            rating: parseFloat(m.rating), poster: m.poster
        }));
        res.json(movies);
    } catch (err) {
        console.error('Erro ao buscar filmes:', err);
        res.status(500).json({ error: 'Erro interno' });
    }
});

// Buscar filme por ID
app.get('/api/movies/:id', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM movies WHERE id = $1', [req.params.id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Filme não encontrado' });
        const m = result.rows[0];
        res.json({
            id: m.id, title: m.title, genre: m.genre, year: m.year,
            synopsis: m.synopsis, cast: m.cast_members, director: m.director,
            rating: parseFloat(m.rating), poster: m.poster
        });
    } catch (err) {
        res.status(500).json({ error: 'Erro interno' });
    }
});

// Listar gêneros
app.get('/api/genres', async (req, res) => {
    try {
        const result = await pool.query('SELECT DISTINCT genre FROM movies ORDER BY genre');
        res.json(result.rows.map(r => r.genre));
    } catch (err) {
        res.status(500).json({ error: 'Erro interno' });
    }
});

// ============================================================
// API DE AVALIAÇÕES
// ============================================================

// Obter avaliações do usuário
app.get('/api/ratings/:userId', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT movie_id as "movieId", rating FROM ratings WHERE user_id = $1',
            [req.params.userId]
        );
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: 'Erro interno' });
    }
});

// Adicionar/atualizar avaliação
app.post('/api/ratings', async (req, res) => {
    try {
        const { userId, movieId, rating } = req.body;
        await pool.query(
            `INSERT INTO ratings (user_id, movie_id, rating)
             VALUES ($1, $2, $3)
             ON CONFLICT (user_id, movie_id) DO UPDATE SET rating = $3, created_at = CURRENT_TIMESTAMP`,
            [userId, movieId, rating]
        );
        res.json({ success: true });
    } catch (err) {
        console.error('Erro ao salvar avaliação:', err);
        res.status(500).json({ error: 'Erro interno' });
    }
});

// ============================================================
// API DE HISTÓRICO
// ============================================================

// Obter histórico do usuário
app.get('/api/history/:userId', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT wh.movie_id as "movieId", wh.watched_at as "watchedAt",
                    m.title, m.poster, m.genre, m.year
             FROM watch_history wh
             JOIN movies m ON m.id = wh.movie_id
             WHERE wh.user_id = $1
             ORDER BY wh.watched_at DESC`,
            [req.params.userId]
        );
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: 'Erro interno' });
    }
});

// Alternar (toggle) filme no histórico — adiciona se não existe, remove se já existe
app.post('/api/history', async (req, res) => {
    try {
        const { userId, movieId } = req.body;

        // Verificar se já existe no histórico
        const existing = await pool.query(
            'SELECT id FROM watch_history WHERE user_id = $1 AND movie_id = $2',
            [userId, movieId]
        );

        if (existing.rows.length > 0) {
            // Já existe → remover (toggle off)
            await pool.query(
                'DELETE FROM watch_history WHERE user_id = $1 AND movie_id = $2',
                [userId, movieId]
            );
            res.json({ success: true, action: 'removed' });
        } else {
            // Não existe → adicionar (toggle on)
            await pool.query(
                'INSERT INTO watch_history (user_id, movie_id) VALUES ($1, $2)',
                [userId, movieId]
            );
            res.json({ success: true, action: 'added' });
        }
    } catch (err) {
        console.error('Erro ao alternar histórico:', err);
        res.status(500).json({ error: 'Erro interno' });
    }
});

// ============================================================
// API DE RECOMENDAÇÕES (dados para o worker TF.js)
// ============================================================

// Obter dados completos do usuário para recomendação
app.get('/api/recommendations/userdata/:userId', async (req, res) => {
    try {
        const userId = req.params.userId;

        // Dados do usuário
        const userResult = await pool.query(
            'SELECT id, name, age, favorite_genres FROM users WHERE id = $1',
            [userId]
        );
        if (userResult.rows.length === 0) return res.status(404).json({ error: 'Usuário não encontrado' });
        const user = userResult.rows[0];

        // Avaliações
        const ratingsResult = await pool.query(
            'SELECT movie_id as "movieId", rating FROM ratings WHERE user_id = $1',
            [userId]
        );

        // Histórico com dados do filme
        const historyResult = await pool.query(
            `SELECT wh.movie_id as "movieId", m.title, m.genre, m.year, m.rating as "movieRating",
                    m.director, m.poster
             FROM watch_history wh
             JOIN movies m ON m.id = wh.movie_id
             WHERE wh.user_id = $1`,
            [userId]
        );

        res.json({
            id: user.id,
            name: user.name,
            age: user.age,
            favoriteGenres: user.favorite_genres,
            ratings: ratingsResult.rows,
            watchHistory: historyResult.rows
        });
    } catch (err) {
        console.error('Erro ao buscar dados do usuário:', err);
        res.status(500).json({ error: 'Erro interno' });
    }
});

// Obter todos os dados de usuários (para treinar o modelo)
app.get('/api/recommendations/allusers', async (req, res) => {
    try {
        const usersResult = await pool.query('SELECT id, name, age, favorite_genres FROM users');
        const users = [];

        for (const u of usersResult.rows) {
            const ratingsResult = await pool.query(
                'SELECT movie_id as "movieId", rating FROM ratings WHERE user_id = $1',
                [u.id]
            );
            const historyResult = await pool.query(
                `SELECT wh.movie_id as "movieId", m.title, m.genre, m.year, m.rating as "movieRating"
                 FROM watch_history wh JOIN movies m ON m.id = wh.movie_id
                 WHERE wh.user_id = $1`,
                [u.id]
            );
            users.push({
                id: u.id,
                name: u.name,
                age: u.age,
                favoriteGenres: u.favorite_genres,
                ratings: ratingsResult.rows,
                watchHistory: historyResult.rows
            });
        }
        res.json(users);
    } catch (err) {
        console.error('Erro ao buscar todos os usuários:', err);
        res.status(500).json({ error: 'Erro interno' });
    }
});

// ============================================================
// INICIAR SERVIDOR
// ============================================================
app.listen(PORT, () => {
    console.log(`\n🎬 Servidor de Recomendação de Filmes rodando em http://localhost:${PORT}`);
    console.log(`📺 Acesse o sistema no navegador\n`);
});
