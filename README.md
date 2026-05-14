Este projeto visa centralizar informações sobre Atividades Curriculares Complementares (ACC) e promover a mentoria entre alunos veteranos e ingressantes do curso de Análise e Desenvolvimento de Sistemas do UniSales. A plataforma funciona como um ambiente unificado para a divulgação de atividades acadêmicas, incentivando a colaboração e a troca de conhecimento por meio de um sistema de suporte e recompensas para os estudantes.

# UniHub – Conexão & Integração

Plataforma de Gestão de ACC e Mentoria de Pares para a UniSales.

## Stack
- **Front-end:** React 18 + Vite + React Router
- **Back-end:** FastAPI + Python
- **Banco de Dados:** SQLite
- **Design:** CSS puro (dark theme, sem dependências UI)

---

## Como rodar

### 1. Backend (FastAPI)

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

API disponível em: http://localhost:8000
Docs Swagger: http://localhost:8000/docs

### 2. Frontend (React)

```bash
cd frontend
npm install
npm run dev
```

App disponível em: http://localhost:5173

---

## Usuários de Demonstração

| Perfil | Nome | Role |
|--------|------|------|
| Calouro | Ana Costa | calouro |
| Veterano | Lucas Vieira | veterano |
| Admin | Admin UniHub | admin |

Clique em **"Entrar"** na navbar para selecionar o perfil desejado.

---

## Funcionalidades

### Todos os usuários
- Portal de ACC com busca e filtros
- Visualizar detalhes de atividades
- Inscrever-se em atividades (modal com formulário)
- Visualizar e buscar mentores veteranos

### Veteranos
- Propor novas atividades (ficam pendentes até aprovação)
- Receber solicitações de mentoria

### Administradores
- Painel admin com estatísticas
- Aprovar / rejeitar propostas de atividade
- Visualizar solicitações de mentoria

---

## Endpoints da API

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | /users | Lista usuários |
| POST | /users | Cria usuário |
| GET | /veterans/search?q= | Busca veteranos por área |
| GET | /activities | Lista atividades |
| POST | /activities | Cria proposta de atividade |
| PATCH | /activities/{id}/status | Aprova/rejeita atividade |
| POST | /enrollments | Inscreve em atividade |
| POST | /mentoring-requests | Solicita mentoria |
| GET | /stats | Estatísticas gerais |

---

## Estrutura do Projeto

```
unihub/
├── backend/
│   ├── main.py          # FastAPI app completo
│   └── requirements.txt
└── frontend/
    ├── index.html
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── index.css       # Design system
        ├── contexts/
        │   └── AuthContext.jsx
        ├── services/
        │   └── api.js      # Camada de serviço
        ├── components/
        │   ├── Navbar.jsx
        │   └── ActivityCard.jsx
        └── pages/
            ├── Home.jsx
            ├── Veterans.jsx
            ├── Activities.jsx
            ├── ActivityDetail.jsx
            ├── NewActivity.jsx
            └── Admin.jsx
```

## Requisitos Implementados

- ✅ RNF01 – Segurança (validações server-side, SQLite com constraints)
- ✅ RNF02 – Usabilidade (interface intuitiva, dark mode)
- ✅ RNF03 – Desempenho (busca em tempo real client-side)
- ✅ RNF04 – Escalabilidade (arquitetura modular React + FastAPI)
- ✅ RNF05 – Disponibilidade (deploy simples, sem dependências externas)
- ✅ RF – Cadastro de perfil veterano com áreas de domínio
- ✅ RF – Busca por assuntos/veteranos
- ✅ RF – Solicitação de contato/mentoria
- ✅ RF – Solicitação de atividade/grupo de estudo
- ✅ RF – Moderação de atividades pelo admin
- ✅ RF – Mural de atividades aprovadas
- ✅ RF – Sistema de recompensas em horas ACC
- ✅ RF08 – Pesquisa de grupos com barra de busca global
