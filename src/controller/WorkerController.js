/**
 * WorkerController - Ponte entre a UI e o Web Worker do TensorFlow.js
 * Gerencia comunicação bidirecional com o worker de treinamento do modelo
 */
import { workerEvents } from '../events/constants.js';

export class WorkerController {
    #worker;
    #events;
    #alreadyTrained = false;

    constructor({ worker, events }) {
        this.#worker = worker;
        this.#events = events;
        this.#alreadyTrained = false;
        this.init();
    }

    async init() {
        this.setupCallbacks();
    }

    static init(deps) {
        return new WorkerController(deps);
    }

    setupCallbacks() {
        // Quando a UI pede para treinar
        this.#events.onTrainModel((data) => {
            this.#alreadyTrained = false;
            this.triggerTrain(data);
        });

        // Quando treino completa
        this.#events.onTrainingComplete(() => {
            this.#alreadyTrained = true;
        });

        // Quando a UI pede recomendações
        this.#events.onRecommend((data) => {
            if (!this.#alreadyTrained) return;
            this.triggerRecommend(data);
        });

        // Mensagens recebidas do worker
        this.#worker.onmessage = (event) => {
            const { type } = event.data;

            if (type === workerEvents.progressUpdate) {
                this.#events.dispatchProgressUpdate(event.data.progress);
            }
            if (type === workerEvents.trainingComplete) {
                this.#events.dispatchTrainingComplete(event.data);
            }
            if (type === workerEvents.trainingLog) {
                // Log de treinamento (epoch, loss, accuracy)
                console.log(`Epoch ${event.data.epoch}: loss=${event.data.loss?.toFixed(4)}, acc=${event.data.accuracy?.toFixed(4)}`);
            }
            if (type === workerEvents.recommend) {
                this.#events.dispatchRecommendationsReady(event.data);
            }
        };
    }

    triggerTrain(users) {
        this.#worker.postMessage({ action: workerEvents.trainModel, users });
    }

    triggerRecommend(user) {
        this.#worker.postMessage({ action: workerEvents.recommend, user });
    }
}
