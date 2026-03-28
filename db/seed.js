/**
 * Script de seed para popular o banco de dados
 * Carrega filmes e usuários dos arquivos JSON
 */
const { pool } = require('./connection');
const fs = require('fs');
const path = require('path');

async function seed() {
    const client = await pool.connect();
    try {
        // Ler schema e executar
        const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
        await client.query(schema);
        console.log('✅ Schema criado com sucesso');

        // Limpar tabelas existentes
        await client.query('DELETE FROM watch_history');
        await client.query('DELETE FROM ratings');
        await client.query('DELETE FROM movies');
        await client.query('DELETE FROM users');
        
        // Reset sequences
        await client.query('ALTER SEQUENCE users_id_seq RESTART WITH 1');
        await client.query('ALTER SEQUENCE movies_id_seq RESTART WITH 1');

        // Carregar e inserir filmes
        const movies = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'movies.json'), 'utf8'));
        for (const movie of movies) {
            await client.query(
                `INSERT INTO movies (id, title, genre, year, synopsis, cast_members, director, rating, poster)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
                [movie.id, movie.title, movie.genre, movie.year, movie.synopsis, movie.cast, movie.director, movie.rating, movie.poster]
            );
        }
        // Update sequence
        await client.query(`SELECT setval('movies_id_seq', (SELECT MAX(id) FROM movies))`);
        console.log(`✅ ${movies.length} filmes inseridos`);

        // Carregar e inserir usuários
        const users = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'users.json'), 'utf8'));
        for (const user of users) {
            await client.query(
                `INSERT INTO users (id, name, email, password, age, favorite_genres)
                 VALUES ($1, $2, $3, $4, $5, $6)`,
                [user.id, user.name, user.email, user.password, user.age, user.favoriteGenres]
            );

            // Inserir avaliações
            for (const rating of user.ratings) {
                await client.query(
                    `INSERT INTO ratings (user_id, movie_id, rating) VALUES ($1, $2, $3)`,
                    [user.id, rating.movieId, rating.rating]
                );
            }

            // Inserir histórico
            for (const watch of user.watchHistory) {
                await client.query(
                    `INSERT INTO watch_history (user_id, movie_id, watched_at) VALUES ($1, $2, $3)`,
                    [user.id, watch.movieId, watch.watchedAt]
                );
            }
        }
        // Update sequence
        await client.query(`SELECT setval('users_id_seq', (SELECT MAX(id) FROM users))`);
        console.log(`✅ ${users.length} usuários inseridos com avaliações e histórico`);

        console.log('\n🎬 Seed concluído com sucesso!');
    } catch (err) {
        console.error('❌ Erro durante o seed:', err);
    } finally {
        client.release();
        await pool.end();
    }
}

seed();
