/**
 * LoginView - Renderiza e gerencia a tela de login estilo Netflix
 */
import { View } from './View.js';

export class LoginView extends View {
    #loginCallback = null;

    constructor() {
        super();
    }

    onLogin(callback) {
        this.#loginCallback = callback;
    }

    render() {
        const app = document.getElementById('app');
        app.innerHTML = `
        <div class="login-page">
            <div class="login-header">
                <h1 class="logo">🎬 CineMatch</h1>
            </div>
            <div class="login-container">
                <div class="login-box">
                    <h2>Entrar</h2>
                    <form id="loginForm">
                        <div class="form-group">
                            <input type="email" id="loginEmail" placeholder="Email" required autocomplete="email">
                        </div>
                        <div class="form-group">
                            <input type="password" id="loginPassword" placeholder="Senha" required autocomplete="current-password">
                        </div>
                        <div id="loginError" class="error-message" style="display:none;"></div>
                        <button type="submit" class="btn-primary" id="loginBtn">Entrar</button>
                    </form>
                    <div class="login-help">
                        <p>Usuários de teste:</p>
                        <ul>
                            <li>ana@email.com / 123456</li>
                            <li>carlos@email.com / 123456</li>
                            <li>beatriz@email.com / 123456</li>
                            <li>novo@email.com / 123456 (sem histórico)</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
        `;

        document.getElementById('loginForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('loginEmail').value;
            const password = document.getElementById('loginPassword').value;
            const errorEl = document.getElementById('loginError');
            const btn = document.getElementById('loginBtn');

            btn.disabled = true;
            btn.textContent = 'Entrando...';
            errorEl.style.display = 'none';

            if (this.#loginCallback) {
                const result = await this.#loginCallback(email, password);
                if (!result.success) {
                    errorEl.textContent = result.error || 'Erro ao fazer login';
                    errorEl.style.display = 'block';
                    btn.disabled = false;
                    btn.textContent = 'Entrar';
                }
            }
        });
    }
}
