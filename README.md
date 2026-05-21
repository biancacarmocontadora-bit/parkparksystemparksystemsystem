# 🚗 ParkSystem — Gerenciador de Estacionamento

Sistema completo de gerenciamento de estacionamento com React + Node.js + SQLite.

---

## Funcionalidades

- **Nova Entrada** — Cadastro de veículos com máscara de placa automática
- **Veículos Ativos** — Timer em tempo real, destaque para +4h, finalização rápida
- **Histórico** — Filtros por placa, data e status, paginação
- **Fechamento Diário** — Relatório completo com exportação em PDF e impressão
- **Dashboard** — Painel do dia com KPIs, faturamento e listagem em tempo real

### Regra de cobrança
- Até 1 hora: **R$ 6,00** fixo
- Após 1 hora: **+ R$ 2,00/hora** (proporcional aos minutos)

---

## Requisitos

- [Node.js](https://nodejs.org/) v18+
- npm v9+

---

## Instalação e execução

### 1. Instalar dependências

```bash
# Backend
cd backend
npm install

# Frontend (em outro terminal)
cd frontend
npm install
```

### 2. Configurar variáveis de ambiente (backend)

```bash
cd backend
copy .env.example .env   # Windows
# cp .env.example .env   # Linux/Mac
```

### 3. (Opcional) Carregar dados de exemplo

```bash
cd backend
npm run seed
```

### 4. Iniciar os servidores

```bash
# Terminal 1 — Backend (porta 3001)
cd backend
npm run dev

# Terminal 2 — Frontend (porta 5173)
cd frontend
npm run dev
```

### 5. Acessar no navegador

```
http://localhost:5173
```

> **Atalho Windows:** execute `start.bat` na raiz do projeto para iniciar tudo de uma vez.

---

## Estrutura de pastas

```
parking-system/
├── backend/
│   ├── src/
│   │   ├── app.js              ← Servidor Express
│   │   ├── database/
│   │   │   ├── db.js           ← Conexão SQLite
│   │   │   └── seed.js         ← Dados de exemplo
│   │   └── routes/
│   │       ├── vehicles.js     ← CRUD de veículos
│   │       └── reports.js      ← Relatórios
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Layout.jsx      ← Sidebar + nav mobile
│   │   │   ├── StatCard.jsx    ← Cartão de métrica
│   │   │   ├── Timer.jsx       ← Timer em tempo real
│   │   │   └── Modal.jsx       ← Modal reutilizável
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx   ← Painel do dia
│   │   │   ├── Entry.jsx       ← Nova entrada
│   │   │   ├── ActiveVehicles.jsx ← Veículos ativos
│   │   │   ├── History.jsx     ← Histórico
│   │   │   └── DailyReport.jsx ← Fechamento + PDF
│   │   ├── services/api.js     ← Chamadas HTTP
│   │   └── utils/
│   │       ├── pricing.js      ← Cálculo de tarifas
│   │       └── formatters.js   ← Formatação de dados
│   └── package.json
│
├── start.bat                   ← Inicialização Windows
├── start.sh                    ← Inicialização Linux/Mac
└── README.md
```

---

## API REST

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| POST   | `/api/vehicles/entry`     | Registrar entrada |
| POST   | `/api/vehicles/exit/:id`  | Registrar saída |
| GET    | `/api/vehicles/active`    | Veículos ativos |
| GET    | `/api/vehicles/today`     | Veículos de hoje |
| GET    | `/api/vehicles/history`   | Histórico paginado |
| GET    | `/api/vehicles/search`    | Buscar por placa |
| GET    | `/api/reports/daily`      | Relatório diário |
| GET    | `/api/reports/summary`    | Resumo geral |
| GET    | `/api/reports/dates`      | Datas disponíveis |

---

## Deploy online gratuito

### Backend → [Railway](https://railway.app)
1. Crie conta em railway.app
2. `New Project → Deploy from GitHub`
3. Configure variável: `PORT=3001`
4. Deploy automático

### Frontend → [Vercel](https://vercel.com)
1. Crie conta em vercel.com
2. Importe o repositório, selecione a pasta `frontend`
3. Configure em `vite.config.js` a URL da API do Railway em `VITE_API_URL`
4. Deploy automático

### Banco de dados em produção → [Turso](https://turso.tech) (SQLite serverless)

---

## Banco de dados

O arquivo `parking.db` (SQLite) é criado automaticamente na pasta `backend/` na primeira execução.

### Estrutura da tabela `vehicles`

| Campo          | Tipo    | Descrição            |
|----------------|---------|----------------------|
| id             | INTEGER | Chave primária       |
| plate          | TEXT    | Placa (sem hífen)    |
| entry_date     | TEXT    | Data de entrada      |
| entry_time     | TEXT    | Hora de entrada      |
| exit_time      | TEXT    | Hora de saída        |
| total_minutes  | INTEGER | Minutos totais       |
| total_value    | REAL    | Valor cobrado (R$)   |
| status         | TEXT    | `open` / `closed`   |
| created_at     | DATETIME| Criação do registro  |
| updated_at     | DATETIME| Última atualização   |
