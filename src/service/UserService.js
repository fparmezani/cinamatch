/**
 * UserService - Gerencia autenticação e dados do usuário
 * Usa sessionStorage para manter estado no cliente + API
 */
export class UserService {
    constructor() {
        this.currentUser = null;
    }

    async login(email, password) {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await response.json();
        if (data.success) {
            this.currentUser = data.user;
            sessionStorage.setItem('currentUser', JSON.stringify(data.user));
        }
        return data;
    }

    async logout() {
        await fetch('/api/logout', { method: 'POST' });
        this.currentUser = null;
        sessionStorage.removeItem('currentUser');
    }

    getCurrentUser() {
        if (this.currentUser) return this.currentUser;
        const stored = sessionStorage.getItem('currentUser');
        if (stored) {
            this.currentUser = JSON.parse(stored);
            return this.currentUser;
        }
        return null;
    }

    async checkSession() {
        try {
            const response = await fetch('/api/session');
            if (response.ok) {
                const data = await response.json();
                this.currentUser = data.user;
                sessionStorage.setItem('currentUser', JSON.stringify(data.user));
                return data.user;
            }
        } catch (e) { /* não logado */ }
        return null;
    }

    async getUserData(userId) {
        const response = await fetch(`/api/recommendations/userdata/${userId}`);
        return await response.json();
    }

    async getAllUsersData() {
        const response = await fetch('/api/recommendations/allusers');
        return await response.json();
    }
}
