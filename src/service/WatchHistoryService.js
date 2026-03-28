/**
 * WatchHistoryService - Gerencia histórico de visualização
 * Suporta toggle (adicionar/remover) e prevenção de duplicatas
 */
export class WatchHistoryService {
    async getHistory(userId) {
        const response = await fetch(`/api/history/${userId}`);
        return await response.json();
    }

    /**
     * Alterna o estado de "assistido" de um filme.
     * Se o filme NÃO está no histórico → adiciona.
     * Se o filme JÁ está no histórico → remove.
     * @returns {{ success: boolean, action: 'added' | 'removed' }}
     */
    async toggleHistory(userId, movieId) {
        const response = await fetch('/api/history', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, movieId })
        });
        return await response.json();
    }

    // Mantido para compatibilidade — agora é alias para toggleHistory
    async addToHistory(userId, movieId) {
        return this.toggleHistory(userId, movieId);
    }

    hasWatched(history, movieId) {
        return history.some(h => h.movieId === movieId);
    }
}
