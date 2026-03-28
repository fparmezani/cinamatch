# 🎬 CineMatch - Sistema de Recomendação de Filmes com IA

Sistema de recomendação de filmes usando **TensorFlow.js** com interface inspirada na Netflix. Desenvolvido em JavaScript puro (Node.js + Express) com PostgreSQL.

## 📋 Funcionalidades

- **🔐 Autenticação**: Login/Logout com email e senha
- **🧠 Recomendações com IA**: Motor TensorFlow.js que aprende preferências do usuário
- **⭐ Sistema de Avaliação**: Avalie filmes de 1 a 5 estrelas
- **📺 Histórico de Visualização**: Acompanhe os filmes assistidos
- **🔍 Busca em Tempo Real**: Pesquise filmes por título
- **🎭 Filtros por Gênero**: Filtre por 10 gêneros diferentes
- **📱 Design Responsivo**: Mobile, tablet e desktop
- **🎨 Tema Escuro Netflix-Inspired**: Interface moderna e elegante

## 📸 Screenshots

### Tela de Login
![Tela de Login](public/images/login_screen.png)

### Tela Inicial
![Tela Inicial](public/images/home_screen.png)

## 🏗️ Arquitetura

```
movie_recommendation_system/
├── server.js                    # Servidor Express (API + estáticos)
├── index.html                   # Página principal (SPA)
├── package.json
├── .env                         # Configuração do banco
├── data/
│   ├── movies.json              # 100 filmes reais (10 gêneros)
│   └── users.json               # Usuários fictícios de teste
├── db/
│   ├── schema.sql               # Schema PostgreSQL
│   ├── connection.js            # Pool de conexão PG
│   └── seed.js                  # Script para popular o banco
├── src/
│   ├── index.js                 # Entry point (inicializa MVC)
│   ├── events/
│   │   ├── constants.js         # Constantes de eventos
│   │   └── events.js            # Event Bus (CustomEvents)
│   ├── service/
│   │   ├── MovieService.js      # CRUD de filmes
│   │   ├── UserService.js       # Autenticação/sessão
│   │   ├── RatingService.js     # Avaliações
│   │   └── WatchHistoryService.js  # Histórico
│   ├── controller/
│   │   ├── UserController.js    # Coordena login
│   │   ├── MovieController.js   # Coordena filmes
│   │   └── WorkerController.js  # Ponte UI ↔ Worker TF.js
│   ├── view/
│   │   ├── View.js              # Classe base
│   │   ├── LoginView.js         # Tela de login
│   │   └── RecommendationView.js # Página principal
│   └── workers/
│       └── modelTrainingWorker.js  # Motor TF.js (Web Worker)
└── public/
    ├── css/style.css            # Estilos Netflix-inspired
    └── images/placeholder.svg   # Imagem fallback
```

### Padrão MVC + Event Bus

- **Model/Service**: Camada de dados (API REST + PostgreSQL)
- **View**: Renderização da UI (DOM manipulation)
- **Controller**: Coordenação entre View e Service
- **Event Bus**: Comunicação desacoplada via `CustomEvent`
- **Web Worker**: TensorFlow.js roda em thread separada

## 🧠 Motor de Recomendação (TensorFlow.js)

### Feature Engineering para Filmes

| Feature      | Peso | Codificação           |
|-------------|------|-----------------------|
| Gênero      | 0.5  | One-hot (10 gêneros)  |
| Ano/Década  | 0.2  | Normalizado [0,1]     |
| Rating IMDB | 0.2  | Normalizado [0,1]     |
| Idade Usuário| 0.1 | Normalizado [0,1]     |

### Arquitetura da Rede Neural

```
Input (user_vector + movie_vector)
  ↓
Dense(128, ReLU)    → Detecta padrões gerais
  ↓
Dense(64, ReLU)     → Comprime informação
  ↓
Dense(32, ReLU)     → Destila padrões importantes
  ↓
Dense(1, Sigmoid)   → Score 0-1 (recomendação)
```

### Cold Start

Usuários sem histórico recebem um vetor neutro baseado apenas na idade, e o modelo recomenda filmes populares como fallback.

## 🚀 Como Executar

### Pré-requisitos

- **Node.js** 18+
- **PostgreSQL** 12+

### 1. Instalar dependências

```bash
cd movie_recommendation_system
npm install
```

### 2. Configurar o banco de dados

Edite o `.env` se necessário:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=movie_recommendations
DB_USER=postgres
DB_PASSWORD=postgres
```

Criar o banco:

```bash
sudo -u postgres createdb movie_recommendations
```

### 3. Popular o banco com dados iniciais

```bash
npm run seed
```

### 4. Iniciar o servidor

```bash
npm start
```

Acesse: **http://localhost:3000**

## 👤 Usuários de Teste

| Email              | Senha  | Perfil                          |
|-------------------|--------|---------------------------------|
| ana@email.com     | 123456 | Romance, Drama, Comédia         |
| carlos@email.com  | 123456 | Ação, Ficção Científica, Heróis |
| beatriz@email.com | 123456 | Terror, Suspense/Thriller       |
| daniel@email.com  | 123456 | Drama, Documentário             |
| fernanda@email.com| 123456 | Animação, Comédia, Heróis       |
| gustavo@email.com | 123456 | Ficção Científica, Thriller     |
| helena@email.com  | 123456 | Romance, Comédia, Animação      |
| novo@email.com    | 123456 | **Sem histórico** (cold start)  |

## 🎭 Gêneros

Ação, Drama, Comédia, Terror, Ficção Científica, Romance, Suspense/Thriller, Animação, Documentário, Super-Heróis

## 📡 API Endpoints

| Método | Endpoint                            | Descrição                    |
|--------|-------------------------------------|------------------------------|
| POST   | `/api/login`                        | Autenticação                 |
| POST   | `/api/logout`                       | Encerrar sessão              |
| GET    | `/api/session`                      | Verificar sessão ativa       |
| GET    | `/api/movies`                       | Listar filmes (com filtros)  |
| GET    | `/api/movies/:id`                   | Detalhes de um filme         |
| GET    | `/api/genres`                       | Listar gêneros               |
| GET    | `/api/ratings/:userId`              | Avaliações do usuário        |
| POST   | `/api/ratings`                      | Adicionar/atualizar avaliação|
| GET    | `/api/history/:userId`              | Histórico do usuário         |
| POST   | `/api/history`                      | Registrar visualização       |
| GET    | `/api/recommendations/userdata/:id` | Dados para recomendação      |
| GET    | `/api/recommendations/allusers`     | Todos os dados (treino)      |

## 🛠️ Tecnologias

- **Backend**: Node.js, Express
- **Frontend**: JavaScript ES Modules, HTML5, CSS3
- **IA/ML**: TensorFlow.js (Web Worker)
- **Banco**: PostgreSQL
- **Padrões**: MVC, Event Bus, Web Workers
