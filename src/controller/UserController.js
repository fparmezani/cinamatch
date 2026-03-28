/**
 * UserController - Coordena autenticação e ações de usuário
 */
export class UserController {
    #loginView;
    #userService;
    #events;

    constructor({ loginView, userService, events }) {
        this.#loginView = loginView;
        this.#userService = userService;
        this.#events = events;
        this.init();
    }

    static init(deps) {
        return new UserController(deps);
    }

    init() {
        // Setup login callback
        this.#loginView.onLogin(async (email, password) => {
            const result = await this.#userService.login(email, password);
            if (result.success) {
                this.#events.dispatchUserLoggedIn(result.user);
            }
            return result;
        });
    }

    async checkExistingSession() {
        const user = await this.#userService.checkSession();
        if (user) {
            this.#events.dispatchUserLoggedIn(user);
            return true;
        }
        return false;
    }
}
