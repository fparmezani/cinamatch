/**
 * MovieService - Gerencia operações de filmes via API
 */
export class MovieService {
    async getMovies(filters = {}) {
        const params = new URLSearchParams();
        if (filters.genre) params.append('genre', filters.genre);
        if (filters.year) params.append('year', filters.year);
        if (filters.search) params.append('search', filters.search);
        if (filters.minRating) params.append('minRating', filters.minRating);

        const url = `/api/movies${params.toString() ? '?' + params.toString() : ''}`;
        const response = await fetch(url);
        return await response.json();
    }

    async getMovieById(id) {
        const response = await fetch(`/api/movies/${id}`);
        return await response.json();
    }

    async getGenres() {
        const response = await fetch('/api/genres');
        return await response.json();
    }

    // Agrupar filmes por gênero para exibição em linhas
    groupByGenre(movies) {
        const groups = {};
        movies.forEach(movie => {
            if (!groups[movie.genre]) groups[movie.genre] = [];
            groups[movie.genre].push(movie);
        });
        return groups;
    }
}
