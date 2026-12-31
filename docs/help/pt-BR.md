# Ajuda — career-ops-ui

<p align="center"><img src="https://raw.githubusercontent.com/Fighter90/career-ops-ui/main/images/providers.png" alt="Works with 18 LLM providers — Anthropic, OpenAI, Gemini, Qwen, OpenRouter, GitHub, DeepSeek, Kimi, MiniMax, Mistral, Ollama and more" width="760"></p>

Guia completo de cada página, do momento em que você abre o
aplicativo até conseguir uma entrevista. Cada cabeçalho `##` abaixo
corresponde a uma entrada da barra lateral ou a uma fase do fluxo de
trabalho. Leia de cima a baixo na primeira execução; depois pule para
uma seção específica via sumário no menu lateral de ajuda.

> **Como navegar (o shell v2).** A barra lateral é organizada em
> grupos recolhíveis — **Busca**, **Decisão**, **Aplicação**,
> **Networking**, **Analítica**, **Configuração** (`nav.group.*`) —
> que abrem quando você visita uma seção e permanecem onde você os
> deixou. Clique na ☆ de qualquer página para fixá-la em
> **Favoritos**, e pressione **Cmd/Ctrl+K** (ou o botão **Menu de comandos**
> no topo da barra lateral, `nav.v2.palette`) para pular,
> por busca difusa, para qualquer página a partir de qualquer lugar.
> Toda página mostra seu título instantaneamente e preenche linhas
> cinzas com brilho enquanto os dados carregam, então a navegação
> nunca parece vazia. E nenhuma página recebe você com um vazio
> absoluto: as quatro que começam vazias — **Funil automático**,
> **Checklist de candidatura**, **Lote** e **Empresas financiadas** —
> mostram um exemplo resolvido mais a única ação que as preenche
> (`v2empty.exampleTag`).

> **Para quem:** qualquer pessoa que acabou de colocar esta UI dentro
> de um checkout do `career-ops` e rodou `bash bin/start.sh`. Nenhum
> conhecimento prévio de career-ops é assumido.

### Sobre o career-ops

