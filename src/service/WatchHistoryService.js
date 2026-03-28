/**
 * WatchHistoryService - Gerencia histórico de visualização
 */
export class WatchHistoryService {
    async getHistory(userId) {
        const response = await fetch(`/api/history/${userId}`);
        return await response.json();
    }

    async addToHistory(userId, movieId) {
        const response = await fetch('/api/history', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, movieId })
        });
        return await response.json();
    }

    hasWatched(history, movieId) {
        return history.some(h => h.movieId === movieId);
    }
}
