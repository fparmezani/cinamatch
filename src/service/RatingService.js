/**
 * RatingService - Gerencia avaliações de filmes
 */
export class RatingService {
    async getUserRatings(userId) {
        const response = await fetch(`/api/ratings/${userId}`);
        return await response.json();
    }

    async addRating(userId, movieId, rating) {
        const response = await fetch('/api/ratings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, movieId, rating })
        });
        return await response.json();
    }

    // Obter a avaliação do usuário para um filme específico
    getUserRatingForMovie(ratings, movieId) {
        const found = ratings.find(r => r.movieId === movieId);
        return found ? found.rating : 0;
    }
}