[career-ops](https://career-ops.org) é um sistema open source de
busca de emprego que roda como slash commands dentro de qualquer CLI
de programação com IA (Claude Code, Cursor, Codex, OpenCode, Antigravity CLI, Grok Build CLI, Qwen Code, Kimi, GitHub Copilot CLI, Gemini CLI (legacy) — outras CLIs compatíveis com Claude também funcionam pela mesma superfície de slash-commands). Independente de modelo. Avalia cada vaga contra seu CV
com uma rubrica de cinco dimensões mais uma pontuação global holística 0.0–5.0, gera currículos PDF
personalizados e registra cada candidatura localmente na sua máquina.

**Referência canônica (leia na ordem na primeira instalação):**

- [What is career-ops](https://career-ops.org/docs/introduction/what-is-career-ops)
  — o sistema, princípios e inventário de conceitos.
- [Scan job portals](https://career-ops.org/docs/introduction/guides/scan-job-portals)
  — descubra vagas; alimente o Pipeline.
- [Apply for a job](https://career-ops.org/docs/introduction/guides/apply-for-a-job)
  — fluxo completo de envio com leitura de formulário via Playwright.
- [Batch-evaluate offers](https://career-ops.org/docs/introduction/guides/batch-evaluate-offers)
  — pontue 10+ JDs de uma vez via `batch-runner.sh`.
- [Set up Playwright](https://career-ops.org/docs/introduction/guides/set-up-playwright)
  — instale o Chromium + registre o MCP para PDF e preenchimento de
  formulários.
- [How career-ops scores job listings](https://career-ops.org/methodology)
  — a metodologia de pontuação: as cinco dimensões mais uma pontuação global holística, o limiar de 4.0
  para candidatura, e o que o sistema se recusa explicitamente a
  fazer. Também resumido em
  [cvstart.org/methodology](https://cvstart.org/methodology/) no seu
  idioma.

**Princípios fundamentais** (de
[career-ops.org/docs/introduction/what-is-career-ops](https://career-ops.org/docs/introduction/what-is-career-ops)):

- **Open source, de verdade** — MIT, sem tier pago, sem lista de
  espera, sem telemetria, sem contas. O sistema opera sem tiers
  pagos, contas ou telemetria. Contribuições de código passam por
  revisão da comunidade antes da liberação.
- **Soberania de dados** — `cv.md`, `config/profile.yml`, `data/`,
  `reports/`, `interview-prep/` nunca saem do seu notebook a menos
  que você os envie explicitamente. Você roda tudo localmente na sua
  máquina, mantendo total soberania sobre seus dados.
- **Arquitetura agnóstica de IA** — career-ops NÃO empacota um
  modelo. Funciona como comandos dentro de CLIs de programação com
  IA já existentes. Troque de provedor (Anthropic ↔ Gemini ↔ OpenAI)
  e seu histórico de avaliações permanece consistente.
- **Envio controlado por humanos** — career-ops redige as respostas
  e abre o formulário, mas **você clica em Submit**. O sistema nunca
  candidata automaticamente. O sistema fornece estrutura e avaliação;
  humanos mantêm a autoridade final de envio.
- **Busca estruturada** — feito para uma busca de emprego ativa e
  deliberada, com muitas candidaturas; não é uma ferramenta de
  envio único, nem motor de recomendação. O setup leva ~15 minutos
  e assume conforto com terminal.

**O que career-ops NÃO é** (não-objetivos explícitos):

- Não é um auto-aplicador. Não envia formulários por você.
- Não é um reconstrutor de currículos. Ajusta por JD; não inventa
  experiência.
- Não é um otimizador de LinkedIn. Seu perfil é assunto seu.
- Não é uma substituição de planilha escondida atrás de uma UI SaaS.
  Os dados são markdown puro no seu sistema de arquivos.

**Conceitos-chave** (inventário completo — cada artefato que
career-ops toca):

| Conceito | O que é |
|---|---|
| **Mode** | Template de prompt em `modes/<slug>.md`. Built-in: `oferta`, `deep`, `apply`, `pipeline`, `batch`, `contacto`, `followup`, `interview-prep`, `patterns`, `project`, `training`, `ofertas`, `auto-pipeline`, `pdf`, `latex`, `scan`, `tracker`. |
| **Arquétipo** | Perfil de papel-alvo em `config/profile.yml`. A rubrica pondera matches de skills contra o arquétipo ativo — **o campo mais importante de todos**. |
| **Vagas** | `data/pipeline.md` — caixa de entrada de URLs de JD aguardando avaliação. |
| **Acompanhamento** | `data/applications.md` — tabela GFM histórica de cada avaliação + status de candidatura. |
| **Relatório** | `reports/<NNN>-<company>-<DATE>.md` — avaliação A–G completa por JD, com score + legitimidade no cabeçalho. |
| **Scan history** | `data/scan-history.tsv` — log append-only; previne duplicatas entre scans. |
| **Proof points** | Blocos de evidência STAR+R extraídos do `cv.md`, reaproveitados em avaliação, respostas de apply e preparação para entrevista. |
| **JD store** | `jds/jd-<date>-<ts>.txt` — descrições de vagas salvas verbatim durante a avaliação para a trilha de auditoria. |
| **Interview-prep** | `interview-prep/<company>-<role>.md` — briefings de pesquisa profunda e one-pagers por rodada. |
| **Batch additions** | `batch/tracker-additions/*.tsv` — linhas pendentes enfileiradas pelo `batch-runner.sh` para merge no tracker. |

### career-ops vs career-ops-ui (este app)

| | career-ops (CLI) | career-ops-ui (este app) |
|---|---|---|
| Onde roda | dentro do Claude Code / Cursor / Codex / OpenCode / Antigravity CLI / Grok Build CLI / Qwen Code / Kimi / GitHub Copilot CLI / Gemini CLI (legacy) | `http://127.0.0.1:4317` no seu navegador |
| Superfície | slash commands `/career-ops <mode>` | barra lateral com uma página por workflow |
| Preenchimento de formulário | sim, via Playwright MCP | não — gera o checklist, você finaliza no CLI |
| PDF | `generate-pdf.mjs` | `📄 Generate PDF` em `#/cv`, `#/reports/:slug`, `#/evaluate`, `#/deep`, `#/interview-prep` |
| Arquivos de dados | compartilhados com career-ops-ui | compartilhados com career-ops |


career-ops-ui é **adições puras**. Nada dentro de `career-ops/` muda.
Ambas as superfícies compartilham o mesmo `cv.md`,
`config/profile.yml`, `portals.yml`, `data/`, `reports/`,
`interview-prep/`, `modes/`.

### Limiares de ação por score

Quando um JD tem uma avaliação, o score determina o próximo passo
(tabela canônica de
[career-ops.org/docs/introduction/what-is-career-ops](https://career-ops.org/docs/introduction/what-is-career-ops)):

| Score | Próximo passo |
|---|---|
| **≥ 4.5** | Rode `/career-ops apply` — alto fit, candidate-se imediatamente. |
| **4.0 – 4.4** | Candidate-se, ou `/career-ops contacto` para uma introdução calorosa antes. |
| **3.5 – 3.9** | Rode `/career-ops deep` — pesquise empresa / cargo antes de decidir. |
| **< 3.5** | Pule, a menos que tenha uma razão pessoal específica. |


O `#/dashboard` e `#/tracker` do career-ops-ui destacam cada linha
com score igual ou acima de 4.0, para você escolher uma ação sem
re-rodar nada.

### Documentação externa

Referência completa do motor career-ops subjacente (escaneamento,
rubrica de avaliação, processamento em batch, fluxo de apply, setup
do Playwright) em
[career-ops.org/docs](https://career-ops.org/docs):

- [What is career-ops](https://career-ops.org/docs/introduction/what-is-career-ops)
- [Scan job portals](https://career-ops.org/docs/introduction/guides/scan-job-portals)
- [Apply for a job](https://career-ops.org/docs/introduction/guides/apply-for-a-job)
- [Batch-evaluate offers](https://career-ops.org/docs/introduction/guides/batch-evaluate-offers)
- [Set up Playwright](https://career-ops.org/docs/introduction/guides/set-up-playwright)

---

## 1. Início rápido — passo a passo de "criar CV" até "candidatado e mensagem enviada"

Este é o playbook canônico, botão a botão. Siga em ordem na primeira
vez. Cada passo nomeia a rota exata, o botão exato e o que você verá
em caso de sucesso. As seções 2–16 abaixo aprofundam cada fase.

**Perguntar ao guia.** Abra **Perguntar ao guia 💬** (barra lateral, sob Ajuda) e digite uma pergunta — responde apenas deste guia no seu idioma e nunca lê seu currículo. O mesmo assistente fica a um toque de qualquer página: um botão de chat com um robô flutua no canto inferior direito (inferior esquerdo em idiomas da direita para a esquerda); toque para perguntar sem sair do que está fazendo.

> **Lançamento e inicialização com um único comando.** A partir de um
> terminal você pode fazer todo o bootstrap sem tocar na interface:
>
> ```bash
> career-ops-ui setup      # instala dependências → doctor → inicia o servidor
> career-ops-ui init       # escolha o provedor LLM + cole a chave dele (eco suprimido)
> career-ops-ui doctor     # reverifique a qualquer momento (saída 0 ⇔ tudo o que é obrigatório em verde)
> career-ops-ui run        # apenas inicia o servidor em http://127.0.0.1:4317
> career-ops-ui open       # abre + TRAZ PARA FRENTE a aba do painel no seu navegador
> ```
>
> Após `setup`/`run` a aba do navegador é aberta **e trazida para a frente**
> automaticamente (v1.43.0); `career-ops-ui open` faz o mesmo
> sob demanda, então você nunca precisa procurar a aba do painel.
> `NO_OPEN=1` desativa a abertura automática em inícios headless/CI.
>
> `setup` executa toda a cadeia sozinho. `init` grava a chave no
> `career-ops/.env` do projeto pai através do mesmo caminho validado
> que a aba de chaves de API do `#/config` usa, e define
> `LLM_PROVIDER` (`auto` | `claude` | `gemini`), que as rotas ao vivo
> de avaliação / profundo / modo / pipeline automático respeitam. Forma
> para CI:
> `career-ops-ui init --provider claude --anthropic-key sk-ant-… --yes`.
> Prefere a interface? Continue com os passos abaixo.

### A. Setup (faça uma vez, ~5 minutos)

**career-ops-ui deve estar em `career-ops/web-ui/`** (aninhado dentro do projeto career-ops pai). Ele lê seu `cv.md`, `config/` e `data/` da pasta pai via `../` e não funciona de forma independente. Se `career-ops-ui init` não for encontrado após um pull, execute `cd career-ops/web-ui && npm install && npx career-ops-ui init`.

**Passo 1 — Abra o app em `http://127.0.0.1:4317`.** Se não estiver
rodando, num terminal execute `bash bin/start.sh` a partir da raiz do
repositório. O Dashboard (`#/dashboard`) carrega.

**Passo 2 — Clique em `❤ Health` na barra lateral esquerda.** Cada
verificação obrigatória deve estar verde:

- `cv.md`, `config/profile.yml`, `portals.yml` existem
- Chave de API definida (pelo menos uma de `ANTHROPIC_API_KEY` /
  `GEMINI_API_KEY`)
- Playwright instalado (apenas necessário se você for usar Generate
  PDF)

Se algo estiver vermelho, a página informa o arquivo ou variável de
ambiente exata para corrigir. Não prossiga até Health estar verde.

**Passo 3 — Clique em `⚒ App settings` na barra lateral.** Você cai
na aba **{{t:config.tabApi}}**.
- Cole `ANTHROPIC_API_KEY` (preferida — melhor pontuação de
  long-form) e/ou `GEMINI_API_KEY`. Obtenha chaves em
  <https://console.anthropic.com/settings/keys> ou
  <https://aistudio.google.com/apikey>.
- Clique em **💾 Salvar**. Depois clique em **▶ Test Anthropic** (ou
  Gemini) — um round-trip minúsculo confirma que a chave funciona.

**Passo 4 — Mude para a aba `Profile` na mesma página.** Este é o
editor YAML direto de `config/profile.yml`. Edite no mínimo:
- `candidate.full_name` — substitua qualquer placeholder ("Jane
  Smith") pelo seu nome real
- `candidate.email`, `linkedin`, `github` — usados em cover letters
- `target.roles` — os títulos de vaga para os quais você vai se
  candidatar
- `target.comp_total_min_usd` — remuneração total mínima; ofertas
  abaixo são sinalizadas na seção D de cada avaliação
- `target.archetypes` — os padrões de carreira que você aceita
  (campo de maior impacto)

Clique em **💾 Salvar**. O servidor valida o YAML e carimba o cabeçalho
canônico `# Career-Ops Profile Configuration`.

### B. CV (faça uma vez, ~10 minutos)

**Passo 5 — Clique em `✎ CV` na barra lateral.** Duas colunas: editor
à esquerda, preview ao vivo à direita.

**Passo 6 — Escolha um caminho para preencher o editor:**
- **Faça upload de um currículo existente** — clique em
  **📁 Carregar CV**, escolha um arquivo entre
  `.docx / .odt / .rtf / .pdf / .html / .txt / .md`. O
  servidor converte para markdown via pandoc ou pdftotext, sanitiza
  XSS, e coloca o resultado no editor. **Revise a conversão** — PDFs
  especialmente podem perder fidelidade de layout.
- **Cole markdown diretamente** — a área de texto é um editor
  markdown; o painel à direita é o que o LLM (e seu futuro
  recrutador) verá.
- **Dicas de tom:** um bullet = uma conquista com uma métrica.
  Mantenha abaixo de 1500 palavras. Seções nesta ordem: Summary,
  Experience, Projects, Education, Skills.

**Passo 7 — Clique em `💾 Save` (canto superior direito da página CV).**
O servidor sanitiza (`<script>` / `javascript:` / handlers
inline são removidos) e grava `cv.md`. Toast: *"Saved"*.

**Passo 8 (opcional) — Clique em `📄 Generate PDF`.** Roda
`generate-pdf.mjs` no projeto pai (Playwright necessário) e
**o novo PDF é baixado automaticamente** para o seu navegador quando termina.
A lista no rodapé da página mantém cada arquivo gerado anteriormente.

### C. Encontrar vagas (~2 minutos por scan)

**Passo 9 — Clique em `🌐 Busca` na barra lateral.** Confirme que
`portals.yml` lista os boards que te interessam (seção 5 desta
ajuda). Pressione o botão **🌐 Buscar agora**. Um log SSE ao vivo é
transmitido enquanto o scanner percorre Greenhouse / Ashby / Lever /
Workable / SmartRecruiters / Workday (boards em inglês) e hh.ru / Habr Career / Trudvsem / GetMatch / GeekJob (boards russos, se habilitados).

**Passo 10 — Quando o scan terminar, revise os resultados.** Clique
em qualquer tag de empresa para filtrar; clique no ícone ↗ para abrir
a página de carreiras da empresa em uma nova aba. Cada vaga que
sobreviveu ao filtro de título fica enfileirada no Pipeline. Cada
linha de resultado mantém a vaga em duas linhas compactas — o título
em cima e, embaixo, uma linha de detalhes com ícones pequenos (encaixe
do título, boost de nível, pontuação de match, fonte e data) — e
listas longas de resultados são paginadas.

### D. Pontuar as ofertas (~30 segundos por JD)

**Passo 11 — Clique em `Pipeline` na barra lateral.** Você vê cada
URL que o scanner enfileirou. Clique em uma entrada para visualizar o
JD inline.

**Passo 12 — Clique em `▶ Evaluate` ao lado de qualquer JD.** Isso
salta para `#/evaluate`. Com uma chave de API configurada, roda ao
vivo; sem uma, você recebe um prompt manual para colar no seu próprio
LLM. O modo ao vivo produz uma **pontuação 0–5** contra o seu CV nas
seções A–G (Papel / Empresa / Remuneração / Risco / Stretch / Fit
cultural / Veredito). Save cai em `reports/<date>-<slug>.md`.

**Passo 13 — Clique em `Reports` na barra lateral** e revise a
avaliação mais recente. Qualquer coisa abaixo do seu
`comp_total_min_usd` é sinalizada em vermelho na seção D. Qualquer
coisa com `Verdict: pursue` é sua short-list.

### E. Decidir e pesquisar a fundo a empresa shortlisted (~3 minutos)

**Passo 14 — Escolha uma vaga que valha a pena perseguir. Clique em `Deep research` na barra lateral.**
Digite o nome da empresa e o
cargo. O modelo produz um briefing de empresa em 7 seções (missão,
notícias recentes, stack tecnológico, sinais de contratação,
benchmarks de remuneração, riscos, ângulo recomendado). Save cai em
`interview-prep/<company>-<role>.md`.

### F. Candidatar (~5 minutos por candidatura)

**Passo 15 — Clique em `Apply checklist` na barra lateral.** Cole a
URL da vaga + JD. O assistente gera um checklist de envio passo a
passo:
- Rascunho de cover letter personalizado (usa seu `cv.md` +
  `profile.yml`)
- Palavras-chave específicas para espelhar do JD
- Arquivos a anexar (PDF do CV — veja passo 8)
- Onde se candidatar (a URL canônica de carreiras, não redirects de
  agregadores)
- Lembrete: **NUNCA auto-envie** — a revisão final e o envio são
  sempre manuais.

**Passo 16 — Abra a página de carreiras em uma nova aba.** Use a
checklist de apply como sua lista de tarefas. Envie pelo formulário
real da empresa. Anexe o PDF que você gerou no passo 8.

**Passo 17 — Aborde uma pessoa real.** Abra o modo **Contato**
(`#/contacto` na barra lateral). O modelo redige uma mensagem curta
de LinkedIn / email personalizada para o briefing de empresa do
passo 14. Personalize a abertura (um detalhe específico do seu
briefing de deep research). Envie.

### G. Rastrear e dar follow-up (contínuo)

**Passo 18 — Clique em `Tracker` na barra lateral** e adicione uma
linha para a candidatura: empresa, cargo, score, status `Applied`,
link para o relatório, link para o briefing de deep research. A data
é preenchida automaticamente.

**Passo 19 — Uma semana depois: abra o modo `Follow-up`**
(`#/followup`). Redige um e-mail educado de check-in referenciando a
candidatura original. Envie. Atualize o status do tracker para
`Followed up`.

**Passo 20 — Quando receber um convite de entrevista, rode o modo `Interview prep`** (`#/interview-prep`).
Gera preparação direcionada
para a empresa específica + estágio (system design / behavioral /
coding). Puxa do briefing de deep research automaticamente.

**Passo 21 — Conseguiu a oferta? Atualize o status do Tracker para `Offer`** e revisite a seção de remuneração do seu relatório de
avaliação — seu número mínimo de aceitação está lá.

### TL;DR — a ordem da barra lateral coincide com o workflow

`Health → App settings → Profile → CV → Scan → Pipeline → Evaluate
→ Reports → Deep research → Apply checklist → Outreach → Tracker
→ Follow-up → Interview prep → Activity log`

A barra lateral agrupa essas mesmas páginas por fase (**Busca** →
**Decisão** → **Aplicação** → …), então a ordem do workflow e a ordem
do menu permanecem iguais; **Cmd/Ctrl+K** abre o **Menu de comandos**
(`nav.v2.palette`) se você preferir digitar três letras a percorrer a
lista. É isso. 21 passos, botão a botão, do zero à oferta.

### Auto-pipeline de um clique (`#/auto`) — o atalho de 21 passos

Para pontuar rápido uma vaga específica, pule o passo a passo. **Barra lateral → ✨ Auto-pipeline** (ou o botão ✨ no Dashboard): cole a URL, pressione **Enter** ou **Executar auto-pipeline** (`auto.run`), e o servidor roda toda a cadeia numa passagem observável:

1. **Validar URL** (`auto.step.validate`) — verificação SSRF-segura
   (`isValidJobUrl`); rejeita loopback / `file:` / IPs privadas /
   caracteres de script.
2. **Buscar a descrição** (`auto.step.fetch`) — `safeGet` (DNS fixado,
   redirects revalidados) baixa + saneia a JD.
3. **Avaliar contra seu CV** (`auto.step.evaluate`) — Anthropic
   (preferencial) → fallback Gemini → prompt manual sem key.
4. **Salvar relatório** (`auto.step.report`) — grava
   `reports/<slug>.md` com score + legitimidade no cabeçalho.
5. **Adicionar ao tracker** (`auto.step.tracker`) — adiciona uma linha
   em `data/applications.md`.

O feedback é um **stepper** vertical (cada passo acende em
running → done / failed; `aria-current` marca o passo ativo e uma
live-region educada para leitores de tela anuncia cada transição). No
sucesso, o cartão de resultado linka direto ao relatório salvo
(**Ver relatório**, `auto.viewReport`) e ao **acompanhamento**
(`auto.viewTracker`). Um passo falho é marcado em vermelho com sua
mensagem e o botão reabilita, para você corrigir a URL e tentar de
novo sem recarregar. Iniciar uma nova execução enquanto outra ainda
roda é seguro: a execução mais antiga se marca
**Substituído — uma execução mais recente foi solicitada** (`auto.superseded`) em vez de
gastar duas vezes com uma resposta obsoleta.

A página vazia é honesta quanto ao seu único campo: a etiqueta
**Exemplo** e o botão **Testar com uma URL de exemplo**
(`v2empty.auto.tryExample`) preenchem o input com uma vaga de amostra
— **nada roda até você pressionar Executar** (`v2empty.auto.hint`),
então explorar não custa nada. **Sem API key?** Modo manual: passos 3–5 colapsam e você recebe um prompt para copiar. Linkável: `#/auto?url=<enc>&go=1` auto-inicia.
> **CLI (v1.38.0).** Um comando faz a cadeia: `career-ops-ui setup`. Verbos: `career-ops-ui doctor` (checagem env/chaves/tooling — mesmo motor do Health; exit 1 se falhar algo obrigatório), `career-ops-ui run`, `career-ops-ui init` (assistente provedor+chave, v1.39.0).
> **Provedores (v1.39.0).** A aba API-keys adiciona um select `LLM_PROVIDER` (`auto`=Anthropic→Gemini · `claude` · `gemini`) e um campo `OPENAI_API_KEY` (lado Codex/OpenCode CLI). `career-ops-ui init` é o assistente interativo.
>
> **Provedores (v1.57.0).** A eval ao vivo headless abrange **Anthropic → Gemini → OpenAI → Qwen → OpenRouter → GitHub Models → Hermes → DeepSeek → GLM (Z.ai) → Kimi (Moonshot) → MiniMax → Mistral → Grok (xAI) → Together → Fireworks → Ollama → BytePlus Ark → Volcengine Ark** (ordem `auto`; `LLM_PROVIDER` fixa um). **OpenRouter** — uma `OPENROUTER_API_KEY` dá acesso a mais de 300 modelos; o dropdown `OPENROUTER_MODEL` carrega o catálogo ao vivo da OpenRouter (proxy no servidor, fallback curado offline). Também corrigido: chaves coladas com quebra de linha / espaços são aparadas antes de validar, então `/#/config` não mostra mais «validation failed» para nenhum provedor.



---

## 2. Configurações do app e chaves de API (`#/config`)

> **Novidades v1.55 → v1.56.** Sem chave LLM, um banner vermelho em cada tela explica que ⚡ Executar ao vivo está em modo de prompt manual e leva aqui; com uma chave vira um chip discreto com o provedor ativo. Antes de cada botão ⚡ Executar ao vivo (`#/auto`, `#/evaluate`, `#/deep`, modos) aparece um custo estimado honesto (ex.: "Custo estimado: OpenAI gpt-5-codex · ~$0.04/eval", ou sem custo de API no modo manual). `#/scan` recolhe filtros secundários atrás de um disclosure **Filtros avançados**; `#/tracker` adiciona chips de funil clicáveis + paginação de servidor opcional; `#/pipeline` virtualiza acima de 1000 linhas.

**Ferramentas CLI de IA.** A aba **Ferramentas CLI de IA** mostra quais CLIs de agente (Claude Code, Cursor, Codex, Gemini, OpenCode, Copilot, Qwen, Antigravity, Kimi CLI, Grok Build CLI) estão instaladas no servidor — uma varredura do PATH somente leitura, sem executá-las. **Aparência → Mostrar logos de empresa** (desativado por padrão) mostra o favicon de cada empresa na tabela de varredura, obtido do próprio domínio (nunca um serviço de terceiros).

Duas abas:

1. **{{t:config.tabApi}}** — edita o `.env` do projeto pai a partir
   do navegador (mesmo arquivo que os scripts Node do career-ops leem
   na inicialização). A aba também oferece seletores de modelo por
   provedor — `OPENAI_MODEL` (OpenAI/Codex) ao lado de
   `ANTHROPIC_MODEL` e `GEMINI_MODEL`.
2. **Perfil** — editor YAML direto de `config/profile.yml`. Save
   carimba o cabeçalho canônico `# Career-Ops Profile Configuration`.

Um save em qualquer aba propaga imediatamente — sem reinício do
servidor.

**Configurar seu provedor LLM (passo a passo).** A ⚡ avaliação ao vivo do web UI roda *headless* e usa uma chave de API. Funciona via "OR" — defina **qualquer uma** destas e já funciona; com várias definidas, `auto` as prefere nesta ordem: Anthropic → Gemini → OpenAI → Qwen → OpenRouter → GitHub Models → Hermes → DeepSeek → GLM (Z.ai) → Kimi (Moonshot) → MiniMax → Mistral → Grok (xAI) → Together → Fireworks → Ollama → BytePlus Ark → Volcengine Ark. (o próprio career-ops é agnóstico de CLI — você também o roda dentro de Claude Code, Cursor, Codex, Gemini, OpenCode, Antigravity, Grok Build, Qwen, Copilot ou Kimi; isso é separado desta chave headless.)

1. Abra `#/config` → a aba **{{t:config.tabApi}}**.
2. Escolha seu provedor em **`LLM_PROVIDER`**: `auto` (usa a chave que estiver definida), ou force um com `claude` / `gemini` / `openai` / `qwen`.
3. Preencha a chave + modelo do provedor que você escolheu:
   - **Anthropic** — defina `ANTHROPIC_API_KEY` (console.anthropic.com), opcionalmente `ANTHROPIC_MODEL` (default `claude-sonnet-4-6`).
   - **Gemini** — defina `GEMINI_API_KEY` (aistudio.google.com/apikey), opcionalmente `GEMINI_MODEL` (default `gemini-3.6-flash`).
   - **OpenAI** — defina `OPENAI_API_KEY` (platform.openai.com), opcionalmente `OPENAI_MODEL` (default `gpt-5-codex`).
   - **Qwen** — defina `QWEN_API_KEY` (Alibaba Model Studio / DashScope, dashscope.console.aliyun.com), opcionalmente `QWEN_MODEL` (default `qwen-max`). Para o endpoint da China continental defina `QWEN_BASE_URL` no `.env` cru.
4. Clique em **Salvar**. As chaves são escritas no `.env` do projeto pai; a mudança surte efeito imediatamente — sem reinício do servidor.
5. Verifique em `#/evaluate`: cole uma URL/descrição de vaga e pressione **⚡ Executar ao vivo**. O cabeçalho do resultado mostra qual provedor rodou (`anthropic` / `gemini` / `openai` / `qwen`). Sem nenhuma chave definida → você recebe o prompt manual de copiar-colar.

Os segredos são mascarados após salvar e nunca logados. Campos de id de modelo (`*_MODEL`) não são secretos.

### Aba Profile

> **v1.32.0 — formulário por campos.** A aba Profile não é mais um textarea de YAML bruto: agora é um formulário com seções recolhíveis **Candidato / Narrativa / Remuneração**. Ao salvar envia apenas os 14 caminhos escalares modelados; o servidor faz **merge** em `config/profile.yml`, então seus `archetypes`, `proof_points` e chaves próprias **são preservados intactos**. Trade-off: o save por campos re-serializa o YAML e **perde comentários `#`** — use o disclosure **Advanced: edit raw YAML** no fim da aba para preservá-los ou editar arrays aninhados.
> **v1.35.0 — editores de arrays.** Editores add/remove para **Vagas-alvo** e **Superpoderes** (listas de texto), **Arquétipos** (name/level/fit) e **Proof points** (name/url/hero-metric). Mesma garantia merge-not-replace; esvaziar uma lista remove a chave de forma limpa.
> **v1.54.3 — aba Modes como formulário estruturado.** `modes/_profile.md` não é mais um editor de markdown por seção: agora é um formulário derivado do esquema documentado. Seções de lista — **Target Roles / Adaptive Framing / Comp Targets** — são campos de linha repetíveis (adicionar/remover linhas); seções de prosa — **Exit Narrative / Location Policy** — são textareas rotuladas; qualquer seção desconhecida ou não-lista cai para um textarea rotulado verbatim. Salvar **continua fazendo merge por seção** — preâmbulo, seções intactas e seções próprias preservados byte a byte. Permanece o disclosure *Advanced: raw markdown* para editar o arquivo inteiro: adicionar/remover seções ou editar o preâmbulo.




- A área de texto mostra o `config/profile.yml` atual verbatim.
- Edite e clique em **💾 Salvar**. O servidor valida o YAML (precisa
  ser um mapping, precisa conter `candidate`) e grava o arquivo.
- Um cabeçalho `# Career-Ops Profile Configuration` é adicionado se
  estiver ausente.
- O resumo somente-leitura em `#/profile` é o companheiro visual.

### Chaves reconhecidas

As chaves mais frequentemente necessárias. É uma seleção, não o registro: `#/config` lista **todas** as chaves reconhecidas, agrupadas e com uma dica em cada uma.

| Chave | O que faz | Onde obter |
|---|---|---|
| `ANTHROPIC_API_KEY` | Habilita chamadas live ao SDK Anthropic. Preferida quando Anthropic + Gemini estão ambas configuradas — melhor saída estruturada long-form para pontuação de JD e deep research. | <https://console.anthropic.com/settings/keys> |
| `ANTHROPIC_MODEL` | Sobrescreve o default `claude-sonnet-4-6`. Experimente `claude-opus-4-7` para raciocínio mais pesado, `claude-haiku-4-5-20251001` para barato-e-rápido. | — |
| `GEMINI_API_KEY` | Fallback quando não há chave Anthropic. Usado por `gemini-eval.mjs` no modo `oferta`. Free tier funciona para baixo volume. | <https://aistudio.google.com/apikey> |
| `GEMINI_MODEL` | Sobrescreve o modelo Gemini default. | — |
| `PORT` | Porta de bind do Express. Default 4317. | — |
| `HOST` | Endereço de bind. Default `127.0.0.1`. Configurar `0.0.0.0` expõe a UI na LAN — **sem gate de auth ainda**, veja o doc de Production-readiness. | — |

### Comportamento

- **Leitura** (`GET /api/config`) retorna cada chave reconhecida.
  Chaves secretas (`ANTHROPIC_API_KEY`, `GEMINI_API_KEY`) são
  **mascaradas** — você vê `sk-ant•••••••a1b2`, nunca o valor
  completo.
- **Salvar** (`POST /api/config`) valida cada valor, grava em
  `<parent>/.env`, e aplica imediatamente ao processo em execução.
  Sem reinício.
- **Valor vazio deleta** a chave — a configuração volta a *não definida* e o padrão do projeto passa a valer de novo.
- **Os dropdowns começam com «Usar o padrão (…)».** Escolhê-lo significa que a chave **não está** no `.env`: o app usa o padrão do projeto e você continuará recebendo o novo sempre que o projeto mudá-lo. Escolher esse mesmo valor na lista abaixo o **fixa** — ele permanece mesmo depois que o padrão mudar.
- **Um campo que você nunca toca nunca é gravado.** Um campo não definido mostra o padrão para você ver o que o servidor usará; esse valor exibido não é salvo a menos que você edite o campo.
- **Salvar informa o que mudou.** O aviso conta as chaves gravadas *e* as removidas, então limpar um campo mostra `· 1`, não `· 0`.

### Botões de smoke-test

Após salvar, clique em **▶ Test Anthropic** ou **▶ Test Gemini** —
ambos disparam um prompt minúsculo (≤256 tokens de saída) para você
gastar essencialmente nada confirmando que a chave está conectada
corretamente. Retorna uma amostra de ~200 caracteres em caso de
sucesso.

### Doutor de configuração — detecte um CV ou perfil incompleto

A aba **Doutor de configuração** em `#/config` executa uma verificação somente leitura de que seu `cv.md` e seu `config/profile.yml` estão de fato preenchidos, e avisa quando sobram dados de exemplo ou de espaço reservado, ou métricas fixadas à mão nos seus arquivos de prompt (`modes/_shared.md`, `modes/_writing.md`, `batch/batch-prompt.md`). Ela separa os **erros** (falta algo que o pipeline precisa, como não haver `cv.md`) dos **avisos** (ainda há dados de exemplo, um CV curto demais, uma métrica suspeita). Nada é escrito e nada é enviado a lugar nenhum — ela apenas lê e relata. Toque em **Verificar de novo** depois de editar esses arquivos. Numa instalação isolada sem o projeto pai, a aba mostra em vez disso uma linha esmaecida de "indisponível".

---

## 3. Perfil (`#/profile` — também acessível como `#/settings`)

Vista somente-leitura em card de `config/profile.yml`.
**Para editar**, vá em **App settings → aba Profile** (`#/config` →
Profile). Saves caem no mesmo arquivo; esta página faz re-parse no
reload.

Os campos que mais importam:

- `candidate.full_name` — usado em cada prompt.
  **Substitua o template `Jane Smith`** antes de escanear qualquer coisa de
  verdade, ou suas cover letters geradas sairão sob o nome
  placeholder.
- `candidate.email`, `linkedin`, `github` — referenciados na geração
  de cover letter e na checklist de apply.
- `target.roles` — títulos de vaga aceitos. O filtro positivo do
  scanner usa isso implicitamente (via `portals.yml::title_filter`).
- `target.comp_total_min_usd` — remuneração total mínima. A seção D
  de cada avaliação sinaliza ofertas abaixo disso.
- `target.archetypes` — o *campo mais importante*. Estes são os
  padrões de carreira que você aceita (ex.: `Tech-Lead-Backend`,
  `Founding-Engineer`, `Data-Platform`). Cada JD é comparado contra
  eles e o arquétipo de melhor fit aparece no cabeçalho do report.

A página Health expõe uma verificação **Profile customized** que
falha enquanto `full_name` coincidir com um nome placeholder
conhecido.

---

## 4. CV (`#/cv`)

Fonte única da verdade para cada avaliação, deep research e cover
letter. Vive em `cv.md` na raiz do projeto pai.

### Opções de edição

- **Cole diretamente** — a área de texto à esquerda é um editor
  markdown. O painel à direita espelha o que o LLM (e seu futuro
  recrutador) verá.
- **📁 Carregar CV** — escolha um arquivo local em qualquer destes
  formatos e o servidor converte para markdown para você:
  - **Formatos de texto** — `.md`, `.markdown`, `.txt`, `.html`,
    `.htm` passam direto (HTML vai via pandoc → GFM markdown).
  - **Formatos Office** — `.docx`, `.odt`, `.rtf` são
    convertidos via **pandoc** (`brew install pandoc` no macOS,
    `apt install pandoc` no Linux).
  - **PDF** — `.pdf` é extraído via **pdftotext** do Poppler
    (`brew install poppler` / `apt install poppler-utils`).
  - O markdown convertido cai no editor; clique em **💾 Salvar** para
    persistir. O resultado é sanitizado (mesmo strip de XSS do
    paste).
  - Limite rígido: **10 MB** por upload. Arquivos maiores → 413.
- **A partir do LinkedIn** — caminho mais fácil: abra o Claude Code
  no projeto pai, rode `/career-ops`, cole a URL do seu LinkedIn e
  peça `extract my CV from this and write it to cv.md`.

### O que é sanitizado

No servidor, cada PUT em `/api/cv` passa por `stripDangerousMarkdown`:

- Tags `<script>`, `<iframe>`, `<object>`, `<embed>`, `<svg>`,
  `<style>`, `<form>` — removidas inteiramente.
- Handlers inline de evento (`onclick=`, `onerror=`, etc.) —
  removidos.
- Esquemas de URI `javascript:`, `vbscript:`, `data:text/html` —
  neutralizados.

A resposta inclui `sanitized: true` sempre que algo acima foi
removido, para você saber se a origem tinha algo nocivo.

Tamanho máximo do corpo: 1 MB. Qualquer coisa maior retorna 413.

### Outros botões

- **sync-check** — roda `cv-sync-check.mjs` no projeto pai.
  Sinaliza inconsistências: um projeto listado no seu CV mas não nos
  arquétipos de `data/applications.md`, etc.
- **📄 Gerar PDF** — faz streaming de `generate-pdf.mjs`. A saída
  cai em `output/*.pdf`. Requer Playwright (a página Health mostra se
  está instalado nos `node_modules` do pai). Quando a geração
  termina, o PDF **mais novo** é baixado automaticamente para a sua
  pasta de Downloads padrão; a lista na página mantém cada arquivo
  gerado anteriormente.

### Dicas de tom / formato

- Um bullet = uma conquista com uma métrica.
  *"Reduzi a latência p99 em 38%"* bate *"melhorei a performance"* em
  qualquer rubrica de avaliação.
- Seções nesta ordem: **Resumo** (3–5 linhas), **Experiência**
  (cronologia reversa), **Projects** (no máximo 5), **Educação**,
  **Habilidades** (deduplicado, sem sopa de buzzwords).
- Mantenha abaixo de 1500 palavras. A rubrica de pontuação usa
  informação densa; um CV inflado é penalizado por ruído.

---

## 5. Portais e fontes (`portals.yml`)

A configuração do scanner vive em `portals.yml` na raiz do projeto
pai. Três seções importam. As três seções da SPA (abaixo) batem com
o schema canônico de career-ops.org de
[scan-job-portals](https://career-ops.org/docs/introduction/guides/scan-job-portals)
1:1.

> **Atalho:** a URL `#/portals` agora resolve direto para **Configurações da aplicação**
> e (quando há uma fonte regional configurada) salta para
> o grupo **Fontes regionais** — então um link `#/portals` salvo nos
> favoritos ou digitado não dá mais 404 (v1.42.0).

### `title_filter`

```yaml
title_filter:
  positive: [backend, engineer, senior, tech lead, golang, php]
  negative: [junior, intern, frontend, ios, android, java]
  seniority_boost: [Senior, Staff, Lead, Principal]
```

Uma vaga escaneada passa quando seu título contém **pelo menos uma palavra-chave positiva**
E **nenhuma das palavras-chave negativas**.
Ajuste os dois. As palavras-chave são substrings case-insensitive.

`seniority_boost` é a terceira chave do title-filter. Palavras-chave
listadas aqui não filtram nada — empurram vagas correspondentes para
o topo dos resultados, então um "Senior Backend Engineer" fica acima
de um "Engineer". Default: `["Senior", "Staff", "Lead"]`. Ajuste
para combinar com como seus papéis-alvo são titulados.

Comece com 3–5 palavras-chave positivas para clareza; amplie depois.

**`content_filter` (opcional — web-ui 1.75.0, parent #974).** Uma irmã de nível superior do `location_filter` com as mesmas listas de palavras-chave `positive` / `negative`, mas comparada com o texto da **descrição / snippet** de uma vaga em vez da localização:

```yaml
content_filter:
  positive: ["python", "machine learning"]
  negative: ["security clearance", "on-site only"]
```

Semântica idêntica ao `location_filter`: sem a chave → tudo passa; uma vaga com descrição **vazia/ausente** passa (dado faltante não é penalizado); um match em `negative` → rejeitada; `positive` vazio → passa; `positive` não vazio → precisa casar ao menos uma palavra-chave (substring case-insensitive). Aplicado tanto pela varredura ATS quanto pelas regionais. Apenas fontes que entregam uma descrição/snippet (ex.: RSS) são afetadas — toda outra vaga passa — então habilitá-lo nunca descarta silenciosamente linhas de fontes que não carregam corpo. Use-o para descartar uma vaga que passou pelo filtro de título mas cujo corpo revela um deal-breaker.

### `location_filter` (opcional — web-ui 1.33.0, parent #570)

```yaml
location_filter:
  allow:
    - "Remote"
    - "United States"
    - "Atlanta"
  block:
    - "India"
    - "London"
    - "Germany"
```

Filtra as vagas escaneadas pela **localização** (substring, sem diferenciar maiúsculas), aplicado pela varredura ATS e pela regional. Semântica idêntica ao `scan.mjs` canônico do career-ops:

- Sem `location_filter` → todas as localizações passam (padrão).
- Localização vazia/ausente → passa (dado faltante não é penalizado).
- Match em `block` → **rejeitada** (block tem precedência sobre allow).
- Uma correspondência em `always_allow` → **passa** mesmo quando um `block` também corresponde — a válvula de escape para strings de localização multipaís (v1.248.1).
- Uma correspondência em `block_hard` → **rejeitada**, e `always_allow` não pode sobrepor isso.
- `allow` vazio → passa (block já filtrou).
- `allow` não vazio → precisa casar **ao menos uma** palavra-chave.

Chave de nível superior em `portals.yml` (irmã de `title_filter`, não aninhada em `russian_portals`).

### `years_min` (opcional — web-ui 1.262.0)

```yaml
years_min: 3
```

Descarta vagas cuja descrição declare uma experiência mínima abaixo do seu limite. O parser lê apenas requisitos declarados — uma vaga sem número declarado sempre passa (nunca descartada por suposição). As linhas descartadas são registradas em `data/scan-history.tsv` como `skipped_experience`, um status observacional que nunca fixa uma URL, então a vaga reaparece num scan posterior.

### `search_queries`

```yaml
search_queries:
  - name: "Greenhouse — Rails Engineer"
    query: 'site:job-boards.greenhouse.io "Rails Engineer" OR "Ruby on Rails" remote'
    enabled: true
  - name: "Ashby — Senior Backend"
    query: 'site:jobs.ashbyhq.com "Senior Backend" remote'
    enabled: false
```

`search_queries` movem o scan Option B com IA (`/career-ops scan`
dentro do Claude Code / Cursor / Codex). Eles NÃO são executados pelo
`npm run scan` in-process (que só bate em APIs públicas dos boards).
Use-os quando quiser descobrir papéis em empresas ainda não em
`tracked_companies`. Defina `enabled: false` para manter uma entrada
sem executá-la.

### `tracked_companies`

```yaml
tracked_companies:
  - { name: Stripe,     enabled: true, careers_url: https://job-boards.greenhouse.io/stripe }
  - { name: Linear,     enabled: true, careers_url: https://jobs.ashbyhq.com/linear }
  - { name: JetBrains,  enabled: true, careers_url: https://jobs.lever.co/jetbrains }
```

Campos obrigatórios por entrada: `name` e `careers_url`. Opcional:
`api` (endpoint explícito Greenhouse / Ashby / Lever / Workable /
SmartRecruiters / Workday), `enabled: true|false` para
incluir/excluir sem deletar a entrada. O scanner ATS detecta o ATS
pelo padrão da URL (`job-boards.greenhouse.io/<slug>` → Greenhouse,
etc.) e busca a boards-api pública de cada empresa diretamente.
Empresas sem um ATS reconhecível são puladas (o card **Active Companies**
em `/#/scan` as mostra em cinza com `○`).

**Fixando um tenant do Personio (v1.237.0).** Muitas empresas incorporam
seu board do Personio como um **iframe** em uma página de carreiras com
marca própria, então `careers_url` aponta para o domínio da própria
empresa enquanto o feed na verdade vive em `<slug>.jobs.personio.de`. Sem
um pin, esses boards não resolvem para nada. Informe o slug do tenant
explicitamente e ele tem prioridade sobre `careers_url`:

```yaml
tracked_companies:
  - { name: Acme, enabled: true, provider: personio, personio: acme, careers_url: https://acme.com/careers }
```

O slug tem charset restrito (letras, dígitos e hífens, sem começar com
hífen, no máximo 63 caracteres) e a URL resultante ainda passa pela mesma
allowlist de hosts e verificação HTTPS — um slug contendo um ponto, uma
barra, `@` ou `:` é recusado e a entrada volta para `careers_url`.

**Exibindo o tipo de emprego no título (Jobstreet / SEEK, v1.237.0).**
Ative com `appendWorkType` e os tipos de emprego do anúncio são anexados
ao título, para que filtros de título e o triage possam vê-los no
momento do scan. Desligado por padrão:

```yaml
tracked_companies:
  - name: Acme
    enabled: true
    provider: jobstreet
    jobstreet: { siteKey: AU-Main, appendWorkType: true }   # → "Strategy Consultant [Part time]"
```

`siteKey` seleciona o mercado: `ID-Main` (id.jobstreet.com), `SG-Main`,
`MY-Main`, `HK-Main` (hk.jobsdb.com), `AU-Main` (au.seek.com, www.seek.com.au) e
`NZ-Main` (nz.seek.com, www.seek.co.nz). O link da vaga é construído por mercado —
apenas os hosts indonésios usam o prefixo de locale `/id/`, então um
link construído para qualquer outro mercado com ele retorna 404
(corrigido na v1.237.0).

### `rss` (RSS / Atom boards)

```yaml
tracked_companies:
  - { name: LaraJobs, enabled: true, provider: rss, rss: https://larajobs.com/feed }
  - { name: WeWorkRemotely, enabled: true, provider: rss, rss: https://weworkremotely.com/remote-jobs.rss }
  - { name: FreshRemoteRoles, enabled: true, provider: rss, rss: https://freshremoteroles.com/feeds/directions/engineering.xml }
```

Aponte o scanner para qualquer portal de vagas que publique um feed RSS/Atom (LaraJobs, WeWorkRemotely, RemoteOK, golangprojects, …) adicionando uma entrada com `provider: rss` e uma chave `rss:` (ou `feed_url:`) — **sem mudanças de código**. O adaptador RSS analisa cada `<item>` (CDATA + entidades HTML, títulos/empresas sem tags), normaliza para uma vaga e executa o mesmo fluxo `title_filter` / `location_filter` + dedup + acréscimo ao pipeline das fontes ATS. Em seguida, **RSS** aparece como fonte selecionável no menu de filtro de `#/scan`. (web-ui v1.62.x)


### `telegram_channels` (canais públicos do Telegram com vagas)

```yaml
telegram_channels:
  enabled: true
  max_posts: 100          # default cap per channel (hard cap 300)
  channels:
    - { name: "PHP jobs", channel: rabotaphp }
    - { name: "Salary PM", channel: salary_pm, max_posts: 50 }
```

Varra qualquer canal **público** do Telegram apenas listando-o aqui — sem token de bot nem chave de API. Cada canal é lido da sua prévia pública `https://t.me/s/<canal>`, que é HTML renderizado no servidor. `channel:` aceita qualquer forma (`rabotaphp`, `@rabotaphp` ou um link `t.me/…` completo); `max_posts:` limita quantos posts recentes são lidos (padrão 100, teto rígido 300). Os canais ficam em seu próprio bloco de nível superior, e não em `tracked_companies`, porque um canal não é um empregador e não tem URL de carreiras a detectar.

**Um post de canal é prosa, não um registro de vaga** — não há campos estruturados. A fonte tira o título da primeira linha substantiva, lê empresa / local / faixa salarial apenas de rótulos explícitos (`Компания:`, `Локация:`) e deixa o texto completo na descrição. Separar vagas reais de anúncios e digests é trabalho do seu `title_filter`. Um canal privado ou inexistente é reportado como **erro**, nunca como “sem vagas”. Depois disso, **Telegram** aparece como fonte selecionável no filtro de `#/scan`. (web-ui v1.228.0)


### `russian_portals`

```yaml
russian_portals:
  sources: ["hh", "habr", "trudvsem", "getmatch", "geekjob"]      # ou apenas um
  area: 113                 # 1=Moscou, 2=SPb, 113=Rússia, 1001=remoto
  per_page: 50
  only_remote: false
  queries:
    - "Senior PHP"
    - "Senior Go"
    - "Тимлид PHP"
```

`queries` são matches case-insensitive de substring contra títulos de
vagas em hh.ru e Habr Career.
**Cuidado com sobreposição com a lista negativa** — se `"Senior PHP"` está em `queries` mas `"php"` acaba
em `title_filter.negative`, o scan retornará zero resultados e o
console te avisará sobre o conflito.


### Configurar os portais russos — guia detalhado

v1.29.0 inclui 5 adaptadores russos. Dois não precisam de nada além do UA padrão (`habr-career`, scraping HTML; `trudvsem`, API open-data do governo — sem key, sem barreira geográfica). Dois são scrapers HTML de portais técnicos (`getmatch`, `geekjob` — também sem key). Um é a API canônica do hh.ru, que pode retornar 403 a partir de IPs fora da Rússia, a menos que você configure a variável `HH_USER_AGENT` via **App settings → {{t:config.tabApi}}** (ou rode o servidor a partir de IP russo / VPN).

#### Inventário de fontes

| Chave | Rótulo | Tipo | Auth | Restrição geográfica |
|---|---|---|---|---|
| `hh` | hh.ru | JSON API | `HH_USER_AGENT` opcional | IPs não-RU podem 403 |
| `habr` | Habr Career | HTML | nenhum | nenhuma |
| `trudvsem` | Trudvsem | JSON API (open-data) | nenhum | nenhuma |
| `getmatch` | GetMatch | HTML | nenhum | nenhuma |
| `geekjob` | GeekJob | HTML | nenhum | nenhuma |

#### Passo 1 — Abra `portals.yml`

O arquivo fica na raiz do projeto pai `career-ops/` (NÃO dentro de `web-ui/`). Se ainda não existir, copie o exemplo que vem com o projeto pai:

```bash
# from the parent career-ops/ root (NOT web-ui/)
cp templates/portals.example.yml portals.yml
$EDITOR portals.yml
```

#### Passo 2 — Habilite as 5 fontes

Adicione ou atualize o bloco `russian_portals` listando todas as fontes que quer escanear. A ordem não importa; o scanner percorre na ordem do registry.

```yaml
russian_portals:
  sources: ["hh", "habr", "trudvsem", "getmatch", "geekjob"]
  area: 113                  # 1=Moscow, 2=SPb, 113=Russia, 1001=remote
  per_page: 50               # how many vacancies per query per source
  only_remote: false         # set true to keep only remote postings
  queries:
    - "Senior PHP"
    - "Senior Go"
    - "Backend Senior"
    - "Тимлид PHP"
```

#### Passo 3 — Ajuste queries e filtros

`queries` são as strings que o scanner usa para buscar em cada fonte. Cada query roda uma vez por fonte — 4 queries × 5 fontes = 20 chamadas por scan. Mantenha a lista focada (3–7 queries) para que o scan fique abaixo do minuto. `area` é o código de região do hh.ru (as outras fontes ignoram). `per_page` limita quantas vagas cada fonte retorna por query. `only_remote: true` filtra remoto a nível de adaptador (a tabela de resultados ainda tem chip Remoto próprio).

#### Erros comuns

**Colisão com lista negativa.** Se uma palavra de query (`"php"`, `"senior"`) também está em `title_filter.negative`, todos os resultados são filtrados antes de você ver. O scanner emite aviso stderr em tempo de scan — procure pela linha `⚠ config: query "Senior PHP" contains "php" which is in the negative list`. Resolva removendo a palavra de `negative`:

```yaml
title_filter:
  positive: [backend, senior, lead, php, go, golang, python]
  negative: [junior, intern, frontend, ios, android]
russian_portals:
  queries:
    - "Senior PHP"     # OK — "php" no longer in negative list
    - "Senior Go"
```

#### Desativar uma fonte temporariamente

Para desabilitar uma fonte sem apagar seus dados, basta remover sua chave de `sources`:

```yaml
russian_portals:
  sources: ["hh", "habr", "trudvsem"]   # only 3 of 5 sources will run
```

#### Verificar a configuração

Depois de salvar `portals.yml`:

```bash
# 1. Save portals.yml.
# 2. In the SPA, switch to #/scan.
# 3. Click 🌐 Scan now.
# 4. Watch the SSE log for the per-source line per query:
#       "Senior PHP"
#         hh.ru    18
#         habr     21
#         trudvsem  3
#         getmatch  0
#         geekjob   2
#    A value of 0 is normal for some queries — it just means that
#    source had no matches. A "geo-blocked" or "timeout" line means
#    the adapter reached the site but couldn't read results.
```

### Fluxo de bootstrap CLI ([scan-job-portals](https://career-ops.org/docs/introduction/guides/scan-job-portals))

O setup canônico do career-ops (rode a partir da raiz do pai uma vez):

```bash
cp templates/portals.example.yml portals.yml
$EDITOR portals.yml
```

Esse é todo o bootstrap. Edite as três seções (`title_filter`,
`tracked_companies`, `search_queries`, opcional `russian_portals`),
salve, e está pronto para escanear.

### Comportamento de bootstrap da SPA

No primeiro arranque, o servidor anexa um bloco `russian_portals:`
documentado ao `portals.yml` se ele estiver ausente — idempotente
(o segundo boot é no-op porque a linha literal `russian_portals:`
agora está lá). As seções em inglês NÃO são auto-injetadas; elas vêm
do `templates/portals.example.yml` que você copiou seguindo o
bootstrap canônico acima.

### Descubra o quadro ATS de uma empresa

No topo de `#/portals` há uma caixa **Descobrir quadro ATS**. Digite o nome de uma empresa (por exemplo "Stripe") e o app sonda Greenhouse, Ashby e Lever em busca de um quadro de vagas público com esse nome — somente leitura, sem IA, sem navegador. Para cada fornecedor que tenha um quadro *e* liste agora pelo menos uma vaga aberta, você recebe uma correspondência mostrando o fornecedor, a URL de carreiras e a contagem de vagas abertas. Toque em **Adicionar ao rastreio** e esse quadro é anexado a `tracked_companies:` no seu `portals.yml`, de modo que o scanner passa a observá-lo a partir da próxima varredura. Duplicatas são detectadas (você verá "Já rastreada") e só hosts ATS conhecidos podem ser adicionados — URLs arbitrárias são recusadas. Só Greenhouse, Ashby e Lever são sondados; uma empresa em outro portal, ou sem vagas publicadas agora, não mostrará correspondência.

---

## 6. Saúde (`#/health`)

Cada gate de setup, em badges OK / OPTIONAL / FAIL. Leia isto antes
de abrir qualquer issue "não funciona".

**Uso e custo de IA.** A página **Uso de IA** (💳, ao lado de Saúde) mostra os tokens de gerações de IA ao vivo por provedor em 24h / 7d / 30d / tudo, com um custo estimado em USD de uma tabela de preços editável (nunca cobrado). Um medidor **USO** compacto também fica fixado no fim da barra lateral esquerda em cada página — os mesmos totais de tokens de 24h/7d/30d e um custo estimado de 24 horas, atualizado ao vivo; o menu sempre fica livre acima dele, e clicar no cabeçalho o recolhe.

### Verificações obrigatórias (sistema não funciona sem elas)

- `Node version` ≥ 18 — o servidor usa `fetch` nativo e `node:test`.
- `Project root` — que `CAREER_OPS_ROOT` (env ou auto-detectado)
  existe.
- `cv.md`, `config/profile.yml`, `portals.yml`,
  `data/applications.md`, `data/pipeline.md`, `modes/oferta.md`.

### Verificações opcionais (apenas avisos)

- `Profile customized` — `candidate.full_name` não é o placeholder
  do template.
- `GEMINI_API_KEY` / `ANTHROPIC_API_KEY` — configurada em `.env`.
  fora da Rússia.
- `Playwright (parent node_modules)` — necessário para geração de
  PDF e `check-liveness.mjs`. Instale com
  `cd $CAREER_OPS_ROOT && npm install && npx playwright install chromium`.
- `Parent project dependencies` —
  `cd $CAREER_OPS_ROOT && npm install` se faltarem.
- Diretórios `data/`, `reports/`, `output/`, `jds/` — auto-criados
  na primeira escrita.

Quando o servidor é exposto além de loopback (`HOST=0.0.0.0`), os
caminhos absolutos e a versão exata do Node são substituídos por
`"hidden"` na resposta para que um vizinho curioso não consiga
fingerprintar sua instalação.

### Botões de execução

- **Executar doctor** roda `node doctor.mjs` e mostra a saída num modal.
- **▶ Verificar funil** roda `node verify-pipeline.mjs`.

---

## 7. Busca (`#/scan`)

O scanner percorre cada board habilitado, deduplica contra seu
histórico, e grava hits em `data/last-scan.json` e
`data/pipeline.md`.

**Buscar + Excluir.** A caixa **Buscar** é o seu filtro de «cargos a
encontrar» — digite um ou mais termos **separados por vírgulas** e uma
linha aparece se corresponder a **qualquer** um deles (OR); um
`-palavra` inicial **exclui** esse termo (`scan.v2.moreHint`). A caixa
separada **Excluir** (`scan.lblExclude`) faz o mesmo para termos
inteiros: palavras separadas por vírgulas que **ocultam** qualquer
linha cuja empresa / cargo / localização as contenha (ex.: excluir
`senior, staff, java`). Ambos são lembrados pelas suas buscas salvas
junto com os filtros de remoto / fonte / país / publicação / salário.

### Scan com um clique (SPA)

**🌐 Buscar** roda cada fonte habilitada numa única varredura:

- Greenhouse / Ashby / Lever / Workable / SmartRecruiters / Workday
  (a varredura ATS) para cada empresa em `tracked_companies` com URL
  ATS reconhecível.
- Os agregadores da v1.75.0 para cada entrada de `tracked_companies`
  que opte por um deles: RemoteOK / Remotive / Working Nomads (feeds
  remotos de todo o board, `provider: <slug>`) e IBM / Arbeitsagentur /
  Glints / Jobstreet · SEEK (orientados a configuração, com bloco
  `<provider>:` por entrada).
- API hh.ru + HTML Habr Career para cada query em `russian_portals`.

**Duas fases em um clique (v1.29.2).** O único botão 🌐 Buscar dispara TANTO o sweep ATS QUANTO o regional em um único stream SSE. No log verá dois cabeçalhos de fase, na ordem:

1. `▶ ATS scan (Greenhouse + Ashby + Lever)` — boards ATS EN.
2. `▶ Regional scan (hh.ru + Habr Career)` — 5 fontes RU do registry.

Cada fase termina com um resumo `✓ done · NEW=N`. Se vê só a fase ATS, seu stand está em build pré-v1.29.2 — atualize. Antes de v1.29.2 o cliente SSE fechava no primeiro `done` e a fase regional era descartada silenciosamente.

O log SSE ao vivo é transmitido ao painel direito enquanto o scan
roda. Clique em **Parar** (ou simplesmente navegue para fora) para
abortar — o servidor cancela as requisições HTTPS em voo via
`AbortController`.

### Filtrando resultados

Abaixo do log, a tabela de resultados renderiza linhas de
`data/last-scan.json`.
Enquanto a tabela carrega (e a cada atualização) você vê linhas cinzas
com brilho em vez de um painel vazio, e o título da página está lá
desde o primeiro frame — um scan lento nunca parece uma página morta.

O chrome v2 de resultados mantém os controles descobríveis:

- **Filtros ativos** (`scan.v2.activeFilters`) — cada filtro aplicado aparece como um chip removível acima da tabela; clique no **✕** de um chip (**Remover filtro**, `scan.v2.removeFilter`) para derrubar só aquele, ou **Limpar tudo** (`scan.v2.resetAll`) para limpar todos.
- **Ordenar por** (`scan.v2.sortBy`) — clique no cabeçalho de uma
  coluna (empresa, cargo, salário, idade) para ordenar por ela; clique
  de novo para inverter a direção.
- **Visualização rápida** (`scan.v2.quickView`) — clique numa linha para expandir a descrição da vaga inline (**Descrição**, `scan.v2.description`) sem sair da página; vagas sem corpo capturado dizem isso (`scan.v2.noDescription`) em vez de mostrar um cartão vazio.
- **Registro** (`scan.v2.log`) — recolhe/expande o log de scan em
  streaming para dar a largura total à tabela.

Cada linha traz suas próprias ações: **Avaliar** (`scan.v2.evaluate`)
salta direto para uma avaliação pontuada dessa vaga, **Ir para vagas**
(`scan.v2.toPipeline`) enfileira a URL (com um aviso de já-enfileirada,
`scan.v2.pipelineDup`), **Abrir vaga ↗** (`scan.v2.openPosting`) abre
a página de carreiras em nova aba, e a ☆ marca uma favorita.

> **v1.78.1 — atualização automática ao vivo.** A tabela de resultados agora se
> atualiza automaticamente enquanto uma varredura roda e mais uma vez logo após
> terminar — sem recarregar manualmente nem trocar de página.

> **v1.85.0 — Máx. por fonte & quarentena de fontes.** O campo **Máx. por fonte**
> ao lado do botão Varrer limita quantas vagas cada board contribui (vazio/0 =
> sem limite, o padrão) — útil quando um board enorme dominaria os resultados.
> Separadamente, qualquer fonte que retorne um **404 / 410** permanente é gravada
> em `data/scan-quarantine.json` e ignorada nas varreduras seguintes
> (autorrecuperação: nova tentativa após 14 dias), para que slugs mortos parem de
> poluir o log. Desative com `scan_quarantine: false` no `portals.yml`.

Filtros (sempre visíveis: busca, excluir, tipo, fonte, país;
todo o resto fica atrás de **Filtros avançados**,
`scan.advancedFilters` — o painel inteiro é agrupado sob
**Filtros de resultados**, `scan.filtersGroup`):

- **Texto livre** — match de substring contra título / empresa.
- Dropdown de **Fonte** — todas as fontes que o registro conhece (123
  agora: 118 EN + 5 RU, **All sources** por padrão). É preenchido ao
  vivo a partir de `GET /api/scan/sources`, então um adapter recém
  adicionado aparece aqui sem nenhuma mudança no app — a lista nunca
  é fixada no código.
- Dropdown **Remote / Hybrid / Onsite**.
- Dropdown **País** — um filtro de geografia preenchido a partir dos países detectados nos resultados atuais, cada um exibido com seu emoji de bandeira e uma contagem (ex.: `🇩🇪 Germany (12)`). Escolha um para manter apenas as vagas ligadas àquele país. A detecção mapeia a localização em texto livre de uma vaga (nomes de países/aliases + ~100 grandes cidades do mercado de trabalho) para um país; é conservadora e nunca chuta, então uma vaga cuja localização não possa ser resolvida — ou um anúncio puramente "Remote" — permanece em **Todos os países**. Combine com o dropdown de tipo de trabalho para encontrar vagas ligadas a um país *e* remotas.
- Dropdown **Publicado nos últimos** — um filtro de idade no lado do cliente (Últimas 24 horas / 7 dias / 30 dias). Linhas cujo `pubDate` é mais antigo ficam ocultas; linhas **sem data listada passam** (a ausência de dados não é penalizada).
- **Salário de / Salário até** (`scan.salaryFrom` / `scan.salaryTo`) — limites numéricos simples comparados com os valores extraídos do texto da vaga (moeda ignorada, `scan.v2.salaryHint`); marque **Incluir vagas sem salário** (`scan.v2.includeNoSalary`) para que o filtro de salário não descarte linhas que não citam número algum.
- Dropdown de **Nível** (`scan.lblSeniority`) — Lead / Staff / Senior
  / Mid / Junior / Intern, detectado pelo título.
- **★ Favoritos** — clique no ☆ em qualquer linha para marcar uma vaga com estrela (armazenada no `localStorage` por URL); marque **★ Favoritos** (`scan.favOnly`) no painel de filtros para mostrar apenas as linhas com estrela. As estrelas sobrevivem a varreduras e recarregamentos.
- **Buscas salvas** (`scan.savedSearches`) — nomeie o conjunto de filtros atual e **Salvar busca** (`scan.saveSearch`); as buscas salvas são carregadas com um clique (`scan.v2.loadSearch`) e excluir uma pede confirmação antes (`scan.v2.deleteSearchConfirm`). Armazenado no `localStorage`; um valor corrompido/editado é redefinido limpo para vazio.
- **Chips de stack** (PHP / Go / Backend / Senior / …) —
  auto-detectados por linha por `Skills.detectTech` e
  `Skills.detectLevel`. Interseção multi-select — selecionar
  `PHP + Senior` mostra linhas que têm AMBOS.
- **Chips dinâmicos** abaixo dos chips estáticos de stack — top-25
  tokens capitalizados mais frequentes dos títulos, então a UI se
  adapta aos papéis que você realmente escaneia (marketing, design,
  finanças…) em vez de ficar travada no vocabulário de backend.

### Card Active Companies

Um card colapsável que resume cada empresa em `portals.yml`,
encabeçado por **Empresas ativas** (`scan.activeCo`) com um contador
ao vivo `N/M` — *N* são as empresas que de fato trouxeram resultados
no último scan, *M* as empresas com API habilitadas agora, de modo que
ambos os números sempre descrevem o mesmo universo (uma rodada só de
boards russos não consegue inflar o numerador acima do denominador de
ATSs). O tooltip diz o mesmo em palavras simples
(`scan.activeCo.help`). A lista é dividida em dois grupos:

- ✓ **API direta** (`scan.apiBacked`) — o board é buscado direto da
  sua API ATS pública (um dos 118 adapters EN, de Greenhouse / Ashby /
  Lever / Workable / SmartRecruiters / Workday até a cauda longa).
- ○ **Apenas web-search** (`scan.websearchBacked`) — nenhum adapter
  corresponde à URL, então o scan com IA do CLI cobre essa.

**Clique no nome da empresa** → preenche o filtro de resultados
acima com aquele nome. **Clique no ícone ↗** → abre a `careers_url`
da empresa em uma nova aba.

### Fluxo CLI de scan ([scan-job-portals](https://career-ops.org/docs/introduction/guides/scan-job-portals))

Duas formas de escanear pelo CLI (ambas depositam URLs no mesmo
`data/pipeline.md` que a SPA lê):

**Opção A — script direto (~30 s, zero tokens de IA):**

```bash
npm run scan                          # todos os boards Greenhouse/Ashby/Lever
npm run scan -- --dry-run             # preview sem persistir
npm run scan -- --company Anthropic   # restringe a uma empresa rastreada
```

Funciona apenas para Greenhouse / Ashby / Lever / Workable /
SmartRecruiters / Workday (URLs ATS reconhecíveis). Nenhum token de
IA consumido — bate diretamente nas APIs públicas dos boards.

**Opção B — scan com IA via navegador:**

```
/career-ops scan
```

Dentro de Claude Code / Cursor / Codex / OpenCode / Antigravity CLI / Grok Build CLI / Qwen Code / Kimi / GitHub Copilot CLI (Gemini CLI legacy). Usa tokens do
modelo. Visita cada página de `tracked_companies` diretamente e pode
descobrir boards não-API (páginas de carreiras, ATS custom, portais
regionais). Mais lento, porém mais amplo. Útil quando uma varredura
ATS retorna nada para um alvo que você sabe que está contratando.

**Saída (ambos os caminhos)** — novas URLs de JD anexadas a
`data/pipeline.md`, cada URL visitada registrada em
`data/scan-history.tsv` (dedup entre todos os scans futuros), resumo
impresso: empresas escaneadas · vagas encontradas · filtradas por
título · duplicatas puladas · novas ofertas adicionadas.

**Limiares de ação por score** (aplique depois que
`/career-ops pipeline` pontua as novas URLs em batch):

| Score | Próximo passo recomendado |
|---|---|
| **≥ 4.5** | `/career-ops apply` — alto fit, candidate-se imediatamente |
| **4.0 – 4.4** | candidate-se, ou `/career-ops contacto` para introdução calorosa |
| **3.5 – 3.9** | `/career-ops deep` — pesquise primeiro |
| **< 3.5** | pule, a menos que tenha uma razão pessoal específica |


O `#/dashboard` e `#/tracker` da SPA destacam cada linha com score
igual ou acima de 4.0, para você escolher uma ação sem re-rodar nada.

### Comandos de follow-up

Depois de pontuar, os follow-ups canônicos são:

- `/career-ops apply` — Preenche candidatura com respostas
  personalizadas
- `/career-ops contacto` — Redige outreach por LinkedIn / email
- `/career-ops deep` — Pesquisa empresa / cargo a fundo
- `/career-ops tracker` — Vê o status do pipeline

---
### hh.ru — coletado do site (desde julho de 2026 exige IP russo)

O hh.ru é coletado lendo o site público de busca (`hh.ru/search/vacancy`), do mesmo jeito que o Habr Career — sem chave nem configuração. **Porém, desde julho de 2026 o hh.ru devolve HTTP 451 (bloqueio legal regional) para IPs fora da Rússia**, então a varredura só funciona a partir de um IP russo — rode o servidor na Rússia ou por uma VPN com saída russa. No primeiro 451 (ou 403 anti-bot) o scanner desativa o hh.ru pelo resto da execução e avisa no log, de modo que as demais fontes russas ainda completam. A API JSON (`api.hh.ru`) *não* é usada de propósito: ela devolve `403 forbidden` a todo cliente programático, seja qual for o IP ou User-Agent.

Mesmo a partir de uma rede que *parece* correta, o hh.ru pode marcar o IP de saída como VPN/proxy (qualquer IP de datacenter/hosting conta) e redirecionar o scan com 302 para um interstitial `/vpncheeck` (“VPN мешает работе сайта”) que devolve HTTP 200 com **zero** vagas. O scanner detecta esse redirecionamento, desativa o hh.ru pelo resto da execução e avisa no log. A correção está na rede: garanta que o tráfego realmente saia por um IP residencial — um VPN ou proxy em nível de sistema costuma continuar ativo mesmo com o botão do navegador desligado (confira seu IP de saída real, p. ex. em api.ipify.org).

## 8. Vagas (`#/pipeline`)

Caixa de entrada de URLs aguardando avaliação. Vive em
`data/pipeline.md`.

**Faixa de visão geral.** Uma faixa compacta no topo mostra seu pipeline num relance — quantas URLs estão **na caixa** (`pipe.ovInbox`), quantas linhas estão **rastreadas** (`pipe.ovTracked`) e as contagens **Applied / Responded / Interview / Offer** vindas do seu tracker. Cada chip linka direto a `#/tracker` (os chips de status o abrem filtrado). Degrada para só a contagem da caixa se o tracker não puder ser lido.

### Adicionando URLs

Três formas:

- Digite / cole uma URL no input + clique em **Adicionar URL** (`pipe.add`).
- Use o **menu de comandos**: **Cmd/Ctrl+K** (ou o botão **Menu de comandos** da barra lateral, `nav.v2.palette`), cole qualquer link `http(s)://…`, e o menu oferece **Funil automático: {url}** (`nav.v2.evalUrl`) — Enter roda a cadeia inteira sobre ele. Digitar qualquer outro texto e apertar Enter salta para `#/scan` com aquele termo pré-preenchido.
- Rode um Scan (veja acima) — hits frescos vão para o pipeline
  automaticamente.

Cada URL passa por `isValidJobUrl()` no servidor. Loopback
(`localhost`, `127.0.0.1`), `file://`, `javascript:`, IPs literais e
strings com caracteres de template (`<`, `>`, `"`) retornam 400.

### Painel de preview server-side

Clique em qualquer linha do pipeline para carregar um preview à
direita. A maioria dos boards ATS não envia cabeçalhos CORS, então o
navegador não consegue buscá-los diretamente; o servidor faz proxy
da requisição, remove `<script>` / `<style>` / tags HTML, e retorna
até 8 KB de texto puro.

O proxy de preview percorre redirects manualmente com
**validação SSRF por hop** — cada cabeçalho `Location` passa por
`isValidJobUrl()` novamente, para que um board hostil não consiga te
bouncear para loopback / IP privada / `file://`. Limite de 3 hops,
timeout de 15 segundos.

### Ações de linha

- **▶** (`pipe.evaluateBtn`) — salta para `#/evaluate?url=…` com a URL pré-preenchida.
- **✕** — remove a URL de `data/pipeline.md` (pede confirmação antes, `pipe.confirmDel`).

**Vista agrupada, descarte em massa, undo sem perdas.** Limpar uma
caixa grande depois de um scan é a peça central v2 da página:

- **Agrupado** (`pipe.viewGrouped`) / **Lista compacta** (`pipe.viewFlat`) — a barra de ferramentas alterna entre uma lista plana e um quadro agrupado por empresa: vagas do mesmo empregador colapsam sob um só disclosure (maior grupo primeiro), então um board barulhento não enterra o resto. Empresas desconhecidas se agrupam pelo host delas — mas um host ATS compartilhado (digamos `jobs.lever.co`) só toma emprestado um nome de empresa quando *todas* as entradas com empresa naquele host concordam entre si.
- **Ocultar já avaliadas** (`pipe.hideTracked`) — ligado por padrão;
  vagas cujo anúncio já tem linha no tracker saem da vista (e da
  seleção em massa) para que você só atue sobre trabalho fresco.
- **Selecione** (`pipe.selectOne`) quaisquer linhas, ou **Selecionar tudo exibido** (`pipe.selectAllShown`) — a seleção sempre segue os filtros atuais, nunca linhas invisíveis. A barra de seleção mostra a contagem (`pipe.selectedCount`) e oferece **✕ Remover selecionadas (N)** (`pipe.bulkRemove`) mais **Avaliar a primeira selecionada** (`pipe.evaluateSelected`) — a remoção em massa confirma uma vez para o conjunto inteiro, não linha por linha.

Nada se perde por engano: cada remoção — individual ou em massa —
devolve um token opaco de restauração, e uma barra no rodapé da página
(**Excluído: N**, `pipe.deleted`) oferece **Desfazer** (`pipe.undo`) /
**Descartar** (`pipe.undoDismiss`). As remoções se empilham até cinco
lotes (o mais antigo cai fora); **Desfazer** restaura o mais recente
enviando seus tokens a `POST /api/pipeline/restore`, que reinsere as
linhas originais exatas (metadados do checklist incluídos — nada é
re-derivado ou re-adicionado) e confirma com **Restaurado ao pipeline**
(`pipe.undone`). A barra vive fora da marcação própria da página, de
modo que um re-render (navegação, o fluxo de adição rápida) não possa
engolir um undo pendente; se o servidor não conhece mais um token
(restart), aquela URL é re-adicionada do jeito simples em vez de ser
descartada.

### Botões do topo

- **⚡ Avaliar primeiro** (`pipe.evaluateAll`) — abre a primeira URL enfileirada na página
  Evaluate, pronta para pontuar (confirma primeiro, já que decide em qual vaga você gastará a execução).
- **Busca de vagas** — volta para o scanner se você quiser mais URLs.

---

## 9. Avaliar (`#/evaluate`)

Pontua uma única Job Description contra `cv.md` e
`config/profile.yml`. Retorna uma avaliação estruturada A–G conforme
`modes/oferta.md` mais uma pontuação 0–5.

### Entrada

Cole o JD na área de texto, ou chegue aqui de `#/pipeline` com
`?url=<href>` — a página busca a URL através do mesmo proxy seguro
contra SSRF usado para previews do pipeline e pré-preenche a área de
texto.

Clique em **💾 Save JD** para persistir o JD em
`jds/jd-<date>-<ts>.txt` para a trilha de auditoria (ou passe
`save: true` na chamada da API — mesmo efeito).

### Cadeia de fallback

1. **Anthropic** — preferida quando `ANTHROPIC_API_KEY` está
   configurada. O servidor empacota `cv.md`, `config/profile.yml`,
   `modes/_shared.md`, e `modes/oferta.md` num bloco
   `<project_context>` antes do prompt (limites por tipo de arquivo — cv 64 KB, arquivos mode 128 KB, outros 32 KB — prompt completo com soft-cap em 256 KB). Retorna markdown
   fundamentado diretamente à página.
2. **Gemini** — quando apenas `GEMINI_API_KEY` está configurada. O
   servidor faz spawn de `gemini-eval.mjs` com o JD como arquivo
   temporário. O modelo free-tier (`gemini-3.6-flash`) basta para
   pontuação de rotina.
3. **Manual** — sem chave. A página retorna um prompt totalmente
   formado para você colar no Claude Code, ChatGPT, ou qualquer
   outro LLM.

### Seções de saída (A–G — `modes/oferta.md`)

> O modelo atual `modes/oferta.md` gera sete seções A–G. A nota 0–5 e o status resumido de legitimidade ficam no cabeçalho; G contém a análise detalhada do anúncio. H contém respostas preliminares para o formulário apenas se a nota for pelo menos 4,5. As letras não são as cinco dimensões de pontuação. Relatórios antigos são exibidos sem alterações.

A. **Role Summary**
B. **Match with CV**
C. **Level and Strategy**
D. **Comp and Demand**
E. **Customization Plan**
F. **Interview Plan**
G. **Posting Legitimacy**
H. **Draft Application Answers**

### Salvando o relatório

Clique em **💾 Salvar relatório** (ou use o toggle de save na chamada da
API) para persistir o markdown em
`reports/<date>-<company>-<role>.md`. O cabeçalho parseado do
relatório (Score / Legitimacy / URL) aparece na página **Relatórios** e
no **Painel**.

### Avaliação em batch quando você tem 10+ JDs

Para um único JD, esta página `#/evaluate` é a ferramenta certa.
Para 10+ URLs enfileiradas no pipeline, o click-through por JD é
impraticável — salte para a subseção **Avaliação em lote** da §14
(executando `./batch/batch-runner.sh` no projeto pai), deixe processar
durante a noite, depois volte para `#/reports` / `#/tracker` para os
resultados. Fluxo completo:
[batch-evaluate-offers](https://career-ops.org/docs/introduction/guides/batch-evaluate-offers).

---

## 10. Relatórios (`#/reports`)

Navegue por cada avaliação salva. A página abre numa vista de
**Cartões** (`rep2.viewCards`) — um cartão por relatório: título de
exibição, data, badge de legitimidade e uma pílula de score com código
de cores (verde ≥ 4.0, amarelo ≥ 3.0, vermelho abaixo, com uma pílula
esmaecida «Pontuação não detectada» quando o cabeçalho não traz score
parseável) — e pode virar uma vista densa de **Tabela**
(`rep2.viewTable`) quando você preferir ler linhas. Cada cartão e
linha da tabela também nomeia o **próximo passo sugerido** para a sua
faixa de score: **Candidate-se agora — encaixe alto**
(`rep2.actApply`), **Candidate-se ou busque um contato antes**
(`rep2.actContact`), **Pesquise a empresa antes** (`rep2.actResearch`)
ou **Desconsidere, salvo motivo pessoal** (`rep2.actLow`) — cada um é
um link direto à página certa. Um cartão sem score mostra a pílula
esmaecida **Pontuação não detectada** (`rep.scoreUnparsed`) com um
tooltip apontando ao próprio relatório.

**Encontrando o relatório certo.** Uma fileira de filtros fica acima
da lista, e tudo compõe:

- **Pesquisar relatórios** (`rep2.searchLabel`) — texto livre
  comparado à empresa, cargo e título de exibição de cada relatório.
- **Empresa** (`rep2.companyLabel`) — escolha um empregador no
  dropdown.
- **Faixa de pontuação** (`rep2.bandLabel`) — **Alta (4.5+)** / **Boa (4.0+)** / **Média (3.5+)** / **Abaixo de 3,5** (`rep2.bandHigh` … `rep2.bandLow`), mais um balde para relatórios cujo cabeçalho não tem score parseável.
- **De / Até** (`rep2.dateFrom` / `rep2.dateTo`) — limita a lista a um
  período.
- **Ordenar por** (`rep2.sortLabel`) — **Data** / **Pontuação** / **Empresa** (`rep2.sortDate` …), crescente ou decrescente (`rep2.sortDirAsc` / `rep2.sortDirDesc`).
- Um **histograma de distribuição de pontuações** (`rep2.histogramLabel`) — clique numa coluna para filtrar àquela faixa e ver a forma do seu pipeline num relance.
- **Limpar filtros** (`rep2.reset`) zera tudo; quando nada corresponde, a página diz isso (`rep2.noMatches`) em vez de mostrar uma grade vazia.

Clique num card (ou linha da tabela) para ler o markdown completo.
Paginação: 20 por página; controles no rodapé; cada mudança de filtro
lhe traz de volta à página 1.

A vista de um único relatório também tem:

- **← Todos relatórios** — volta para o grid.
- **🔗 Open JD** — abre a postagem de vaga original em uma nova aba.

### Exportar um relatório para PDF

Abra um relatório salvo e clique em **📄 Gerar PDF**. Ele executa
`generate-pdf.mjs` no projeto pai e grava o arquivo em `output/*.pdf`
(precisa do Playwright; a página Saúde mostra se está instalado). Nada é
enviado: revise o PDF antes de anexá-lo a uma candidatura.

### Verificação do anúncio — integridade do JD (v1.262.0)

Nas ações do cabeçalho de um relatório individual, o botão **🛡 Verificação do anúncio** executa o gate de integridade determinístico e zero-LLM do projeto pai sobre o JD arquivado daquele relatório (a captura em `jds/`, resolvida pelo número do relatório no slug). Os achados são renderizados inline: o veredito, cada checagem e sua razão. Tudo roda local: sem modelo e sem gravações. Enquanto seu checkout do pai não tiver `posting-guard.mjs`, o botão responde honestamente com uma nota de "script not found" em vez de falhar.

---

## 11. Tracker (`#/tracker`)

O CRM. Uma linha por candidatura; vive em `data/applications.md`
como uma tabela GitHub-Flavored Markdown.

O badge de status de cada linha também é um **select** — escolha uma etapa e ela salva na hora: o servidor repassa o `set-status.mjs` canônico e a linha é atualizada in place; um save que falha reverte o valor e mostra um toast. Linhas com um status editado à mão ou desconhecido, e linhas de backfill numeradas `N/A`, mostram em vez disso um badge somente leitura.

### Fluxo de status

`Evaluated` → `Applied` → `Responded` → `Interview` → `Offer` /
`Hired` / `Rejected` / `Discarded` / `SKIP`.

`Hired` (v1.118.0) é o estado final feliz — a oferta foi aceita. O tracker o marca com um badge comemorativo e o recebe com um banner de «vaga conquistada».

**Board de abas de estágio (v1.131.0).** Acima da tabela, uma **faixa de abas de estágio** permite percorrer o funil: uma aba **Todas** mais uma aba por status canônico, cada uma mostrando uma contagem ao vivo do histórico completo — **incluindo estágios com contagem zero**, para que o pipeline completo esteja sempre visível de relance. Clique em um estágio para filtrar a tabela por ele; clique nele de novo para voltar a **Todas**. As abas (e a dobra de aliases de status localizados/legados nas contagens) vêm de `GET /api/tracker/stages`, que lê o mesmo `templates/states.yml` usado pelo servidor — assim o conjunto de abas permanece sincronizado automaticamente com o vocabulário de status do pai, sem lista fixa na página. A busca, o filtro de score, as colunas ordenáveis e as ações de relatório/PDF/legitimidade por linha permanecem inalteradas; com os logos habilitados, a empresa de cada linha mostra uma marca.

**Visão kanban (reconstruída na v1.269.0).** O quadro de arrastar e soltar virou uma única visão de funil — veja **Quadro kanban de funil** abaixo. O kanban anterior com pré-visualização (quadro anunciado como *{{t:track.kanbanBoardAria}}*, movimentos pré-visualizados antes de gravar, colunas do pipeline somente leitura) não é mais montado.

O whitelist de status é aplicado no servidor; enviar qualquer outra
coisa em um `POST /api/tracker` faz default para `Evaluated`. A
transição canônica `Evaluated → Applied` é automática quando você
confirma `Submitted.` no fim de `/career-ops apply` (veja §14).

### Layout das colunas

| Coluna | O que é |
|---|---|
| `#` | Auto-numerada, com zero à esquerda (`001`, `002`, …). |
| `Date` | Data ISO (`AAAA-MM-DD`). Default para hoje. |
| `Company` | Texto livre. **Pipes () e quebras de linha são escapados automaticamente.** |
| `Role` | Igual. |
| `Score` | Formato `N/5` (ex.: `4.2/5`). |
| `Status` | Enum com whitelist. |
| `PDF` | ✅ assim que `generate-pdf.mjs` teve sucesso para esta linha. |
| `Report` | Link markdown para o `reports/*.md` correspondente. |
| `Notes` | Texto livre, limitado a 200 caracteres. |

### Quadro kanban de funil (v1.269.0)

A visualização de quadro do tracker foi reconstruída como um único **funil kanban**: alterne com o seletor **{{t:track.viewTable}} | {{t:kanban.tab}}** acima da tabela — a tabela continua sendo o modo padrão e sua escolha é lembrada por navegador. Em vez de linhas, você obtém uma coluna por etapa canônica, **incluindo as vazias**, cada uma com um contador em tempo real, para que todo o funil fique visível de relance.

**Mover um cartão.** Arraste-o para outra coluna — a mudança é salva de imediato pelo gravador canônico do tracker (`set-status.mjs` sob o bloqueio de applications); se o salvamento falhar, o cartão volta à sua coluna com um aviso honesto. Toda coluna canônica aceita cartões, mesmo vazia; os cartões da coluna final **{{t:track.kanbanOther}}** (um status que o vocabulário canônico não conhece) podem ser arrastados para qualquer etapa canônica, mas essa coluna não aceita depósitos.

**Teclado e leitores de tela.** Um cartão é focalizável: **←** / **→** o movem para a etapa anterior / seguinte, **Enter** abre seu menu. Os contadores de coluna são anunciados a cada mudança, e cada cartão carrega um rótulo falado (`#{num} {company}, {role} — {stage}`).

**Notas e horário da entrevista.** **Enter** (ou o botão ⋯) abre o diálogo **{{t:kanban.modalTitle}}**: **{{t:kanban.notes}}** em texto livre e um **{{t:kanban.interviewAt}}** (data e hora). Salvar os escreve na célula Notes da linha pelo gravador canônico de notas — o status em si não muda — e o diálogo sempre pré-preenche os últimos valores gravados, pois notas são um diário de apenas acréscimos.

**No celular.** Abaixo de 900 px o quadro vira uma faixa de rolagem horizontal. Arrastar funciona onde a plataforma permite, e nada o exige: o seletor **{{t:kanban.status}}** dentro do menu do cartão move qualquer cartão sem arrastar.

### Filtros

- Dropdown **Status**.
- Dropdown **Pontuação** — `≥ 4.0` (alto), `≥ 3.0` (médio),
  `< 3.0` (baixo).
- **Buscar** — match de substring contra empresa + cargo.

Cada filtro reseta o paginador para a página 1. 25 linhas por
página.

### Botões de manutenção

- **▶ Normalizar** roda `normalize-statuses.mjs` — re-canoniza
  grafias de status (`applied` → `Applied`,
  `interview` → `Interview`).
- **▶ Remover duplicados** roda `dedup-tracker.mjs` — remove duplicatas
  case-insensitive por `(company, role)`.
- **▶ Merge** roda `merge-tracker.mjs` — puxa entradas pendentes de
  `batch/tracker-additions/*.tsv` (onde o fluxo batch do projeto pai
  deposita candidaturas enviadas via o assistente Apply). Deduplica e
  arquiva arquivos processados em `batch/tracker-additions/merged/`.
  Veja
  [batch-evaluate-offers](https://career-ops.org/docs/introduction/guides/batch-evaluate-offers)
  para o fluxo batch upstream.

### Adicionando linhas

`POST /api/tracker` — corpo `{ company, role, score?, status?, url?,
reportSlug?, notes?, date? }`. Dedup por `(company, role)`
case-insensitive. Na UI, a página Evaluate oferece um botão "Add to
tracker" depois de uma pontuação bem-sucedida.

### Importar o CSV de outro tracker (v1.262.0)

O botão **Importar CSV** da barra de ferramentas aceita o export CSV de outro tracker (Teal, Huntr, Simplify ou uma planilha feita à mão — aliases de coluna para company/role/status/date/url, parse RFC-4180) e pré-visualiza cada linha com seu destino: importar, duplicada (mesma URL de vaga) ou pular. Nada é gravado até você confirmar. Um estágio que o app não reconhece não bloqueia a linha — ela entra como Evaluated com uma nota. Datas são entendidas em ISO, dia-primeiro ou com nome de mês.

### "Ainda no ar?" — verifique se uma vaga de ATS continua aberta

Cada linha rastreada que aponta para uma vaga hospedada em um ATS (Greenhouse, Lever, Ashby, Workday ou SmartRecruiters) ganha um pequeno botão **Ainda no ar?**. Ao tocá-lo, o app pergunta ao próprio endpoint JSON público daquele ATS se a vaga continua de pé — sem navegador, sem tokens de IA, sem salvar nada. Você recebe um de três selos:

- **No ar** — a vaga ainda está listada.
- **Expirada** — o ATS retornou um "removido" definitivo (HTTP 404/410), então a vaga foi tirada.
- **Desconhecido** — a checagem foi inconclusiva (a URL não é uma vaga de ATS reconhecida, ou a API estava com limite de taxa, expirou o tempo ou respondeu de forma ambígua).

A checagem é deliberadamente conservadora: só diz **Expirada** diante de um 404/410 categórico, nunca por palpite, então nunca vai te afastar de uma vaga que na verdade continua aberta. A API pública do Lever é tratada como não autoritativa (ela oculta algumas vagas confidenciais), então essas resolvem como **Desconhecido** em vez de Expirada.

### Registrar um resultado

Quando uma candidatura chega ao fim — você recebeu a oferta, aceitou a vaga, foi recusado ou simplesmente nunca teve resposta — clique no botão **Resultado** naquela linha do rastreador para registrá-lo. Abre-se um pequeno modal de pré-visualização e confirmação:

- **Escolha o que aconteceu** — Recusado, Oferta recebida, Contratado / aceito, Oferta recusada, Sem resposta / ignorado, ou Avançou para entrevista.
- **Nota (opcional)** — uma linha curta para você.
- **Pré-visualizar** — o app mostra exatamente o que fará (ex.: *"Vai definir #12 Acme → Recusado"*) e ainda não grava nada.
- **Registrar resultado** — confirma.

Registrar faz três coisas de uma vez: acrescenta o resultado a um diário de resultados somente-anexação, arquiva o CV e a carta de apresentação que você enviou na pasta de resultados daquela candidatura, e sincroniza o **Status** canônico da linha — assim um **Contratado** ou **Recusado** aparece no rastreador e nas estatísticas sem você editar a tabela à mão. Como as outras ferramentas do rastreador, fica somente-leitura até você pressionar **Registrar resultado**, e precisa do projeto pai career-ops ao lado do app (o botão fica oculto quando esse projeto não está presente).

---

## 12. Pesquisa (`#/deep`)

Gera um briefing estruturado de empresa: snapshot, cultura de
engenharia, notícias recentes, sentimento Glassdoor, processo de
entrevista, pontos de alavancagem para negociação, três perguntas
inteligentes para fazer ao recrutador.

### Entrada

Dois campos — nome da empresa e (opcional) cargo. O template do modo
(`modes/deep.md`) é o que molda a estrutura.

### Caminhos de saída

Mesma cadeia de fallback do Evaluate:

1. **Anthropic live** (preferida) — `bundleProjectContext` inlineia
   cv + profile + `_shared.md` + `deep.md`. Saída: 10–30 KB de
   markdown fundamentado salvos em
   `interview-prep/<company>-<role>.md`.
2. **Gemini live** — invocação de `gemini-eval.mjs`. Mesmo target
   de save.
3. **Prompt manual** — a página te entrega um prompt pronto para o
   Claude Code (que tem WebFetch + WebSearch e consegue fazer
   pesquisa real).

### Dicas

- Anthropic em `claude-sonnet-4-6` tipicamente retorna ~13 KB de
  texto útil em 1–3 minutos por chamada.
- O SDK Anthropic não tem busca web embutida. Para cargos onde você
  precisa de notícias frescas + sentimento Glassdoor, cole o prompt
  manual no Claude Code e deixe ele usar a ferramenta WebFetch.
- Execuções live são cobradas; uma chamada de deep research no
  Sonnet 4.6 custa ≈ US$ 0,30–0,50.

---

## 13. Prompts de modos (as sete páginas `/#/<mode>`)

**Quadro de cadência (v1.117.0).** A página de follow-up agora abre com um **quadro de cadência** determinista alimentado pelo `followup-cadence.mjs` do pai: urgência por candidatura (🔴 urgente / 🟠 atrasado / 🟡 aguardando / 🔵 frio) com dias até o próximo passo, mais um botão **Semear datas de follow-up** que fixa uma primeira data para cada linha Applied (`followup-seed.mjs --backfill`). Sem os scripts do pai, o quadro mostra um aviso honesto de "indisponível".

Sete construtores de prompts: ideias de **Projeto**, planos de
**Formação**, emails de **Acompanhamento**, avaliações em **Lote**,
**Contato** para recrutadores, one-pagers de **Preparação para entrevistas** e
retrospectivas de **Padrões**. Cada um encapsula um template
específico `modes/<slug>.md`:

| Página | Slug | Propósito |
|---|---|---|
| `#/project` | `project` | Personalizar um projeto de portfólio para um papel-alvo. |
| `#/training` | `training` | Análise de skill-gap → currículo. |
| `#/followup` | `followup` | Rascunho de email pós-entrevista. |
| `#/batch` | `batch` | Prompt de avaliação batch multi-JD. |
| `#/contacto` | `contacto` | Mensagem de outreach a um recrutador / referral. |
| `#/interview-prep` | `interview-prep` | One-pager de preparação para uma rodada específica. |
| `#/patterns` | `patterns` | Análise reflexiva "Que padrões me tornaram bem-sucedido?". |

### Forma compartilhada

Cada página tem um pequeno formulário (os campos são específicos do
mode), um botão **{{t:deep.run}}** (manual), e — quando uma chave
Anthropic ou Gemini está presente — um botão **⚡ Executar ao vivo** que
sobe a primário.

Clicar em **{{t:deep.run}}** retorna o prompt montado com seus
valores do formulário JSON-stringified num bloco `User-supplied
context:`, seguido pelo template `modes/<slug>.md` verbatim. Copie e
cole no LLM da sua escolha.

Clicar em **⚡ Executar ao vivo** envia o mesmo prompt para Anthropic (ou
Gemini), com `cv.md` + `profile.yml` + `_shared.md` inlineados via
`bundleProjectContext`. O resultado é renderizado na página,
copiável, e baixável como `.md`.

As sete páginas são uma allowlist explícita — modes que têm uma rota
dedicada (`oferta` → Evaluate, `deep` → Deep research) e modes que o
projeto pai suporta apenas dentro do Claude Code (`apply`, `scan`,
`pipeline`, `tracker`, `pdf`, `latex`, `ofertas`, `auto-pipeline`)
ficam fora desta UI deliberadamente.

---

## 14. Checklist de candidatura (`#/apply`)

Depois que você decidiu se candidatar, esta página de assistente
Apply gera um checklist de envio para a etapa real de candidatura.
**NÃO** auto-preenche formulários — esse fluxo permanece em
`/career-ops apply` dentro do Claude Code, que usa Playwright no
projeto pai.

### Modo checklist da SPA (`#/apply`)

O checklist da SPA é para usuários que preferem preencher o
formulário à mão sem invocar o Playwright. Uma página vazia não deixa
você adivinhando: ela mostra **Gerar um checklist de candidatura** com
um exemplo resolvido (`v2empty.apply.emptyTitle` /
`v2empty.apply.emptyBody`) e, se você já avaliou a vaga, um atalho
para **escolher um relatório avaliado** (`v2empty.apply.pickReport`)
para que o checklist comece dos dados daquele relatório. Cobre:

0. Rode `/career-ops apply <url>` no Claude Code para ler o
   formulário via Playwright (pule este passo se for preencher à
   mão).
1. Verifique que a postagem ainda está viva
   (`check-liveness.mjs`).
2. Confirme que o CV é o mais recente (`cv-sync-check.mjs`, depois
   PDF se score ≥ 4.0).
3. Personalize a cover letter / resposta "Why us?" usando proof
   points STAR+R do `cv.md`.
4. Responda perguntas de EEO / sponsorship / data de início com
   honestidade.
5. Salve as respostas preenchidas em
   `interview-prep/{company}-{role}.md` antes de enviar.
6. **NUNCA auto-envie** — você (humano) clica no botão final.
7. Depois do envio: adicione linha em `data/applications.md` (ou
   escreva TSV em `batch/tracker-additions/`).

### Preenchimento manual vs assistido por Playwright

Duas rotas para o envio real:

- **Manual** — abra a página de carreiras em uma aba normal do
  navegador, siga o checklist da SPA acima, copie/cole respostas.
  Não precisa de Playwright. Use quando o formulário é curto ou você
  não tem Chromium instalado.
- **Assistido por Playwright** — rode `/career-ops apply <company>`
  no Claude Code (projeto pai). O Playwright abre seu próprio
  navegador, lê cada campo do formulário, retorna respostas
  rascunho numeradas. Você ainda clica em Submit. Use quando o
  formulário é longo, dinâmico, ou você quer a trilha de auditoria
  de quais perguntas tiveram quais respostas.

### Fluxo CLI completo de apply ([apply-for-a-job](https://career-ops.org/docs/introduction/guides/apply-for-a-job))

**Pré-requisitos:**

1. Rode `/career-ops pipeline` primeiro para que o JD tenha um
   relatório de avaliação em `reports/`. O comando apply depende de
   uma avaliação existente; sem uma, rode o pipeline inicialmente.
2. Tenha o report e profile carregados.
3. **Recomendado:** Playwright instalado
   (`npx playwright install chromium` — veja Setup do Playwright
   abaixo). Faz fallback para WebFetch (preview de formulário só
   texto, sem click-fill) quando ausente.

**Fluxo numerado** (8 passos canônicos):

1. **Rode o comando** com o nome da empresa:

   ```
   /career-ops apply <company>
   ```

   Exemplo: `/career-ops apply Anthropic`. Sem argumento, forneça
   um screenshot do formulário, o texto do formulário colado, ou a
   URL da candidatura no próximo turno.

2. **Localiza o report.** O sistema encontra a avaliação
   correspondente em `reports/` (a que foi criada por
   `/career-ops pipeline` ou `#/evaluate` antes).

3. **Abre o formulário.** O Playwright lança uma janela do
   navegador **automaticamente** — você NÃO o abre você mesmo.

4. **Lê os campos.** O sistema lê e parseia cada campo do
   formulário (label, tipo, obrigatório, opções para selects).

5. **Gera respostas.** career-ops cria respostas personalizadas
   para cada campo com base no seu profile, proof points e o papel.

6. **Retorna lista numerada.** Você recebe respostas ordenadas para
   coincidir com o layout do formulário — campos simples (nome,
   email) primeiro, campos de texto livre (cover letter, "Why
   us?") por último. Itens sinalizados apontam coisas que precisam
   de atenção humana — âncora de salário, detalhes ausentes do
   currículo, perguntas opcionais.

7. **Preenchimento manual.** Você copia e cola cada resposta no
   campo correspondente. Este passo é manual, não automatizado.
   Você revisa cada resposta primeiro.

8. **Usuário envia.** Você clica em Submit você mesmo. career-ops
   **nunca** clica em Submit. Confirme a conclusão digitando no
   chat:

   ```
   Submitted.
   ```

**Atualizações automáticas em `Submitted.`:**

- Status muda `Evaluated → Applied` em `data/applications.md`.
- As respostas preenchidas persistem na Seção G do report para
  referência futura.

**Handoff ao tracker:**

```
/career-ops tracker
```

Monitore o status de todo o seu pipeline, independentemente do score
do papel.

### Batch evaluate ([batch-evaluate-offers](https://career-ops.org/docs/introduction/guides/batch-evaluate-offers))

Quando você tem 10+ JDs para pontuar de uma vez (o `#/evaluate` um a
um da SPA é impraticável nesse volume), use o batch runner pelo CLI.
A página `#/batch` recebe você com a mesma honestidade: seu estado
vazio mostra **Comece com uma lista de vagas**
(`v2empty.batch.emptyTitle`) e um auxiliar **Colar lista de URLs**
(`v2empty.batch.pasteList`) que levanta URLs http(s) soltas da sua
área de transferência direto para o input
(`v2empty.batch.pasteAdded`), então montar linhas equivalentes ao
`batch-input.tsv` leva segundos antes de você descer ao runner do
CLI.

**Arquivo de entrada — `batch/batch-input.tsv`** (separado por
tabulação):

| Coluna | Propósito |
|---|---|
| `id` | Número sequencial único |
| `url` | Link completo da postagem da vaga |
| `source` | Plataforma de origem (LinkedIn, Greenhouse, etc.) |
| `notes` | Detalhe contextual opcional |


Linha de exemplo:

```
1<TAB>https://jobs.example.com/senior<TAB>LinkedIn<TAB>
```

**Flags do `./batch/batch-runner.sh`:**

- `--dry-run` — Preview de ofertas pendentes sem avaliação. Sempre
  rode isto primeiro para validar o TSV.
- `--parallel N` — Roda N workers simultaneamente (1, 2, ou 3
  recomendados).
- `--min-score X.X` — Pula a persistência de ofertas com score
  abaixo do limiar. Útil para manter relatórios apenas para papéis
  de alto fit.
- `--retry-failed` — Reprocessa apenas as ofertas que erraram na
  execução anterior (falhas de rede, limitação de taxa).
- `--max-retries N` — Tenta ofertas falhas até N vezes (default: 2).
- `--model NAME` — Modelo Claude passado para `claude -p --model` (career-ops 1.8.0, #504). Sem valor = o modelo padrão da sua assinatura Claude Max. Use um mais barato para lotes grandes, ex. `claude-sonnet-4-6`. Em `#/batch` aparece como o campo **Modelo** (web-ui 1.31.0).
- `--start-from N` — Pula IDs de vaga abaixo de N (retoma um lote parcialmente processado). Em `#/batch` aparece como o campo **A partir de #** (web-ui 1.31.0).

**Sequência padrão:**

1. **Edite** `batch/batch-input.tsv` — uma linha por JD.

2. **Dry-run** (recomendado primeiro):

   ```bash
   ./batch/batch-runner.sh --dry-run
   ```

3. **Rode** — sequencial ou paralelo:

   ```bash
   ./batch/batch-runner.sh                       # um de cada vez
   ./batch/batch-runner.sh --parallel 2          # dois concorrentes
   ./batch/batch-runner.sh --parallel 3          # três concorrentes
   ./batch/batch-runner.sh --parallel 2 --min-score 4.0  # persiste apenas alto fit
   ```

4. **Retry falhas** (rede / limitação de taxa):

   ```bash
   ./batch/batch-runner.sh --retry-failed --max-retries 3
   ```

5. **Relatórios** caem em `reports/` como
   `{id}-{company}-{AAAA-MM-DD}.md`. Linhas de resumo são anexadas a
   `batch/tracker-additions/`.

6. **Merge no tracker:**

   ```bash
   node merge-tracker.mjs                 # aplica as adições do batch
   node merge-tracker.mjs --dry-run       # preview do merge
   ```

   O comando merge deduplica entradas e arquiva arquivos processados
   em `batch/tracker-additions/merged/`.

A SPA expõe os relatórios resultantes em `#/reports` (paginados,
score-pill colorido) e as linhas do tracker em `#/tracker` —
exatamente como se você tivesse adicionado cada uma via `#/evaluate`.
Combine com o botão de manutenção **▶ Merge** em `#/tracker` se
preferir não descer ao CLI.

### Setup do Playwright ([set-up-playwright](https://career-ops.org/docs/introduction/guides/set-up-playwright))

Necessário para duas features do career-ops:

- **Preenchimento de formulário** em `/career-ops apply` (passo 3
  acima — Playwright abre o navegador, lê labels de campos, sugere
  respostas).
- **Geração de PDF** via `/career-ops pdf` e o botão
  **📄 Gerar PDF** da SPA em `#/cv` / `#/reports/:slug` /
  `#/evaluate` / `#/deep` / `#/interview-prep`.

**Fallback quando o Playwright está ausente:** o fluxo de apply faz
fallback para WebFetch (preview de formulário só texto, sem
click-fill). A geração de PDF simplesmente dá erro.

**Setup principal (rode a partir da raiz do projeto pai career-ops):**

```bash
# Instala o Chromium para o Playwright
npm install
npx playwright install chromium

# Registra o Playwright MCP para que o Claude Code consiga dirigir formulários
claude mcp add playwright npx @playwright/mcp@latest

# Verifica os três componentes (Chromium, lib Playwright, MCP)
npm run doctor
```

**Registro alternativo do MCP** — adicione a
`.claude/settings.local.json`:

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["-y", "@playwright/mcp@latest"]
    }
  }
}
```

**Notas de comportamento:**

- **Headless por padrão.** O Playwright opera silenciosamente. Para
  observar o navegador em ação, diga ao Claude `open up with
  playwright the browser and fill out the entire form.`
- **Três papéis em um pacote** — o npm install do Playwright te dá
  a biblioteca de automação de navegador, o motor de renderização
  de PDF para `/career-ops pdf`, e (via o MCP) o workflow de
  preenchimento de formulário dentro do Claude Code.
- **Verifique antes de confiar** — `npm run doctor` confirma que
  todos os três estão operacionais. A página Health da SPA expõe uma
  verificação `Playwright (parent node_modules)` que falha rápido se
  estiver ausente.

---

## 15. Preparação para entrevistas

Esta é a fase pós-research, pré-entrevista. Três artefatos neste app
convergem:

1. **Arquivos de deep research salvos** em `interview-prep/`, um por
   par empresa-cargo que você rodou. Navegue da página **Pesquisa**
   ou diretamente via `/api/interview-prep`.
2. **Modo Patterns** (`#/patterns`) — gera um prompt
   auto-reflexivo: "ao longo das minhas últimas N entrevistas /
   ofertas / rejeições, que padrões se mantêm?" Útil quando você
   acumulou 5+ linhas no tracker.
3. **Modo Interview-prep** (`#/interview-prep`) — pré-preenche um
   one-pager para uma rodada específica que vai acontecer
   (behavioral, técnica, system design). A saída vai para a mesma
   pasta `interview-prep/`.

### Workflow recomendado

Para cada entrevista que você tem agendada:

1. **Re-rode Deep** (ou abra o arquivo salvo) no dia anterior.
2. **`#/interview-prep`** — gere um one-pager para a rodada
   específica. Cole nas suas anotações.
3. **Rodadas de system design / coding** — abra `#/training` e peça
   um refresher direcionado de 30 minutos sobre o subsistema
   específico que o JD enfatiza.
4. **Rodadas de remuneração** — abra o arquivo de deep research,
   salte para "Negotiation leverage points." Traga 2–3 datapoints
   específicos (banda Glassdoor, funding recente, oferta comparável
   em outra empresa).
5. **Rodadas behavioral** — puxe histórias STAR+R do seu `cv.md`
   que caem na seção B do report Evaluate original.

Depois da entrevista, imediatamente:

1. Atualize a linha do tracker: status → `Responded` (depois
   `Interview`, `Offer`, etc.).
2. Rode `#/followup` para redigir o email de agradecimento.
3. Se você conseguiu nova informação (faixa de remuneração,
   composição do time, surpresa de stack), edite o
   `interview-prep/<company>-<role>.md` salvo com
   `## Post-round notes` para que o seu eu-futuro tenha.

---

## 16. Activity log + Solução de problemas

### Activity log (`#/activity`)

Trilha de auditoria de cada requisição que altera estado e que bate
no servidor. Registra: adições ao pipeline, escritas no tracker,
saves de CV, saves de JD, execuções de evaluate, execuções de deep
research, execuções de scan, mudanças de config, execuções de mode.

Segredos (`ANTHROPIC_API_KEY`, `GEMINI_API_KEY`) são redigidos na
entrada; você nunca verá um valor real de chave em
`data/activity.jsonl`.

Filtre por prefixo de ação (`pipeline.`, `cv.`, `evaluate`, `scan.`,
etc.). 25 linhas por página; o servidor retorna até os 500 eventos
mais recentes.

### Solução de problemas

| Sintoma | Causa provável | Solução |
|---|---|---|
| Página Health em vermelho no `cv.md` | Primeira execução, arquivo ainda não existe | `touch $CAREER_OPS_ROOT/cv.md` e dê refresh. |
| Health vermelho em `Profile customized` | `candidate.full_name` ainda é `Jane Smith` | Edite `config/profile.yml`. |
| `hh.ru: HTTP 451` ou `403` no log do scan | O IP de saída está fora da Rússia, ou o hh.ru o marcou como VPN/datacenter | Execute a partir de um IP **residencial** russo. Não existe chave nem configuração de User-Agent — o scanner envia um UA de navegador sozinho. |
| `gemini-eval.mjs: ERR_MODULE_NOT_FOUND` | Dependências do projeto pai não instaladas | `cd $CAREER_OPS_ROOT && npm install`. |
| Erros no Generate PDF | Playwright não instalado no pai | `cd $CAREER_OPS_ROOT && npx playwright install chromium`. |
| `/career-ops apply` diz "no report found" | O pipeline nunca pontuou este JD | Rode `/career-ops pipeline` (ou `#/evaluate`) primeiro; veja os pré-requisitos da §14. |
| `batch-runner.sh: no such file` | Rodando do diretório errado | `cd $CAREER_OPS_ROOT` antes de invocar `./batch/batch-runner.sh`. |
| Servidor reporta `EADDRINUSE: 4317` | Instância antiga ainda rodando | `pkill -f 'node server/index.mjs'` e reinicie. |
| Chamada LLM live trava > 2 min | Prompt enorme ou Anthropic lento | Verifique a flag Anthropic em `/api/health`; o servidor faz soft-cap em prompts de 256 KB e retorna 413. |
| Preview do pipeline mostra `(unsafe redirect)` | Postagem redirecionou para um IP privada / loopback | Esta é uma feature de segurança (REVIEW-B1). O alvo do redirect é rejeitado e a URL original permanece inalterada. |
| Texto da linha do tracker quebra a tabela | Pipe no nome da empresa pre-v1.9.1 | Atualize para v1.9.1+ — pipes são escapados ponta a ponta (BF-1). |
| `npm test` falha em clone fresco | Os testes assumem layout do projeto pai | Use `CAREER_OPS_ROOT=$(mktemp -d)` e bootstrap fixtures. |


Para diagnóstico mais profundo: rode **Executar doctor** na página Health,
copie a saída, e busque a issue no rastreador em
<https://github.com/Fighter90/career-ops-ui/issues>.


---

## 17. Como adicionar uma nova fonte de portal de vagas

O career-ops-ui trata cada job board como um **adapter** — um único arquivo em [`server/lib/sources/<slug>.mjs`](../../server/lib/sources/) que sabe como buscar e normalizar os resultados de um portal. Atualmente o registry `server/lib/sources/` inclui **160** fontes — **155 em inglês + 5 russas**. O conjunto em inglês abrange os principais ATSes (Greenhouse / Ashby / Lever / Workable / SmartRecruiters / Workday), agregadores de todo o board selecionados por um `provider:` explícito (RemoteOK, Remotive, We Work Remotely, NoDesk, Get on Board, Amazon, …), e ATSes por tenant autodetectados a partir de um host `careers_url` ou de uma URL `api:` explícita (BambooHR, Personio, Recruitee, Teamtailor, Avature, SAP SuccessFactors, …). Os boards da plataforma **Deel** (`jobs.deel.com/<slug>` — o board multi-tenant onde Klarna e outros publicam) são autodetectados pela URL: adicionar um são duas linhas no portals.yml. **A lista completa nunca precisa ser contada à mão aqui — ela é autodescoberta a partir de `server/lib/sources/` e exibida ao vivo no dropdown Source de `#/scan`.** Veja a §5 para o YAML e `docs/portals-examples.md` para entradas prontas para copiar e colar.

> **v1.69.0 (P-14) — auto-descoberta drop-in.** Adicionar uma 12.ª fonte é agora
> um **drop puro de arquivo**. O registry
> ([`server/lib/sources/registry.mjs`](../../server/lib/sources/registry.mjs))
> não mantém mais uma lista manual — na inicialização ele escaneia esta pasta
> (`readdirSync` + dynamic `import()`) e coleta o bloco `export const meta`
> de cada `*.mjs`. Escreva o adapter, declare seu `meta`, e ele aparece
> imediatamente no scanner, no dropdown de filtros do `#/scan` e no
> dispatcher RU — **sem nenhuma edição em `registry.mjs`**. (Fontes RU ainda precisam
> de uma linha no `portals.yml` do projeto pai; veja o Passo 5.)

### Passo 1 — Escreva o adapter

Crie `server/lib/sources/<slug>.mjs`. Dois padrões funcionam dependendo de
se a fonte tem uma API JSON ou só renderiza HTML:

**Fonte com API** (mais limpo — use sempre que o site tiver um
endpoint de dados aberto):

```js
// server/lib/sources/example.mjs
const ENDPOINT = 'https://example.com/api/v1/vacancies';
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ...';

// v1.69.0 (P-14) — metadados auto-descritivos. O registry auto-descobre
// este bloco na inicialização; ISTO é o que registra a fonte (veja o Passo 2).
export const meta = {
  value: 'example',          // ← deve ser igual ao job.source escrito abaixo
  label: 'Example.com',      // ← exibido no dropdown de filtros do #/scan
  region: 'ru',              // ← 'en' (varredura ATS) | 'ru' (dispatcher regional)
  configKey: 'example',      // ← apenas RU; a chave usada no portals.yml
};

export async function searchExample(query, opts = {}) {
  const { onlyRemote = false, fetchImpl = fetch, signal } = opts;
  const res = await fetchImpl(`${ENDPOINT}?text=${encodeURIComponent(query)}`, {
    signal,
    headers: { 'User-Agent': UA, Accept: 'application/json' },
  });
  if (!res.ok) {
    const err = new Error(`Example: HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  const data = await res.json();
  return (data.items || []).map(normalizeExample);
}

function normalizeExample(item) {
  return {
    id: `example-${item.id}`,
    title: item.title || '',
    company: item.company?.name || '',
    url: item.url || '',
    salary: item.salary || '',
    location: item.location || '',
    isRemote: !!item.remote,
    workplaceType: item.remote ? 'Remote' : 'Onsite',
    relocates: false,
    date: item.posted_at || '',
    snippet: (item.description || '').slice(0, 240),
    source: 'example',           // ← deve corresponder ao `meta.value` exatamente
  };
}
```

**Fonte com HTML-scrape** (quando não há API — veja
[`getmatch.mjs`](../../server/lib/sources/getmatch.mjs) e
[`geekjob.mjs`](../../server/lib/sources/geekjob.mjs) para exemplos completos):

```js
const BASE = 'https://example.com';

export async function searchExample(query, opts = {}) {
  const { fetchImpl = fetch, signal } = opts;
  const res = await fetchImpl(`${BASE}/vacancies?q=${encodeURIComponent(query)}`, {
    signal,
    headers: { 'User-Agent': UA, Accept: 'text/html' },
  });
  if (!res.ok) {
    throw Object.assign(new Error(`Example: HTTP ${res.status}`), { status: res.status });
  }
  return parseExampleCards(await res.text());
}

export function parseExampleCards(html) {
  // …regex-based card extraction. Return [] on parse failure (DON'T throw):
  // a healthy 200 with no parseable cards is "no results", not "error",
  // so the multi-source scanner can keep going.
}
```

Três contratos que todo adapter DEVE honrar:

- **Exportar um bloco `meta` válido** (veja o Passo 2). Sem ele o registry
  ignora silenciosamente o arquivo (um `console.warn` na inicialização) e a fonte
  nunca aparece.
- **Aceitar `{ onlyRemote, fetchImpl, signal }` em `opts`.** `fetchImpl`
  é o que torna os adapters testáveis sem rede; `signal` é necessário
  para propagação de desconexão do cliente (REVIEW-B3).
- **Retornar registros com o formato comum** —
  `{ id, title, company, url, salary, location, isRemote, workplaceType,
  relocates, date, snippet, source }`, onde `source` corresponde ao
  `meta.value`.

### Passo 2 — Declare o `meta` do adapter (auto-registro)

Este é o passo completo de registro. **Você não edita `registry.mjs`.**
Basta garantir que o adapter exporte um bloco `meta` — o registry
o auto-descobre na inicialização:

```js
// at the top of server/lib/sources/example.mjs
export const meta = {
  value: 'example',          // job.source value AND #/scan option.value
  label: 'Example.com',      // display label in the dropdown
  region: 'ru',              // 'en' | 'ru'
  configKey: 'example',      // RU only — key in portals.yml::russian_portals.sources
};
```

Como a descoberta valida (um arquivo que falha em qualquer regra é ignorado, com um
aviso `[sources/registry]`, para que uma branch parcialmente migrada permaneça diagnosticável):

- `value` — string não vazia. DEVE corresponder ao `job.source` do seu adapter.
- `label` — string não vazia.
- `region` — exatamente `'en'` ou `'ru'`; qualquer outro valor é rejeitado.
- `configKey` — **obrigatório** para `region: 'ru'`, ignorado para `'en'`.

`region: 'en'` entra na varredura ATS (auto-descobre a partir dos padrões de URL de
`tracked_companies`); `region: 'ru'` entra no dispatcher regional. A API pública
(`SOURCES`, `SOURCES_BY_REGION`, `RU_CONFIG_KEYS`, `getRegionalSources`) é
reconstruída a partir de cada `meta` descoberto, ordenado `en` primeiro depois `ru`,
alfabético por label dentro de cada região — assim a ordem do dropdown permanece
estável para os usuários.

### Passo 3 — Conecte ao dispatcher (apenas RU)

Fontes ATS EN se auto-descobrem a partir dos padrões de URL de `tracked_companies` —
sem mais configuração necessária. Para fontes RU, abra
[`server/lib/ru-scanner.mjs`](../../server/lib/ru-scanner.mjs), encontre
a tabela `RU_DISPATCH`, e adicione uma linha:

```js
import { searchExample } from './sources/example.mjs';
// …
const RU_DISPATCH = {
  // …existing…
  example: { label: 'example.com', search: searchExample },
};
```

O loop do dispatcher chama `entry.search(query, opts)` para cada chave
presente em `cfg.sources`. Nenhuma outra alteração de código é necessária.

### Passo 4 — Teste (mockado, nunca em rede real)

Crie um arquivo em `tests/sources-<slug>.test.mjs`. Rede real é
**proibida** nos testes (contrato CI-isolation):

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { searchExample } from '../server/lib/sources/example.mjs';

test('searchExample normalizes one record', async () => {
  const fetchImpl = async () =>
    new Response(
      JSON.stringify({ items: [{ id: 1, title: 'Backend Engineer' }] }),
      { status: 200, headers: { 'content-type': 'application/json' } }
    );
  const out = await searchExample('q', { fetchImpl });
  assert.equal(out.length, 1);
  assert.equal(out[0].source, 'example');
});
```

### Passo 5 — Habilite no seu `portals.yml`

O `portals.yml` do projeto pai é a config do usuário. Adicione o
`configKey` da nova fonte ao array:

```yaml
russian_portals:
  sources: ["hh", "habr", "trudvsem", "getmatch", "geekjob", "example"]
  area: 113
  per_page: 50
  only_remote: false
  queries:
    - "Senior PHP"
    - "Senior Go"
```

Recarregue `#/scan` no navegador. O dropdown do filtro de fonte capta a
nova entrada automaticamente (única fonte da verdade via
[`GET /api/scan/sources`](../../server/lib/routes/scan.mjs) →
[`registry.mjs`](../../server/lib/sources/registry.mjs)). O
botão 🌐 Buscar agora inclui a nova fonte em cada varredura regional.

### Adapters de referência (espelhe estes para novas fontes)

| Arquivo do adapter | Tipo | Notas |
|---|---|---|
| [`hh.mjs`](../../server/lib/sources/hh.mjs) | JSON API | Adapter de API RU canônico; fallback de UA ciente de geo. |
| [`trudvsem.mjs`](../../server/lib/sources/trudvsem.mjs) | JSON API | Open-data do governo russo; sem barreira de IP. |
| [`habr.mjs`](../../server/lib/sources/habr.mjs) | HTML scrape | Quadro tech russo; parser de cards baseado em regex. |
| [`getmatch.mjs`](../../server/lib/sources/getmatch.mjs) | HTML scrape | Parser defensivo, `[]` em falha de parse. |
| [`geekjob.mjs`](../../server/lib/sources/geekjob.mjs) | HTML scrape | Mesmo estilo defensivo do GetMatch. |
| [`greenhouse.mjs`](../../server/lib/sources/greenhouse.mjs) | JSON API | Adapter ATS EN canônico; usa o padrão de URL `tracked_companies`. |

### Pitfalls comuns

- **Esquecer o `export meta`.** Desde a v1.69.0 o bloco `meta` é a
  *única* coisa que registra uma fonte. Sem `meta` (ou com um malformado) =
  o arquivo é ignorado silenciosamente na inicialização com um único aviso
  `[sources/registry] <file> has no valid \`export const meta\` — skipped`,
  e a fonte nunca chega ao dropdown. Verifique o log do servidor
  se um adapter novo não aparecer.
- **Divergência do campo `source`.** A string escrita pelo seu adapter DEVE
  corresponder ao `meta.value` exatamente. Se divergirem, o
  dropdown do filtro de `#/scan` mostrará a fonte mas ao selecioná-la
  filtrará todas as linhas (porque a verificação de igualdade é `r.source === fs`).
- **Lançar exceção em falha de parse.** Scrapers HTML DEVEM retornar `[]` num
  200 saudável sem cards parseáveis. Lançar exceção quebra o loop do
  dispatcher multi-fonte — uma estrutura HTML ruim mata todas as outras fontes para
  a mesma consulta.
- **Esquecer `fetchImpl` / `signal`.** Sem eles, seu adapter
  não pode ser testado em unit tests sem acessar a rede real, e desconexões do
  cliente não se propagam (o fetch em background segue vivo após o
  usuário fechar a aba).
- **Confiar em `tracked_companies` para RU.** Essa lista é só para fontes
  ATS EN. Os adapters RU se autoabastecem a partir de
  `russian_portals.queries` — sem entradas por empresa.

---

## 18. Notificações (🔔 na barra superior)

> v1.58.34 — todo toast no canto inferior direito também é capturado em um diário in-memory (limite 50, mais antigos descartados). Clique no 🔔 da barra superior para abrir o drawer **Notificações** e revisar o que perdeu. O diário é por aba/sessão — fechar a aba o limpa.

O drawer **só abre ao clicar no sino** (ou Enter / Space com foco). Nunca abre sozinho. O badge vermelho conta entradas não vistas; abrir o drawer reseta o badge.

### Categorias

| Categoria | Quando dispara | Pista visual |
|---|---|---|
| **Sucesso** | `Salvo`, `Copiado`, `Atualizado`, scan completo, CV importado, ações de apply-checklist, perfil salvo | borda esquerda verde; toast verde |
| **Erro** | URL inválida, erros de API com postfix `(MÉTODO /caminho · HTTP NNN)`, falhas de rede, duplicatas de pipeline-400, doctor/verify exit ≠ 0 | borda esquerda vermelha; toast vermelho; postfix em `Detalhes` (U-4) |
| **Info / progresso** | `Running doctor.mjs…`, `Refreshing…`, `Loading…`, progresso do scan | borda esquerda cinza |


Cada entrada mostra hora local, mensagem humana e, se houver, postfix técnico em monospace.

### O que NÃO é notificação

- Modal de resultado de Doctor / verify (modal, não toast).
- Linhas SSE em `#/scan` / `#/auto` (vão direto pro corpo da página).
- Estados de spinner sem toast.

### Teclado

- **Clique** ou **Enter / Space** no sino → abrir.
- **Esc**, **×**, ou novo clique no sino → fechar; foco volta ao sino.


## 19. Localizar o app para o seu idioma

A interface é distribuída em 18 idiomas (English, Español, Français, Português, 한국어, 日本語, Русский, 简体中文, 繁體中文, Polski, Dansk, العربية, Deutsch, Italiano, Türkçe, हिन्दी, தமிழ், Tiếng Việt). Cada rótulo na tela vem de um dicionário de traduções, e você pode adicionar ou corrigir um idioma sem mexer na lógica do app.

**Onde ficam as traduções.** Desde a v1.60.0 cada idioma é um arquivo próprio em `public/js/lib/locales/` — `i18n-dict.en.js`, `i18n-dict.es.js`, `i18n-dict.ru.js`, etc. — uma lista simples de pares `'chave': 'texto'`. Um `i18n-dict.aliases.js` compartilhado faz com que chaves que devem ler igual (um rótulo do menu e o título da sua página) apontem para uma única tradução. `i18n-dict.js` monta tudo no carregamento; você nunca o edita.

**Corrigir ou adicionar um texto.** Abra o arquivo do seu idioma, encontre a chave (ex.: `'nav.scan'`) e edite o texto. Para adicionar um rótulo novo, acrescente a mesma chave aos **18** arquivos de idioma com o valor traduzido e use-a na página via `t('sua.chave')`. Rode `npm test` — ele falha se algum idioma estiver sem a chave, então nada é publicado pela metade.

**Adicionar um idioma novo.** Copie `i18n-dict.en.js` para `i18n-dict.<código>.js`, traduza cada valor e registre o código em `i18n.js` (a lista de idiomas + autodetecção do navegador), no montador `i18n-dict.js`, e adicione uma linha `<script>` em `index.html`. O checklist completo — incluindo o snapshot de testes e os arquivos de ajuda / README — está em `docs/LOCALIZATION.md`.

**Bom saber.** O seletor de idioma fica no rodapé da barra lateral; sua escolha é lembrada por navegador. As mensagens de diagnóstico do servidor permanecem em inglês de propósito (para os logs ficarem consistentes) — apenas a interface na tela é traduzida.

Veja **`docs/LOCALIZATION.md`** no repositório para o guia de localização completo, passo a passo.

## 20. Estatísticas por cargos-alvo (`#/stats`)

A página **Analytics → Estatísticas por cargo-alvo** transforma os dados esparsos que suas varreduras já coletam em um retrato do mercado para os cargos que você realmente está buscando: contagem de vagas e níveis salariais por país, além de uma tendência que você pode acompanhar ao longo do tempo. Nada é inventado: ela só agrega o que os scanners encontraram e é honesta sobre o quão pequena é a amostra.

### De onde vêm os números

- Os **cargos-alvo** são lidos do seu Perfil (`config/profile.yml` → target roles), nunca fixados no código. Defina-os primeiro em `#/profile`; sem cargos, a página mostra um aviso "defina seus cargos-alvo" em vez de gráficos vazios.
- **As vagas** vêm da sua varredura mais recente (rode uma primeiro em `#/scan`). A localização de cada vaga é mapeada para um país (o mesmo detector do filtro de país da varredura) e sua string salarial é analisada e normalizada para **USD** por meio de uma tabela de câmbio aproximada.
- Tudo é agregado **no seu navegador**: nenhum dado sai da sua máquina, e a única coisa que a página chega a gravar é um snapshot que você salva explicitamente.

### Como ler os gráficos

- **Vagas por país**: quantas vagas correspondentes há em cada país. Use os filtros de **Cargo** e **País** no topo para restringir a um único cargo-alvo ou a um único país.
- **Salário mediano por país (USD)**: o salário intermediário analisado por país. Só são contadas as vagas com salário interpretável; o tamanho da amostra aparece ao lado do gráfico, e os valores são convertidos a taxas aproximadas, então leia como *indicativo*, não exato. Um `¥` isolado (ambíguo entre o iene japonês e o yuan chinês) é descartado em vez de adivinhado, para evitar uma grande distorção de FX.
- Quando a varredura atual não tem salários interpretáveis, o gráfico salarial informa isso em vez de inventar números.

### Salvar snapshots e acompanhar a tendência

- Clique em **Salvar snapshot** para acrescentar o agregado atual a `data/role-stats.jsonl`. Cada snapshot recebe um carimbo de data/hora no servidor; os snapshots são a única coisa que esta página grava e nunca tocam seu CV nem seu perfil.
- O gráfico de **tendência** plota a contagem de vagas ao longo dos seus snapshots salvos: salve um periodicamente (por exemplo, após cada varredura semanal) para observar como o mercado para seus cargos-alvo se move ao longo do tempo.

## 21. Seu documento de duas páginas — encaixe candidato-mercado (`#/two-pager`)

Quase tudo no career-ops-ui pergunta "esta vaga combina com meu CV?". O **documento de duas páginas** responde à outra metade: "esta vaga combina com o que *eu realmente quero*?". Ele é inspirado no **"documento de duas páginas de Mnookin"** de *Never Search Alone* — uma declaração curta, em primeira pessoa, do que te dá energia, do que você exige e do que você não aceitará. Abra-o em **Configuração → Documento de duas páginas 🎯**.

**Autopreenchimento por IA + exportação (v1.100).** O "✨ assistente de preenchimento IA" agora preenche todos os campos ao vivo do seu CV (revise e salve); **👁 Pré-visualizar e exportar** renderiza o two-pager e o exporta para Markdown, PDF ou DOCX.

### O que você preenche

- **Quem eu sou** — algumas frases em primeira pessoa sobre sua trajetória e o tipo de cargo em que você se destaca.
- **Ambiente-alvo** — o tamanho, o estágio e a cultura de empresa que você busca.
- Cinco listas de chips — digite e pressione **Enter** (ou vírgula) para adicionar cada item, clique em **×** para removê-lo:
  - **O que eu amo** — energizantes (remoto, autonomia, greenfield, mentoria…).
  - **Requisitos obrigatórios** — exigências duras (um salário mínimo, um país, uma stack…).
  - **O que eu odeio** — desgastantes (plantão, reuniões intermináveis, só legado…).
  - **Impeditivos** — nãos absolutos (só presencial, sem patrocínio de visto, abaixo de um número…).
  - **Inegociáveis** — limites (localização, remoto, salário mínimo…).

Clique em **Salvar documento de duas páginas** para persisti-lo. Ele é gravado na **camada de usuário do seu projeto pai career-ops** em `config/two-pager.yml`, então — como seu CV e seu perfil — ele **nunca** é sobrescrito quando você atualiza o sistema.

### O assistente de preenchimento com IA

Não sabe como formular? Clique em **✨ Assistente de preenchimento com IA**. Ele monta um prompt pronto para executar (o formato Mnookin, com seu CV e seu perfil embutidos) e o exibe em um diálogo. Execute esse prompt em qualquer LLM e depois cole os campos YAML resultantes de volta no formulário. O assistente só usa **o seu próprio** CV e perfil — ele nunca inventa fatos sobre você, e nenhuma chamada de API ao vivo é feita a partir deste botão.

### A pontuação de encaixe com o que você quer

Depois de salvar um documento de duas páginas, cada vaga em **`#/scan`** ganha um pequeno selo **`◎ N`** (0–100). Ele compara o **tipo de trabalho** (remoto/híbrido/presencial), o **país**, o **salário mínimo** e a **realocação** de cada vaga com seu documento de duas páginas — um selo verde significa bom encaixe, vermelho significa que um impeditivo disparou. Passe o cursor por cima para ver os detalhes (✓ o que combinou, ✗ qual impeditivo foi violado).

Ele é deliberadamente honesto: quando uma vaga não dá **nenhum sinal comparável** (por exemplo, se suas preferências são todas texto livre que uma linha de varredura não consegue confirmar), **nenhum selo é exibido** — o sistema nunca inventa um número. A violação de um **impeditivo** duro pesa mais do que um **ódio** brando pela mesma coisa. Além do selo, seu documento de duas páginas salvo é embutido em cada **avaliação** com LLM, então suas preferências declaradas moldam também o veredicto escrito, não apenas o encaixe CV-vs-vaga.

## 22. Entrevista simulada (`#/mock-interview`)

Ler a preparação de entrevistas é uma coisa; *dizer as respostas em voz alta* é outra. A página **Entrevista simulada** (abra-a em **Preparação de entrevistas → Entrevista simulada 🎤** na barra lateral) executa um ensaio turno a turno contra uma vaga específica, apoiado no seu próprio CV, perfil, documento de duas páginas e banco de histórias. Não é uma lista de perguntas enlatadas — o entrevistador reage ao que você realmente diz.

### Iniciar uma sessão

- Informe uma **vaga-alvo** (e opcionalmente uma **empresa**). Cole também a **descrição da vaga** se você a tiver — as perguntas ficam visivelmente mais afiadas.
- Clique em **Iniciar entrevista**. O entrevistador abre com uma pergunta focada, adaptada à vaga e à sua trajetória.
- Digite sua resposta e clique em **Enviar resposta**. Repita quantas vezes quiser — é uma conversa, não um questionário fixo.

### O que cada turno lhe dá

Depois de cada resposta, o entrevistador responde com três partes:

- **Feedback** — o que funcionou (pontos fortes) e o que faltou, formulado em termos **STAR+R** (Situação, Tarefa, Ação, Resultado, Reflexão). Ele nomeia a dimensão específica que você pulou.
- **Pontuação** — um rápido `N/5` com uma justificativa de uma linha, para que você sinta o progresso ao longo de uma sessão.
- **Próxima pergunta** — um acompanhamento que sonda deliberadamente a parte mais fraca da sua última resposta.

Tudo se apoia nos seus materiais reais: `cv.md`, `config/profile.yml`, `config/two-pager.yml` e seu banco de histórias STAR+R (`interview-prep/story-bank.md`) são todos embutidos no prompt. O entrevistador pressionará sobre lacunas genuínas, mas nunca inventa experiência que você não tem. Se nenhuma chave de LLM estiver configurada, a página lhe entrega um prompt pronto para executar e colar em qualquer assistente — o mesmo recurso honesto usado em outras partes do app.

### Salvar e revisitar sessões

Clique em **Salvar transcrição** para guardar um ensaio finalizado. Ele é gravado na camada de usuário do seu projeto pai em `interview-prep/mock-{company}-{role}-{date}.md`, de modo que fica junto às suas outras notas de preparação de entrevistas e nunca é sobrescrito pelas atualizações do sistema. A lista de **Sessões salvas** no rodapé da página permite reabrir qualquer transcrição ou excluí-la. Use **Nova entrevista** para começar do zero com uma vaga diferente.

## 23. Networking e pesquisa aprofundada de empresas (`#/networking`)

Candidatar-se pela porta da frente é só metade do jogo — a outra metade é *conhecer alguém*, ou pelo menos saber quem procurar e o que dizer. A página **Networking** (abra em **Pesquisa aprofundada → Networking 🤝** na barra lateral) transforma uma empresa em um plano concreto para conseguir uma entrevista, baseado no seu próprio CV, perfil e two-pager.

### Montando um plano

- Informe uma **empresa** (obrigatório) e, opcionalmente, um **cargo** e a **descrição da vaga**. A descrição afina os ganchos de "por que eu encaixo".
- Clique em **Montar plano**. Com uma chave de LLM ele roda ao vivo e renderiza o plano na hora; sem chave ele te entrega um prompt pronto para colar em qualquer assistente (o mesmo fallback honesto usado em todo o app — nada é inventado).

### O que o plano contém

O plano volta em quatro seções:

- **Dossiê da empresa** — um resumo enxuto do que a empresa faz, sinais recentes que valem a pena citar e dois ou três ganchos de "por que eu encaixo" extraídos da sua trajetória real.
- **Quem contatar** — de três a cinco personas-alvo (o gestor de contratação do time, um recrutador interno, um engenheiro sênior do time, um contato próximo ou de ex-alunos) com uma **string de busca do LinkedIn** concreta para encontrar cada um. Ele nunca inventa nomes reais — diz como encontrar as pessoas certas.
- **Caminho de apresentação mais próximo** — a rota quente de entrada mais realista para *a sua* trajetória: um empregador, escola ou comunidade em comum; um contato de segundo grau; ou uma mensagem fria de alto sinal quando essa for genuinamente a melhor opção.
- **Rascunhos de abordagem** — mensagens curtas e específicas (de três a cinco frases, sem enrolação) para as suas principais personas, baseadas nos seus pontos de prova reais para que não soem genéricas.

### Salvando e revisitando planos

Clique em **Salvar plano** para guardar um. Ele é gravado na camada de usuário do seu projeto pai em `networking/net-{company}-{role}-{date}.md` — seu próprio arquivo, nunca sobrescrito por atualizações do sistema. A lista de **Planos salvos** no final da página permite reabrir ou excluir qualquer plano. Como os rascunhos e as personas se baseiam apenas nos seus materiais reais, trate-os como um primeiro rascunho sólido para personalizar — não como um roteiro para enviar às cegas.

## 24. CV Studio (`#/cv-studio`)

**Adicionar ao CV (v1.117.0).** Um novo cartão transforma um projeto, publicação ou página de portfólio (URL ou texto colado) em tópicos prontos para ATS baseados SOMENTE nessa fonte — métricas, empregadores ou datas ausentes são omitidos, nunca inventados. Você revisa as sugestões e cola as aceitas no editor de CV; nada é gravado automaticamente e URLs passam pelo mesmo validador anti-SSRF do pipeline.

A página `#/cv` é onde você *escreve* seu CV; o **CV Studio** (abra-o em **Setup → CV Studio 🎨** na barra lateral) é onde você o *aprimora*. Ele dá ao seu `cv.md` três ferramentas honestas, duas das quais nunca saem do seu navegador.

**Adaptar a uma vaga (v1.101).** Cole uma descrição de vaga e o CV Studio produz um currículo adaptado mais uma carta de apresentação, passados por uma verificação estilo recrutador (erros bloqueiam, avisos aconselham), baseado apenas nos seus materiais.

### Diagnóstico do currículo

No instante em que você abre a página, ele pontua seu CV de 0 a 100 e lista as constatações por verificação, cada uma com uma breve explicação para que *você* decida o que mudar (ele nunca reescreve em silêncio):

- **Tamanho** — o CV está numa faixa saudável de uma a duas páginas?
- **Impacto quantificado** — que proporção dos seus tópicos inclui um número ou métrica real? Recrutadores procuram por eles ao passar os olhos.
- **Verbos de ação fortes** — sinaliza frases fracas como "responsável por" ou "ajudei".
- **Jargões** — sinaliza clichês vazios ("orientado a resultados", "trabalha bem em equipe").
- **Seções essenciais** — verifica se há Resumo, Experiência, Formação e Habilidades.
- **Dados de contato** — garante que haja um e-mail.

Isso roda inteiramente no seu navegador, sem nenhum LLM — os números são determinísticos e nada é inventado.

### Máscara de privacidade

Antes de compartilhar seu CV como amostra de escrita ou captura de tela, a **Máscara de privacidade** oculta os dados de identificação pessoal: e-mail, telefone, links/perfis e endereço, além do seu **nome → iniciais** se você optar por isso e o inserir. Ative ou desative cada categoria, copie a versão mascarada e compartilhe com segurança. Tudo acontece integralmente no navegador, informa exatamente quantos itens foram ocultados e nunca armazena ou transmite o original.

### Torne humano (correspondência de voz)

Cole uma frase ou um parágrafo engessado — aquele tipo de redação genérica de IA que soa como texto padrão — e **Torne humano** o reescreve na *sua* voz. A reescrita é fundamentada no servidor no seu `voice-dna.md` (como sua escrita soa) e nos seus `writing-samples/` (sua prosa real). A regra rígida: ele pode reordenar, enxugar e reajustar a voz, mas **nunca** vai introduzir um fato, métrica ou conquista que já não esteja no texto que você colou. Com uma chave de LLM, ele reescreve ao vivo; sem chave, ele entrega um prompt pronto para colar em qualquer assistente. Depois edite seu CV na página `#/cv` como de costume — o CV Studio sugere, você decide.

### Verificação de frases de efeito (v1.262.0)

O cartão **Verificação de frases de efeito** analisa qualquer texto colado em busca de 27 frases de efeito de currículo ("passionate about", "proven track record", "leveraged", "spearheaded"…) e destaca as ocorrências exatas. Um travessão entre anos — `2022–2024` — é um intervalo de datas, não um clichê, mas `20–30%` é marcado como clichê. É somente leitura: nada é gravado em lugar algum. O checklist de **Adaptar a uma vaga** conta frases de efeito como seu sexto invariante.

### Dica "Reaproveitar um CV anterior?"

Quando você escolhe uma descrição de vaga salva no CV Studio, uma dica esmaecida de uma linha diz se você já adaptou um CV para uma vaga parecida. O app compara a descrição selecionada com suas outras descrições salvas (uma pontuação determinística de sobreposição de palavras mais uma checagem de senioridade — sem IA, sem salvar nada) e mostra a melhor correspondência como um de três veredictos:

- **reaproveitar** — muito parecida com uma descrição salva; você provavelmente pode reaproveitar aquele CV como está.
- **reaproveitar com edições** — parecida; reaproveite aquele CV mas dê uns retoques.
- **regenerar** — nenhuma descrição salva realmente parecida, então adapte um CV novo.

A dica aparece automaticamente assim que você tem pelo menos duas descrições salvas, e se atualiza quando você troca a descrição selecionada. É só um empurrãozinho — nunca muda seu CV nem suas descrições.

## 25. Memória (`#/memory`)

Todas as outras páginas começam do zero a cada vez. A **Memória** (abra em **Configuração → Memória 🧠** na barra lateral) é o único lugar em que você diz algo ao assistente *uma vez* e isso fica gravado. Ela guarda uma nota curta e editável do tipo "lembre-se disto sobre mim" que é injetada em **cada** requisição de IA.

### Para que serve

Use-a para preferências duradouras e estilo de trabalho, por exemplo:

- Os tipos de vagas e empresas que você está buscando (e as que nunca quer ver).
- Como você gosta que as respostas sejam escritas — sucintas ou detalhadas, tom sênior, sem enrolação.
- Restrições firmes que vale a pena repetir — apenas remoto, um piso salarial, sem plantão.

Mantenha-a em preferências e direcionamento. **Não** é o lugar para fatos sobre sua experiência — suas competências, empregadores e conquistas ficam no seu CV, perfil e resumo de duas páginas, que continuam sendo as únicas fontes de qualquer coisa que apareça nos seus CVs e cartas de apresentação. A nota de memória molda *como* o assistente trabalha com você, nunca *o que* ele afirma sobre você.

### Como ela alcança tudo

Quando você clica em **Salvar memória**, a nota é gravada na camada de usuário do seu projeto pai em `config/memory.md` e incorporada ao contexto compartilhado do projeto. Isso significa que ela viaja automaticamente com **cada** requisição de IA — avaliações, entrevistas simuladas, planos de networking, reescritas no CV Studio — e por **cada** provedor que você configurou. Escreva-a uma vez; você não precisa se repetir em cada página. Como seus outros arquivos da camada de usuário, ela nunca é sobrescrita quando você atualiza o sistema, e só sai da sua máquina dentro dos prompts de LLM que você escolher executar.

### Sugerir a partir dos seus dados

Não sabe o que escrever? O **✨ Sugerir a partir dos meus dados** lê o seu rastreador de candidaturas e redige um conjunto de tópicos comportamentais — os padrões no que você persegue, aceita e rejeita. Rode o prompt que ele fornece em qualquer LLM, revise as sugestões e cole uma versão editada na nota. Ele extrai apenas do seu próprio rastreador e nunca inventa fatos; você sempre revisa antes de qualquer coisa ser salva.

## 26. Estatísticas (`#/stats`)

**Aba de padrões de rejeição (v1.117.0).** Uma quarta aba executa o `analyze-patterns.mjs` do pai (somente leitura) e mostra a mistura de resultados, recomendações acionáveis e a taxa de avanço por fornecedor ATS (o sinal de "monocultura algorítmica" — Bommasani et al., FAccT 2026). Fornecedores abaixo da amostra mínima levam asterisco; sem o projeto pai a aba avisa honestamente.

A página **Estatísticas** reúne três visões em uma única seção: um relatório de mercado gerado por IA, análises do seu próprio pipeline e a tendência de vagas para seus cargos-alvo a partir dos seus scans. Alterne entre elas com as abas no topo.

### Relatório de mercado

A aba **Relatório de mercado** pede ao modelo uma análise salarial e do mercado de trabalho dos *seus* cargos-alvo — ela lê seu CV e seu perfil para saber quais cargos e senioridade cobrir. Digite uma **Região / mercado** (por exemplo `Russia`, `EU-remote`, `US` ou `Germany`), escolha uma **Moeda** e clique em **Gerar relatório de mercado**. Você recebe um relatório estruturado com um resumo executivo, salário por nível (mediana mais P10/P25/P75/P92), principais empregadores, uma tabela de habilidades em demanda, frequência de benefícios, a divisão presencial/híbrido/remoto, tendências de 12–24 meses incluindo o impacto da IA e orientação de negociação. Cada número é uma **estimativa direcional do conhecimento de treinamento do modelo** — não são dados coletados nem ao vivo — e o relatório diz isso; trate os números como faixas, não como cotações. Sem uma chave de API configurada você recebe um prompt para copiar e colar em vez de um relatório fabricado. Use **Baixar .md**, **Salvar como PDF** ou **Copiar** para tirar o relatório do app.

### Meu pipeline

A aba **Meu pipeline** representa graficamente o seu próprio tracker de candidaturas — nada externo. Ela mostra quantos cargos você acompanhou, sua distribuição de pontuações, o funil de status, suas principais empresas e cargos, as candidaturas ao longo do tempo e as taxas de conversão (que proporção das candidaturas chega a Applied, Responded, Interview e Offer). É o espelho honesto da sua busca: só reflete o que já está em `data/applications.md`.

### Tendência de cargos-alvo

A aba **Tendência de cargos-alvo** é a visão original: contagem de vagas e salário mediano por país para seus cargos-alvo, agregados a partir do seu scan mais recente, com um seletor de moeda e uma visão geral de **Vagas por cargo-alvo**. **Salvar snapshot** registra o agregado atual para que você possa observar como as contagens de vagas se movem ao longo do tempo, e a linha de tendência relê esses snapshots. Dados esparsos são esperados e rotulados como indicativos — nunca são preenchidos com números inventados.

### Estatísticas detalhadas (v1.269.0)

A aba **{{t:statsd.tab}}** transforma cada aplicação e cada vaga escaneada em um conjunto de dados filtrável — salários na moeda que você escolher, quatro gráficos e uma tabela ordenável com links diretos para `#/reports`.

- **{{t:statsd.currency}}** — conversão USD→EUR/RUB/GBP/CNY a taxas aproximadas documentadas; todos os números, eixos e colunas a seguem (uma moeda desconhecida cai para USD em vez de adivinhar).

- **{{t:statsd.period}}** — último mês / último trimestre / último ano / todo o período. Entradas sem data utilizável ficam fora dos períodos delimitados (honesto, não chutado) e contam apenas em “todo o período”.

- **{{t:statsd.search}}** e chips de facetas — busca por substring de empresa e cargo, mais chips **{{t:statsd.facet.country}}** / **{{t:statsd.facet.status}}** / **{{t:statsd.facet.source}}** com contadores em tempo real. Os chips se combinam: dentro de um grupo basta um, entre grupos todos devem coincidir; **{{t:statsd.reset}}** limpa tudo.

- **Quatro gráficos** — {{t:statsd.chart.salary}} (mínimo / mediana / máximo por país), {{t:statsd.chart.funnel}}, {{t:statsd.chart.monthly}} e {{t:statsd.chart.companies}}.

- **Detalhamento** — uma tabela ordenável por vaga sob cartões KPI (entradas, entradas com salário reconhecido, países, empresas); a célula da empresa é um link real para `#/reports/{slug}` quando a linha tem relatório.

A moeda de exibição e o período persistem entre recargas (`career-ops-ui:statsCurrency` / `career-ops-ui:statsPeriod` no localStorage).

### Histórico e remuneração

A aba **Histórico** (v1.118.0) retransmite, em modo somente leitura, dois scripts do pai com custo zero de tokens: `stats.mjs` — o resumo histórico do seu tracker, as taxas do funil acumulado (resposta / entrevista / oferta), os totais do scanner e a cobertura de portais — e `salary-gap.mjs` — remuneração desejada vs anunciada vs real por candidatura, consolidada dos Machine Summaries dos relatórios e de `data/salary-observations.tsv`. Amostras pequenas são marcadas como indicativas; sem o projeto pai a aba mostra uma nota honesta.

### Registro de autoavaliação de skills (`#/assessments`)

`#/assessments` é um registro simples das avaliações de skills que você faz: um teste de código na plataforma de uma empresa, um exercício para casa, um teste de certificação. Registre um evento — a **empresa**, a **plataforma**, a **skill**, um **limiar %** de aprovação opcional e sua **pontuação %**, mais uma nota de texto livre — e ele é anexado, uma linha por evento, a `data/assessments.tsv` no projeto pai. A página também lista tudo o que você registrou e agrega por plataforma para você ver sua evolução ao longo do tempo. É uma escrita explícita que você aciona; quando o projeto pai não está presente, a página mostra uma linha esmaecida de "indisponível".

## 27. Plano de carreira (`#/career-plan`)

A página **Plano de carreira** transforma seu currículo e seu perfil em um plano de desenvolvimento concreto e personalizado — do tipo que você montaria com um coach de carreira, mas gerado a partir dos seus próprios materiais e seu para editar.

### Gerar um plano

Escolha um **Horizonte** (6, 12 ou 24 meses), digite opcionalmente um **Foco** (por exemplo, "migrar para gestão", "trabalhar remotamente" ou "mudar para Go") e clique em **Gerar plano**. O modelo lê seu currículo, seu perfil, seu two-pager e sua nota de memória (via o contexto de projeto compartilhado) e escreve um plano estruturado: um retrato honesto do seu ponto de partida, uma SWOT de forças e áreas de crescimento, metas expressas como SMART / OKR / WOOP, trajetórias de carreira alternativas com seus trade-offs, um plano de habilidades técnicas e comportamentais, um roteiro mês a mês para o horizonte escolhido, como acompanhar o progresso, as armadilhas prováveis e as ações de apoio. Cada recomendação se apoia no que seus materiais de fato mostram — ele planeja para frente, nunca inventa fatos sobre seu histórico. Sem uma chave de API configurada, você recebe um prompt para copiar e colar em vez disso.

### Editar e salvar

O plano aparece em uma área de texto editável — ajuste o que quiser e clique em **Salvar plano**. Ele é gravado na camada de usuário do seu projeto pai, em `config/career-plan.md`, de modo que sobrevive às atualizações do sistema e só é enviado dentro dos prompts de LLM que você escolher executar. **Pré-visualizar** renderiza seu Markdown para que você possa lê-lo formatado antes de salvar.

### Exportar

Use **Baixar .md**, **Salvar como PDF** ou **Copiar** para levar o plano para fora do aplicativo — os mesmos controles de exportação usados em todos os relatórios de IA do app. O PDF passa pelo gerador de PDF inline existente; o Markdown é um download direto.

### Quadro de tarefas profissionais

**{{t:nav.tasks}}** (`#/tasks`, no grupo de navegação **Crescimento**) é um kanban pessoal para o seu próprio trabalho de carreira — preparação para entrevistas, planos de aprendizado, follow-ups de networking — separado do tracker de aplicações, que continua acompanhando vagas. O quadro tem três colunas — **{{t:tasks.col.backlog}}**, **{{t:tasks.col.inProgress}}** e **{{t:tasks.col.done}}**, cada uma com uma contagem em tempo real — e arrastar um cartão entre elas *é* a mudança de status: o movimento é salvo na hora por uma única chamada canônica de API e, se o salvamento falhar, o cartão volta para sua coluna com um aviso honesto. O caminho pelo teclado reproduz o mesmo — **←** / **→** movem o cartão em foco, **Enter** abre o diálogo de detalhes — e abaixo de 900 px um seletor de status por cartão faz o mesmo sem arrastar.

Crie uma tarefa com o botão **{{t:tasks.add}}** da coluna onde ela pertence. O diálogo de detalhes contém **{{t:tasks.field.title}}**, **{{t:tasks.field.notes}}** de texto livre, uma **{{t:tasks.field.priority}}** de três níveis (alta / normal / baixa) e até oito **{{t:tasks.field.tags}}** separadas por vírgulas; salve com **{{t:tasks.save}}** ou exclua atrás de uma confirmação com **{{t:tasks.delete}}**. Tudo persiste em `data/career-tasks.json` na pasta de dados do seu projeto pai — local primeiro, sem nuvem.

- **Onde** — `#/tasks`, o item **{{t:nav.tasks}}** em Crescimento.
- **Mover** — arrastar entre as três colunas (ou **←** / **→** com o cartão em foco) = uma mudança de status canônica, otimista com reversão.
- **Criar / editar** — **{{t:tasks.add}}** por coluna; detalhes: título, notas, prioridade, tags (≤ 8, separadas por vírgula); **{{t:tasks.delete}}** pede confirmação antes.
- **Armazenamento** — `data/career-tasks.json` (camada de usuário, sobrevive às atualizações).

## 28. Orientação de carreira (`#/orientation`)

A página de **Orientação de carreira** responde à pergunta "quais direções realmente combinam comigo?" — o tipo de leitura que você teria de um teste vocacional, mas inferida a partir do seu próprio currículo e perfil em vez de um questionário.

### O que ela produz

Clique em **Gerar perfil** e o modelo lê seu currículo, seu perfil, seu two-pager e sua nota de memória e escreve um perfil de orientação de carreira: seus **vetores de carreira com melhor ajuste** (quais dos oito arquétipos — Funcionalista, Administrador, Comunicador, Especialista, Analista, Inovador, Gestor, Empreendedor — combinam melhor, com evidências do seu currículo), uma **inclinação de tipo profissional**, um conjunto de **funções recomendadas**, seus **pontos fortes profissionais** ligados ao que o currículo mostra, **tendências de estilo de trabalho** ("como o seu currículo é lido" em alguns eixos) e **recomendações de desenvolvimento** para ampliar seu ajuste.

### Como ela é gerada

É uma **reflexão de IA sobre como o seu currículo é lido — não um teste psicométrico.** O prompt se apoia inteiramente nos seus próprios materiais: não inventa conquistas e nunca informa pontuações numéricas de teste como se fossem medidas. Sem nenhuma chave de API configurada, você recebe um prompt para copiar e colar e executar em qualquer LLM em vez de um perfil ao vivo. Nada é gravado no disco — o perfil é gerado do zero a cada vez.

### Exportar

Use **Baixar .md**, **Salvar como PDF** ou **Copiar** para conservar o perfil — os mesmos controles de exportação usados nos relatórios de IA do app. O PDF passa pelo gerador de PDF inline existente; o Markdown é um download direto.

## 29. O Manifesto CareerOps

O career-ops — o projeto pai que este app apresenta — é a primeira implementação de referência [do Manifesto CareerOps](https://career-ops.org/manifesto) (pai v1.20.0). O manifesto nomeia a prática para a qual toda essa cadeia de ferramentas existe: conduzir uma busca de emprego do jeito que engenheiros conduzem produção — com evidências, com disciplina e com as ferramentas do lado do candidato na mesa.

### O que ele diz

Seis princípios — "candidate-se melhor a menos vagas", "sinal em vez de volume", "evidência em vez de palavras-chave", "um humano decide", "local-first", "dignidade dos dois lados da mesa" — mais uma carta de direitos do candidato para a era da contratação mediada por IA: você é invisível por padrão, ninguém te propõe sem o seu sim, o seu sim é humano e não pode ser delegado a um agente, você nunca paga, seus dados são seus. O app segue essas regras por design: nada nunca é enviado automaticamente, tudo roda localmente, e cada afirmação em um CV gerado remonta aos seus próprios materiais.

### Lendo e assinando

O link no rodapé da barra lateral abre a página do manifesto. Você também pode ler o `MANIFESTO.md` no projeto pai, ou rodar `npm run manifesto` lá para abrir a página de assinatura. Assinar é opcional e leva dez segundos — sua assinatura se torna um commit público no registro `SIGNATURES.md` do repositório pai. Nada no app depende de você assinar.

**Como este próprio app é construído.** O manifesto trata de como conduzir
uma busca de emprego; o software que o apresenta é construído com agentes de
código, e essa prática tem seu próprio catálogo: [Agentic Coding Design Patterns](https://mokevnin.github.io/agentic-coding-design-patterns/en/),
de Kirill Mokevnin ([edição em russo](https://mokevnin.github.io/agentic-coding-design-patterns/ru/)).
O career-ops-ui o segue deliberadamente — barreiras executáveis em um hook de
pre-commit versionado, workflows empacotados como skills, fan-outs paralelos
isolados, um dicionário de domínio, ADRs, um log de progresso e workflow evals.
O que de fato está implementado, e o que não está, é auditado na página
*Agentic Practices* da wiki do projeto.

## 30. Hermes & Telegram

**O Hermes, da Nous Research,** é um agente autônomo aberto — tool-calling, skills e mais de 20 canais de mensagens, Telegram entre eles. **A partir da v1.151.0, o Hermes é um provedor de LLM conectado:** rode seu API Server compatível com OpenAI (`hermes gateway`), defina `HERMES_API_KEY` em **Configurações do app** e o career-ops-ui roda suas avaliações ao vivo pelo seu Hermes local. Esta seção também aborda rodar o app em um servidor na nuvem e conectar seus eventos ao Telegram via Hermes — essas duas partes são guia para operadores, não recursos do app. O guia completo está em `docs/integrations/HERMES.md`, e a skill `hermes-bridge` percorre os passos.

### O que é o Hermes

O Hermes é um runtime de agente que se conecta aos seus próprios provedores de LLM — e também expõe um **API Server compatível com OpenAI**: `hermes gateway` serve `POST /v1/chat/completions` em `http://127.0.0.1:8642/v1` com uma chave Bearer (sua `API_SERVER_KEY`). Por isso o career-ops-ui o trata como mais um provedor (o caminho «Shape A» do guia): o app faz POST nesse endpoint local igual ao que faz para OpenAI ou Qwen, e o Hermes roteia a requisição para o modelo que você configurou dentro dele. Fica **por último** na ordem auto, então nunca sobrepõe uma configuração Anthropic/Gemini/OpenAI/Qwen existente.

### Executar em um servidor na nuvem

O career-ops-ui escuta em `127.0.0.1` por padrão. Para alcançar um agente Hermes que vive em um servidor você sai do loopback — com cuidado. Mantenha o app no loopback e coloque na frente um reverse proxy (nginx ou Caddy) que faça a terminação HTTPS; execute-o sob systemd ou pm2 como usuário não-root; e mantenha intacto o contrato somente-leitura com o projeto pai career-ops na máquina headless. O envelope de segurança precisa sobreviver à mudança: uma Content-Security-Policy sem scripts inline, a proteção SSRF em cada fetch de URL fornecida pelo usuário, a fronteira markdown/XSS e nenhum segredo nos logs. O guia tem a lista completa — nunca exponha `0.0.0.0` diretamente à internet.

### Telegram via Hermes

A ponte faz os eventos do app — um scan concluído, um novo relatório, um follow-up que acabou de ficar urgente — chegarem a um chat do Telegram através do Hermes. O token do bot do Telegram vive na config do próprio Hermes, nunca no career-ops-ui. Envie apenas o mínimo útil: "Scan concluído — 12 novas correspondências" mais um link que você mesmo abre. **Nunca envie** o texto do CV, valores salariais, corpo de relatórios, chaves de API ou URLs internas para o canal — a lista do modelo de ameaças "o que NÃO expor" do guia é a regra. Esta página é acessível a partir de `#/help`, e o assistente de documentação integrado responde perguntas com base nela.

## 31. Executando toda a pilha na nuvem

A maioria das pessoas executa o career-ops no próprio notebook. Mas o pipeline dá o seu melhor quando está **sempre ativo** — escaneando portais enquanto você dorme, mantendo o tracker atualizado, pronto em um navegador a partir de qualquer dispositivo. Esta seção é a receita de ponta a ponta para colocar **toda a pilha** em um pequeno servidor na nuvem: o pipeline pai **career-ops**, este visualizador **career-ops-ui**, e o **engine** que executa a IA — seja sua **assinatura Claude** (via CLI do Claude Code) ou um gateway **Hermes** local. Ela se apoia nas notas de Hermes na nuvem do §30; a lista de verificação completa para o operador está em `docs/integrations/HERMES.md`.

### As três peças móveis

A pilha é composta por três peças que cooperam entre si, e ajuda mantê-las bem separadas na cabeça. **career-ops** (o pai) é o pipeline de busca de emprego com IA — é dele o `cv.md`, `config/`, `reports/` e `portals.yml`, e ele é conduzido por uma **CLI de agente**. **career-ops-ui** (este app) é um visualizador web majoritariamente somente-leitura que fica *dentro* do career-ops como `web-ui/` e exibe os mesmos arquivos em um navegador; ele só grava de volta em ações explícitas. O **engine** é o que de fato responde aos prompts de IA. Duas das três peças são as mesmas em um servidor e no seu notebook — só mudam a escolha do engine e a exposição de rede.

### Provisione e instale

Alugue um pequeno VPS (1 vCPU / 1 GB de RAM é mais do que suficiente para o visualizador) rodando um Linux atual, e instale **Node ≥ 18** (recomenda-se 22.5+ — ele habilita o índice SQLite do tracker do pai). Instale o `git`. Depois faça exatamente o que uma instalação local faz: clone o pai `career-ops`, e clone este repositório dentro dele como `career-ops/web-ui/`. Coloque as chaves de provedor no `.env` do pai (nunca faça commit dele — `.env` / `.env.*` estão no gitignore; comece a partir de `.env.example`). Execute o visualizador com `npm start` — mas mantenha-o vinculado a `127.0.0.1`; você vai expô-lo através de um proxy, não diretamente (veja abaixo).

### Escolha seu engine

O career-ops é agnóstico quanto à CLI, então você tem três opções honestas para a IA. **Sua assinatura Claude** — instale a CLI do **Claude Code** na máquina e faça `claude login` com seu plano Pro/Max; o agente do pai passa então a usar sua assinatura, sem cobrança de API por token. **Hermes** — execute `hermes gateway` na mesma máquina (ele expõe uma API compatível com OpenAI em `http://127.0.0.1:8642/v1`) e defina `HERMES_API_KEY` em **Configurações do app**; as avaliações em tempo real do career-ops-ui passam por ele (o último na ordem automática de provedores). **Chaves de API** — defina `ANTHROPIC_API_KEY` (ou qualquer um dos sete provedores: Anthropic → Gemini → OpenAI → Qwen → OpenRouter → GitHub Models → Hermes → DeepSeek → GLM (Z.ai) → Kimi (Moonshot) → MiniMax → Mistral → Grok (xAI) → Together → Fireworks → Ollama → BytePlus Ark → Volcengine Ark) no `.env` do pai, e as ações em tempo real ⚡ funcionam sem intervenção. Você pode combiná-los: uma assinatura Claude para o trabalho pesado do agente do pai, e um provedor barato ou local para as avaliações rápidas do visualizador.

### Exponha com segurança

Sair de `127.0.0.1` significa que a segurança que o loopback dava de graça agora precisa ser construída explicitamente — **o código é idêntico; só muda a exposição.** Mantenha o app vinculado ao loopback e coloque na frente um reverse proxy (**nginx** ou **Caddy**) que faça a terminação **HTTPS** (Let's Encrypt / TLS automático) e repasse para `127.0.0.1:4317`; execute-o sob **systemd** ou `pm2` como um usuário dedicado **não-root**, com `Restart=on-failure`. Coloque a **autenticação** na frente — o app não tem login próprio, então o proxy (basic-auth, um forward-auth de SSO, ou uma rede privada / VPN) é o que mantém estranhos de fora. Quando você define `HOST=0.0.0.0` para que o proxy consiga alcançá-lo, o hardening embutido que era um no-op no loopback é ativado e passa a ser estrutural: o rate-limit do LLM, a defesa contra DNS-rebinding do `safeGet`, e a sanitização de nomes de caminho. Quatro invariantes precisam sobreviver à mudança, e você não deve relaxá-los: a **CSP** (sem scripts inline, `frame-ancestors 'none'` — o proxy não deve remover esses headers), a **proteção SSRF** em todo fetch de URL fornecida pelo usuário, a **fronteira markdown/XSS** (`stripDangerousMarkdown()` no servidor + `UI.md()` com escape primeiro no cliente), e **nenhum segredo nos logs**. O contrato somente-leitura do pai continua valendo na máquina headless — o servidor só lê seu `cv.md` / `config/` / `reports/` e grava em ações explícitas.

## 32. Execute a partir do OpenWorker (colega de trabalho de IA)

Prefere um colega de trabalho de IA no desktop em vez do navegador? O **[career-ops-coworker](https://github.com/Fighter90/career-ops-coworker)** é um colega de trabalho do **[OpenWorker](https://github.com/andrewyng/openworker)** (o app de colega de trabalho de IA local-first e de código aberto de Andrew Ng) que conduz toda essa pipeline para você — escaneia portais, pontua o ajuste em relação ao seu currículo, adapta um CV + carta de apresentação fundamentados, acompanha as candidaturas, redige follow-ups — e pode **abrir este dashboard** quando solicitado. É uma única "persona" em Markdown, sem código; o OpenWorker não executa nada disso como programa, as instruções apenas orientam o agente. Seu guia é distribuído nos 19 idiomas.

### O que o colega de trabalho faz

Trabalhando dentro da pasta do seu projeto `career-ops`, o colega de trabalho roda os mesmos passos que a pipeline faz: ele escaneia os portais do seu `portals.yml` (zero-token), avalia cada vaga de 0 a 5 em relação ao seu `cv.md` + `config/profile.yml` e — quando solicitado — adapta um CV + carta de apresentação específicos para a vaga, fundamentados **apenas** em fatos que já estão no seu currículo (ele nunca inventa um empregador, data ou métrica). Ele atualiza o `data/applications.md`, redige e-mails de follow-up e pode agendar horários de entrevista — com cada envio ou gravação **sujeito a aprovação**, exatamente como a própria doutrina do career-ops. Para abrir este visualizador, ele executa `bash web-ui/bin/start.sh` (ou `npm start`) e te entrega `http://127.0.0.1:4317`.

### Instale e execute

Instale o OpenWorker e adicione uma chave de modelo (Anthropic / OpenAI / Google, ou um Ollama local). O mais rápido é **um comando** — prepara o pipeline `career-ops` que o coworker conduz e é idempotente: reutiliza um `career-ops` / `web-ui` existente sem sobrescrever seus dados:

```bash
curl -fsSL https://raw.githubusercontent.com/Fighter90/career-ops-coworker/main/install.sh | bash
```

Depois adicione o coworker no painel **Install a coworker** do OpenWorker — por **GitHub URL** (`https://github.com/Fighter90/career-ops-coworker`), por **.zip** (das [Releases](https://github.com/Fighter90/career-ops-coworker/releases)) ou **importando** `career-ops.md`. Abra uma sessão **Job-Search Coworker**, escolha sua pasta `career-ops` e peça algo real — *"escaneie meus portais e me dê os 5 melhores encaixes da semana"* ou *"abra o painel."* Os conectores (Gmail, Google Calendar, GitHub) e o guia completo estão no [guia de ajuda](https://github.com/Fighter90/career-ops-coworker/tree/main/help) do repo. Verificado como instalável contra o loader do OpenWorker e seu instalador de repo.

## 33. Mapa de vagas (`#/map`)

O mapa mostra os resultados do scan, o pipeline pendente e o seu tracker em um mapa do OpenStreetMap. Um **ponto preenchido** é uma nota de avaliação (tracker); um **anel** é uma dica de aderência do título para uma vaga ainda não avaliada (pipeline, scan). Um **número** agrupa vagas próximas; aproxime o zoom para separá-las. 📍 marca o endereço do empregador encontrado no OpenStreetMap; caso contrário, o ponto fica no centro da localidade. O seletor de camadas mostra ou oculta scan, pipeline e tracker.

### Como usar o mapa

<p align="center"><img src="https://raw.githubusercontent.com/Fighter90/career-ops-ui/main/images/job-map-pt-BR.png" alt="Mapa de vagas: resultados do scan, pipeline e vagas do tracker em um mapa do OpenStreetMap" width="760"></p>

1. **Execute um scan primeiro** (`#/scan`) — o mapa desenha o que o último scan, o pipeline e o tracker contêm; um projeto vazio mostra um mapa vazio.
2. **Abra `#/map`.** A linha sob o título conta o progresso: *Locais encontrados: N/M* aumenta conforme os lugares são consultados (os que estão em cache aparecem na hora), e *Sem localização* conta as vagas que não citam nenhum lugar (somente remoto, "Anywhere").
3. **Entenda as cores.** Preenchido = sua nota de avaliação (verde bom · amarelo razoável · azul médio · vermelho fraco). Anel = aderência do título antes da avaliação (mesmas cores, cinza = sem sinal de aderência).
4. **Aproxime o zoom** sobre um número para separar o grupo; no nível da rua, vagas no mesmo ponto se abrem em leque para que cada uma possa ser clicada.
5. **Clique em um ponto** para abrir a vaga, ou o relatório de avaliação no caso de uma entrada do tracker.
6. **Alterne as camadas** (canto superior direito) para comparar, por exemplo, só o tracker com os resultados novos do scan.

Uma vaga que lista vários lugares ("Berlin Office · Berlin · Germany · Bosnia · …", "Berlin; Munich", "Remote U.S. · Toronto") é posicionada no **primeiro lugar real**; os trechos "Remote …", "(HQ)" e um "Office" no final são ignorados. O mapa enquadra onde está a maioria das vagas, então algumas muito distantes não reduzem a visão — afaste o zoom para vê-las.

### Dados e privacidade

O mapa é a única tela que fala com serviços externos, e só enquanto está aberto: o navegador carrega os tiles do servidor de tiles e o servidor envia **o local e o nome da empresa** de cada vaga (nunca seu CV ou perfil) ao geocodificador Nominatim. As respostas ficam em cache em `web-ui/.cache/geocode.json`, então cada lugar é consultado uma única vez. Para manter essas requisições na sua própria infraestrutura, aponte as variáveis abaixo para servidores auto-hospedados.

### Configuração

| Variável | Padrão | Finalidade |
|---|---|---|
| `NOMINATIM_URL` | `https://nominatim.openstreetmap.org` | URL base do geocodificador (Nominatim auto-hospedado) |
| `NOMINATIM_EMAIL` | — | Endereço de contato enviado ao Nominatim público, como pede sua política de uso |
| `NOMINATIM_GAP_MS` | `1100` | Intervalo mínimo entre consultas ao host público (aumente se várias instâncias compartilham um IP) |
| `MAP_TILE_URL` | `https://tile.openstreetmap.org/{z}/{x}/{y}.png` | Modelo de tiles do Leaflet; o host é adicionado ao `img-src` da CSP |
| `MAP_TILE_ATTRIBUTION` | OpenStreetMap | Atribuição exibida para tiles próprios |
