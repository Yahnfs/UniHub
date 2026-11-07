# UniHub – Conexão & Integração (v3.1)

Plataforma de gestão de Atividades Curriculares Complementares (ACC) e mentoria entre pares para a UniSales.

Este projeto visa centralizar informações sobre Atividades Curriculares Complementares (ACC) e promover a mentoria entre alunos veteranos e ingressantes do curso de Análise e Desenvolvimento de Sistemas do UniSales. A plataforma funciona como um ambiente unificado para a divulgação de atividades acadêmicas, incentivando a colaboração e a troca de conhecimento por meio de um sistema de suporte e recompensas para os estudantes.

> **Situação em 07/11/2026:** protótipo funcional em ambiente local. Ainda não está pronto para uso com alunos reais: há correções de segurança e privacidade pendentes e o sistema não foi implantado em nuvem. O plano até o piloto de 2027/1 está na documentação do projeto.

## Documentação

| Documento | Conteúdo |
|---|---|
| [Documentação do projeto](documentos_do_projeto/UniHub_Documentacao_do_Projeto.docx) | Documentação formal: justificativa, requisitos, arquitetura, banco de dados, infraestrutura, LGPD, avaliação e cronograma |
| [Artigo, SWOT, Canvas e Planejamento](documentos_do_projeto/Artigo,%20SWOT,%20Canvas%20e%20Planejamento%20UniHub.pdf) | Artigo científico, análise SWOT, Canvas e planejamento |
| [Banner](documentos_do_projeto/Banner_UniHub.pdf) | Banner do projeto |
| [Apresentação do PIE](documentos_do_projeto/DOC-20260518-WA0036..pdf) | Slides do Projeto Integrador de Extensão |
| http://localhost:8000/docs | Referência da API (OpenAPI gerada pelo FastAPI) |

## Stack

- **Front-end:** React 18 + Vite + React Router
- **Back-end:** FastAPI (estrutura modular) + Python
- **Banco de dados:** SQLite no protótipo (modo WAL); PostgreSQL planejado para produção

```
backend/
├── main.py                    # ponto de entrada — só monta o app e inclui routers
├── requirements.txt
└── app/
    ├── core/
    │   ├── config.py          # constantes (credenciais iniciais, TTLs, etc.)
    │   ├── database.py        # conexão SQLite (WAL + busy_timeout)
    │   ├── schema.py          # criação de tabelas e migrações
    │   ├── security.py        # hashing de senha e geração de tokens
    │   └── auth_deps.py       # dependências de sessão/autorização
    ├── schemas/
    │   ├── auth.py            # payloads de login/registro
    │   ├── users.py           # payloads de perfil/professor
    │   └── activities.py      # payloads de atividades/inscrições/dúvidas
    └── routers/
        ├── auth.py            # login, registro, /auth/me, recuperação de senha
        ├── users.py           # perfis, professores, token de veterano, contas (admin)
        ├── activities.py      # propostas, fluxo de aprovação, eventos semanais
        ├── enrollments.py     # inscrições e resumo de horas ACC
        ├── doubts.py          # painel de dúvidas e mentoria
        └── stats.py           # estatísticas agregadas

frontend/src/
├── pages/                     # 12 telas (atividades, dúvidas, perfil, painéis de professor e admin…)
├── components/                # Navbar (login, cadastro, recuperação de senha), ActivityCard
├── contexts/AuthContext.jsx   # sessão do usuário
├── hooks/useLiveData.js       # atualização periódica dos painéis
└── services/api.js            # cliente da API
```

---

## Como rodar

Pré-requisitos: Python 3.12 e Node.js 18 ou superior.

Atalho: no Windows, `start-backend.bat` e `start-frontend.bat` (na raiz do projeto) executam os passos abaixo; no Linux/macOS, use os `.sh` equivalentes.

### 1. Backend (FastAPI)
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
API: http://localhost:8000 — Docs: http://localhost:8000/docs

O caminho do banco pode ser alterado com a variável de ambiente `UNIHUB_DB_PATH`.

### 2. Frontend (React)
```bash
cd frontend
npm install
npm run dev
```
App: http://localhost:5173 (o Vite encaminha `/api` para a porta 8000)

---

## Perfis de acesso

| Perfil | Como acessar |
|---|---|
| Coordenação (admin) | Conta única com credenciais iniciais em `backend/app/core/config.py`. Troque a senha e mova-a para variável de ambiente antes de qualquer publicação |
| Professor | Criado apenas pela coordenação; login com CPF + senha |
| Aluno (calouro) | Cadastro livre, vinculado a um professor responsável |
| Veterano | Cadastro exige período ≥ 4º e token de verificação do professor (expira em 30 min) |

A exclusão de contas exige uma senha de segurança adicional, também definida em `config.py`.

---

## Fluxo de aprovação de atividades

```
Veterano propõe  →  Professor avalia (aprova/recusa)  →  Coordenação aprova
   (pending_professor)      (pending_admin)                (approved + código automático UH-XXXXX)
```

Apenas o **professor** pode mover uma proposta de `pending_professor` para
`pending_admin`. Apenas a **coordenação (admin)** pode dar a aprovação final, que gera
automaticamente o código de identificação da atividade.

---

## Painel de Dúvidas

Calouros postam dúvidas (anônimas por padrão). Veteranos podem ler o painel e,
ao propor uma nova atividade, vincular uma ou mais dúvidas pelo ID — a
atividade exibe esse vínculo para quem a visualiza.

---

## Limitações conhecidas do protótipo

- As horas de ACC ainda não dependem de registro de presença.
- Pedidos de mentoria são gravados, mas o veterano ainda não tem tela para lê-los.
- A recuperação de senha funciona em modo de demonstração; não usar com dados reais.
- O banco SQLite não serve para hospedagem gratuita como a do Render, onde o arquivo é apagado a cada reinício ou nova implantação.

O plano de correção está na documentação do projeto.

---

## Equipe

Arthur Rocha Silva, Davi dos Santos, João Henrique Reis, Pedro Henrique Gomes de Oliveira e Yahn de Freitas Santos.
Orientação: Prof. Alexandre Barbosa de Souza.
