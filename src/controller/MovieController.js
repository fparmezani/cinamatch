/**
 * MovieController - Coordena ações de filmes entre View e Service
 */
export class MovieController {
    #movieView;
    #movieService;
    #events;

    constructor({ movieView, movieService, events }) {
        this.#movieView = movieView;
        this.#movieService = movieService;
        this.#events = events;
        this.init();
    }

    static init(deps) {
        return new MovieController(deps);
    }

    init() {
        // Quando filmes são carregados, renderizar
        this.#events.onMoviesLoaded((movies) => {
            this.#movieView.renderMovieRows(movies, this.#movieService.groupByGenre(movies));
        });

        // Quando um filme é selecionado, mostrar detalhes
        this.#events.onMovieSelected((movie) => {
            this.#movieView.showMovieDetail(movie);
        });
    }

    async loadMovies(filters = {}) {
        const movies = await this.#movieService.getMovies(filters);
        this.#events.dispatchMoviesLoaded(movies);
        return movies;
    }
}
