# Ayuda — career-ops-ui

<p align="center"><img src="https://raw.githubusercontent.com/Fighter90/career-ops-ui/main/images/providers.png" alt="Works with 18 LLM providers — Anthropic, OpenAI, Gemini, Qwen, OpenRouter, GitHub, DeepSeek, Kimi, MiniMax, Mistral, Ollama and more" width="760"></p>

Recorrido completo por cada página, desde el momento en que arrancas
la app hasta conseguir una entrevista. Cada encabezado `##` de abajo
corresponde a una entrada del sidebar o a una fase del workflow. Lee
de arriba a abajo en el primer arranque; después salta a la sección
concreta vía el índice del sidebar de ayuda.

> **Cómo orientarte (la shell v2).** El sidebar está organizado en
> grupos colapsables — **Búsqueda**, **Decisión**, **Aplicación**,
> **Networking**, **Analítica**, **Configuración** (`nav.group.*`) —
> que se abren cuando visitas una sección y se quedan donde los
> dejaste. Marca con una ☆ cualquier página para fijarla bajo
> **Favoritos**, y pulsa **Cmd/Ctrl+K** (o el botón **Menú de comandos**
> en la parte superior del sidebar, `nav.v2.palette`) para
> saltar por búsqueda difusa a cualquier página desde cualquier
> lugar. Cada página muestra su título al instante y rellena filas
> grises con brillo mientras cargan los datos, así que la navegación
> nunca se siente vacía. Y ninguna página te recibe con un vacío
> total: las cuatro que empiezan vacías — **Embudo automático**,
> **Checklist de aplicación**, **Lote** y **Empresas financiadas** —
> muestran un ejemplo resuelto más la única acción que las llena
> (`v2empty.exampleTag`).

> **Audiencia:** cualquiera que acaba de poner este UI dentro de un
> checkout de `career-ops` y ejecutó `bash bin/start.sh`. No se asume
> conocimiento previo de career-ops.

### Sobre career-ops

[career-ops](https://career-ops.org) es un sistema open-source de
búsqueda de empleo que se ejecuta como slash-comandos dentro de
cualquier CLI de codificación con IA (Claude Code, Cursor, Codex, OpenCode, Antigravity CLI, Grok Build CLI, Qwen Code, Kimi, GitHub Copilot CLI, Gemini CLI (legacy) — otras CLIs compatibles con Claude también funcionan vía la misma superficie de slash-comandos). Modelo-agnóstico. Evalúa cada puesto
contra tu CV con una rúbrica de cinco dimensiones más una puntuación global holística 0.0–5.0, genera CVs
PDF adaptados, y registra cada candidatura localmente en tu máquina.

**Referencia canónica (léela en orden en la primera instalación):**

- [What is career-ops](https://career-ops.org/docs/introduction/what-is-career-ops)
  — el sistema, los principios y el inventario de conceptos.
- [Scan job portals](https://career-ops.org/docs/introduction/guides/scan-job-portals)
  — descubre vacantes; alimenta el Pipeline.
- [Apply for a job](https://career-ops.org/docs/introduction/guides/apply-for-a-job)
  — flujo de envío completo con la lectura de formularios de Playwright.
- [Batch-evaluate offers](https://career-ops.org/docs/introduction/guides/batch-evaluate-offers)
  — puntúa 10+ JDs a la vez vía `batch-runner.sh`.
- [Set up Playwright](https://career-ops.org/docs/introduction/guides/set-up-playwright)
  — instala Chromium + registra el MCP para PDF y form-fill.
- [Cómo puntúa career-ops las ofertas de empleo](https://career-ops.org/methodology)
  — la metodología de puntuación: las cinco dimensiones más una puntuación global holística, el umbral de 4.0
  para postular, y lo que el sistema se niega explícitamente a hacer.
  Resumida también en [cvstart.org/methodology](https://cvstart.org/methodology/) en tu idioma.

**Principios fundamentales** (de
[career-ops.org/docs/introduction/what-is-career-ops](https://career-ops.org/docs/introduction/what-is-career-ops)):

- **Open source, en serio** — MIT, sin tier de pago, sin lista de
  espera, sin telemetría, sin cuentas. El sistema funciona sin niveles
  de pago, cuentas ni telemetría. Las contribuciones de código pasan
  revisión comunitaria antes del release.
- **Soberanía de datos** — `cv.md`, `config/profile.yml`, `data/`,
  `reports/`, `interview-prep/` nunca salen de tu portátil salvo que
  los subas explícitamente. Lo ejecutas en local, conservando la
  soberanía total de tus datos.
- **Arquitectura AI-agnóstica** — career-ops NO empaqueta un modelo.
  Funciona como comandos dentro de las CLIs de codificación con IA
  existentes. Cambia de proveedor (Anthropic ↔ Gemini ↔ OpenAI) y tu
  historial de evaluaciones se mantiene consistente.
- **Envío controlado por humanos** — career-ops redacta las respuestas
  y abre el formulario, pero **tú haces clic en Submit**. El sistema
  jamás auto-aplica. Aporta estructura y evaluación; el humano
  conserva la autoridad final sobre el envío.
- **Búsqueda estructurada** — pensado para una búsqueda activa y
  deliberada con muchas candidaturas; no es una herramienta de envío
  único ni un motor de recomendaciones. La instalación lleva ~15
  minutos y asume soltura con la terminal.

**Lo que career-ops NO es** (no-objetivos explícitos):

- No es un auto-applier. No enviará formularios por ti.
- No es un reconstructor de currículum. Adapta por JD; no inventa
  experiencia.
- No es un optimizador de LinkedIn. Tu perfil es asunto tuyo.
- No es un sustituto de hoja de cálculo escondido tras un UI SaaS. Los
  datos son markdown plano en tu sistema de archivos.

**Conceptos clave** (inventario completo — cada artefacto que
career-ops toca):

| Concepto | Qué es |
|---|---|
| **Mode** | Plantilla de prompt bajo `modes/<slug>.md`. Built-in: `oferta`, `deep`, `apply`, `pipeline`, `batch`, `contacto`, `followup`, `interview-prep`, `patterns`, `project`, `training`, `ofertas`, `auto-pipeline`, `pdf`, `latex`, `scan`, `tracker`. |
| **Arquetipo** | Un perfil de rol objetivo en `config/profile.yml`. La rúbrica pondera coincidencias de skills contra el arquetipo activo — **el campo más importante**. |
| **Vacantes** | `data/pipeline.md` — inbox de URLs de JD pendientes de evaluación. |
| **Seguimiento** | `data/applications.md` — tabla GFM histórica de cada evaluación + estado de candidatura. |
| **Reporte** | `reports/<NNN>-<company>-<DATE>.md` — evaluación A–G completa por JD, con puntuación + legitimidad en el header. |
| **Scan history** | `data/scan-history.tsv` — log append-only; previene duplicados entre scans. |
| **Proof points** | Bloques de evidencia STAR+R extraídos de `cv.md`, reutilizados a través de evaluación, respuestas de apply y preparación de entrevistas. |
| **JD store** | `jds/jd-<date>-<ts>.txt` — descripciones de empleo verbatim guardadas durante la evaluación para el audit trail. |
| **Interview-prep** | `interview-prep/<company>-<role>.md` — briefings de deep research y one-pagers por ronda. |
| **Batch additions** | `batch/tracker-additions/*.tsv` — filas pendientes encoladas por `batch-runner.sh` para su merge al tracker. |

### career-ops vs career-ops-ui (esta app)

| | career-ops (CLI) | career-ops-ui (esta app) |
|---|---|---|
| Dónde corre | dentro de Claude Code / Cursor / Codex / OpenCode / Antigravity CLI / Grok Build CLI / Qwen Code / Kimi / GitHub Copilot CLI / Gemini CLI (legacy) | `http://127.0.0.1:4317` en tu navegador |
| Superficie | slash-comandos `/career-ops <mode>` | sidebar con una página por workflow |
| Form-fill | sí, vía Playwright MCP | no — genera la checklist, tú la completas en el CLI |
| PDF | `generate-pdf.mjs` | `📄 Generate PDF` en `#/cv`, `#/reports/:slug`, `#/evaluate`, `#/deep`, `#/interview-prep` |
| Archivos de datos | compartidos con career-ops-ui | compartidos con career-ops |


career-ops-ui son **puramente adiciones**. Nada dentro de
`career-ops/` cambia. Ambas superficies comparten el mismo `cv.md`,
`config/profile.yml`, `portals.yml`, `data/`, `reports/`,
`interview-prep/`, `modes/`.

### Umbrales de acción por puntuación

Una vez que un JD tiene una evaluación, la puntuación determina qué
hacer a continuación (tabla canónica de
[career-ops.org/docs/introduction/what-is-career-ops](https://career-ops.org/docs/introduction/what-is-career-ops)):

| Puntuación | Siguiente paso |
|---|---|
| **≥ 4.5** | Ejecuta `/career-ops apply` — fit alto, envía de inmediato. |
| **4.0 – 4.4** | Aplica, o `/career-ops contacto` para warm intro primero. |
| **3.5 – 3.9** | Ejecuta `/career-ops deep` — investiga la empresa / rol antes de decidir. |
| **< 3.5** | Salta salvo que tengas un motivo personal específico. |


El `#/dashboard` y el `#/tracker` de career-ops-ui resaltan cada fila
en 4.0 o por encima para que puedas tomar acción sin re-ejecutar
nada.

### Documentación externa

Referencia completa del motor career-ops subyacente (scanning, rúbrica
de evaluación, procesamiento batch, flujo de apply, setup de
Playwright) en
[career-ops.org/docs](https://career-ops.org/docs):

- [What is career-ops](https://career-ops.org/docs/introduction/what-is-career-ops)
- [Scan job portals](https://career-ops.org/docs/introduction/guides/scan-job-portals)
- [Apply for a job](https://career-ops.org/docs/introduction/guides/apply-for-a-job)
- [Batch-evaluate offers](https://career-ops.org/docs/introduction/guides/batch-evaluate-offers)
- [Set up Playwright](https://career-ops.org/docs/introduction/guides/set-up-playwright)

---

## 1. Inicio rápido — paso a paso de "crear CV" hasta "postulado y mensajeado"

Este es el playbook canónico botón-por-botón. Síguelo en orden la
primera vez. Cada paso nombra la ruta exacta, el botón exacto, y qué
verás al éxito. Las secciones 2–16 entran en profundidad en cada fase.

**Preguntar a la guía.** Abre **Preguntar a la guía 💬** (barra lateral, bajo Ayuda) y escribe una pregunta — responde solo desde esta guía en tu idioma y nunca lee tu CV. El mismo asistente está a un toque desde cualquier página: un botón de chat con un robot flota en la esquina inferior derecha (inferior izquierda en idiomas de derecha a izquierda); púlsalo para preguntar sin salir de lo que estás haciendo.

> **Lanzamiento e inicialización con un solo comando.** Desde una
> terminal puedes hacer todo el arranque sin tocar la interfaz:
>
> ```bash
> career-ops-ui setup      # instala dependencias → doctor → arranca el servidor
> career-ops-ui init       # elige el proveedor LLM + pega su clave (eco suprimido)
> career-ops-ui doctor     # vuelve a verificar cuando quieras (salida 0 ⇔ todo lo requerido en verde)
> career-ops-ui run        # solo arranca el servidor en http://127.0.0.1:4317
> career-ops-ui open       # abre + TRAE AL FRENTE la pestaña del panel en tu navegador
> ```
>
> Tras `setup`/`run` la pestaña del navegador se abre **y se trae al frente**
> automáticamente (v1.43.0); `career-ops-ui open` hace lo mismo
> bajo demanda, así nunca tienes que buscar la pestaña del panel.
> `NO_OPEN=1` desactiva la apertura automática en arranques headless/CI.
>
> `setup` ejecuta toda la cadena por sí mismo. `init` escribe la clave
> en el `career-ops/.env` del proyecto padre a través de la misma ruta
> validada que usa la pestaña de claves API de `#/config`, y define
> `LLM_PROVIDER` (`auto` | `claude` | `gemini`), que respetan las rutas
> en vivo de evaluación / profundo / modo / pipeline automático. Forma
> para CI:
> `career-ops-ui init --provider claude --anthropic-key sk-ant-… --yes`.
> ¿Prefieres la interfaz? Continúa con los pasos de abajo.

### A. Configuración (haz esto una vez, ~5 minutos)

**career-ops-ui debe estar en `career-ops/web-ui/`** (anidado dentro del proyecto career-ops padre). Lee tu `cv.md`, `config/` y `data/` de la carpeta padre mediante `../` y no funciona de forma independiente. Si `career-ops-ui init` no se encuentra después de un pull, ejecuta `cd career-ops/web-ui && npm install && npx career-ops-ui init`.

**Paso 1 — Abre la app en `http://127.0.0.1:4317`.** Si no está
corriendo, en una terminal ejecuta `bash bin/start.sh` desde la raíz
del repo. Carga el Dashboard (`#/dashboard`).

**Paso 2 — Haz clic en `❤ Health` en el sidebar izquierdo.** Cada
check requerido debe estar en verde:

- Existen `cv.md`, `config/profile.yml`, `portals.yml`
- API key configurada (al menos una de `ANTHROPIC_API_KEY` /
  `GEMINI_API_KEY`)
- Playwright instalado (solo necesario si vas a usar Generate PDF)

Si algo está en rojo, la página te indica el archivo o variable de
entorno exacta a arreglar. No continúes hasta que Health esté verde.

**Paso 3 — Haz clic en `⚒ App settings` en el sidebar.** Aterrizas en
la pestaña **{{t:config.tabApi}}**.
- Pega `ANTHROPIC_API_KEY` (preferida — mejor scoring de formato
  largo) y/o `GEMINI_API_KEY`. Obtén las claves en
  <https://console.anthropic.com/settings/keys> o
  <https://aistudio.google.com/apikey>.
- Haz clic en **💾 Guardar**. Después haz clic en **▶ Test Anthropic**
  (o Gemini) — un round-trip diminuto confirma que la clave funciona.

**Paso 4 — Cambia a la pestaña `Profile` en la misma página.** Es el
editor YAML directo para `config/profile.yml`. Edita como mínimo:
- `candidate.full_name` — reemplaza cualquier placeholder ("Jane
  Smith") por tu nombre real
- `candidate.email`, `linkedin`, `github` — se usan en cover letters
- `target.roles` — los títulos de empleo a los que aplicarás
- `target.comp_total_min_usd` — compensación total mínima; las
  ofertas por debajo se marcan en la sección D de cada evaluación
- `target.archetypes` — los patrones de carrera que aceptas (el campo
  individual de mayor impacto)

Haz clic en **💾 Guardar**. El servidor valida el YAML y estampa el
encabezado canónico `# Career-Ops Profile Configuration`.

### B. CV (haz esto una vez, ~10 minutos)

**Paso 5 — Haz clic en `✎ CV` en el sidebar.** Dos columnas: editor a
la izquierda, vista previa en vivo a la derecha.

**Paso 6 — Elige una ruta para llenar el editor:**
- **Sube un currículum existente** — haz clic en **📁 Cargar CV**,
  elige cualquiera de `.docx / .odt / .rtf / .pdf / .html /
  .txt / .md`. El servidor convierte a markdown vía pandoc o
  pdftotext, sanea XSS, y coloca el resultado en el editor.
  **Revisa la conversión** — los PDFs especialmente pueden perder fidelidad de
  layout.
- **Pega markdown directamente** — el textarea es un editor markdown;
  el panel derecho es lo que verá el LLM (y tu futuro reclutador).
- **Tips de tono:** un bullet = un logro con métrica. Mantén por
  debajo de 1500 palabras. Secciones en este orden: Summary,
  Experience, Projects, Education, Skills.

**Paso 7 — Haz clic en `💾 Save` (arriba a la derecha de la página CV).**
El servidor sanea (se eliminan `<script>` / `javascript:` /
manejadores inline) y escribe `cv.md`. Toast: *"Saved"*.

**Paso 8 (opcional) — Haz clic en `📄 Generate PDF`.** Ejecuta
`generate-pdf.mjs` en el padre (Playwright requerido) y
**el PDF nuevo se descarga automáticamente** en tu navegador al terminar. La lista al
final de la página conserva cada archivo previamente generado.

### C. Encontrar vacantes (~2 minutos por scan)

**Paso 9 — Haz clic en `🌐 Búsqueda` en el sidebar.** Confirma que
`portals.yml` lista los boards que te interesan (sección 5 de esta
ayuda). Pulsa el botón **🌐 Buscar ahora**. Un log SSE en vivo se va
mostrando mientras el scanner recorre Greenhouse / Ashby / Lever /
Workable / SmartRecruiters / Workday (boards en inglés) y hh.ru / Habr
Career (boards rusos, si están habilitados).

**Paso 10 — Cuando termine el scan, revisa los resultados.** Haz clic
en cualquier tag de empresa para filtrar; haz clic en el icono ↗ para
abrir la página de carreras de la empresa en una pestaña nueva. Cada
vacante que sobrevivió al filtro de título queda encolada en el
Pipeline. Cada fila de resultados se mantiene en dos líneas compactas — el título arriba y una línea de detalles con iconos (encaje del título, boost, puntuación, fuente y fecha) — y las listas largas se paginan.

### D. Puntuar las ofertas (~30 segundos por JD)

**Paso 11 — Haz clic en `Pipeline` en el sidebar.** Ves cada URL que
el scanner encoló. Haz clic en una entrada para vista previa del JD
inline.

**Paso 12 — Haz clic en `▶ Evaluate` al lado de cualquier JD.** Esto
salta a `#/evaluate`. Con una API key configurada, corre live; sin
ella, obtienes un prompt manual para pegar en tu propio LLM. El modo
live produce una **puntuación 0–5** contra tu CV en las secciones A–G
(Rol / Empresa / Compensación / Riesgo / Stretch / Fit cultural /
Verdict). El guardado aterriza en `reports/<date>-<slug>.md`.

**Paso 13 — Haz clic en `Reports` en el sidebar** y revisa la última
evaluación. Cualquier cosa por debajo de tu `comp_total_min_usd` se
marca en rojo en la sección D. Cualquier cosa con `Verdict: pursue`
es tu short-list.

### E. Decidir e investigar a fondo la empresa preseleccionada (~3 minutos)

**Paso 14 — Elige una vacante que valga la pena perseguir. Haz clic en `Deep research` en el sidebar.**
Introduce el nombre de la empresa
y el rol. El modelo produce un briefing de empresa de 7 secciones
(misión, news recientes, stack tecnológico, señales de contratación,
benchmarks de compensación, riesgos, ángulo recomendado). El guardado
aterriza en `interview-prep/<company>-<role>.md`.

### F. Postular (~5 minutos por candidatura)

**Paso 15 — Haz clic en `Apply checklist` en el sidebar.** Pega la
URL de la vacante + JD. El helper genera una checklist de envío paso
a paso:
- Borrador de cover letter adaptada (usa tu `cv.md` + `profile.yml`)
- Keywords específicas a reflejar desde el JD
- Archivos a adjuntar (CV en PDF — ver paso 8)
- Dónde aplicar (la URL canónica de careers, no redirecciones de
  agregadores)
- Recordatorio: **NUNCA auto-enviar** — la revisión final y el envío
  son siempre manuales.

**Paso 16 — Abre la página de careers en una pestaña nueva.** Usa la
apply checklist como tu lista de tareas. Envía a través del formulario
real de la empresa. Adjunta el PDF que generaste en el paso 8.

**Paso 17 — Contacta con un humano real.** Abre el modo **Contacto**
(`#/contacto` en el sidebar). El modelo redacta un mensaje corto de
LinkedIn / email adaptado al briefing de empresa del paso 14.
Personaliza el opener (un detalle específico de tu briefing de deep
research). Envíalo.

### G. Trackear y hacer follow-up (continuo)

**Paso 18 — Haz clic en `Tracker` en el sidebar** y añade una fila
para la candidatura: empresa, rol, puntuación, estado `Applied`,
enlace al reporte, enlace al briefing de deep research. La fecha se
autorellena.

**Paso 19 — Una semana después: abre el modo `Follow-up`**
(`#/followup`). Redacta un email cortés de check-in referenciando la
candidatura original. Envía. Actualiza el estado del tracker a
`Followed up`.

**Paso 20 — Cuando te llegue una invitación a entrevista, ejecuta el modo `Interview prep`** (`#/interview-prep`).
Genera preparación
dirigida para la empresa + etapa específica (system design /
behavioral / coding). Tira automáticamente del briefing de deep
research.

**Paso 21 — ¿Conseguiste la oferta? Actualiza el estado del Tracker a `Offer`** y revisa la sección de comp de tu reporte de evaluación —
tu número mínimo de aceptación está justo ahí.

### TL;DR — el orden del sidebar coincide con el workflow

`Health → App settings → Profile → CV → Scan → Pipeline → Evaluate
→ Reports → Deep research → Apply checklist → Outreach → Tracker
→ Follow-up → Interview prep → Activity log`

El sidebar agrupa estas mismas páginas por fase (**Búsqueda** →
**Decisión** → **Aplicación** → …), así que el orden del workflow y
el orden del menú coinciden; **Cmd/Ctrl+K** abre el **Menú de comandos** (`nav.v2.palette`) si prefieres teclear tres letras antes
que rastrear la lista. Eso es todo. 21 pasos, botón-por-botón, de
cero a oferta.

### Auto-pipeline de un clic (`#/auto`) — el atajo de 21 pasos

Si solo quieres puntuar rápido una vacante concreta, salta el recorrido manual. **Barra lateral → ✨ Auto-pipeline** (o el botón ✨ del Dashboard): pega la URL, pulsa **Enter** o **▶ Ejecutar pipeline completo**, y el servidor corre toda la cadena en una pasada observable:

1. **Validar URL** (`auto.step.validate`) — comprobación SSRF-segura (`isValidJobUrl`); rechaza loopback / `file:` / IPs privadas / caracteres de script.
2. **Obtener la descripción** (`auto.step.fetch`) — `safeGet` (DNS fijado, revalidación de redirecciones) descarga + sanea la JD.
3. **Evaluar contra tu CV** (`auto.step.evaluate`) — Anthropic (preferente) → fallback Gemini → prompt manual si no hay key.
4. **Guardar informe** (`auto.step.report`) — escribe `reports/<slug>.md` con score y legitimidad en la cabecera.
5. **Añadir al tracker** (`auto.step.tracker`) — añade una fila a `data/applications.md`.

El feedback es un **stepper** vertical (cada paso se ilumina running → done / failed; `aria-current` marca el activo y una región viva para lectores de pantalla anuncia cada transición). Al terminar, la tarjeta enlaza al informe guardado (**Ver informe**, `auto.viewReport`) y al **seguimiento** (`auto.viewTracker`). Un paso fallido se marca en rojo con su mensaje y el botón se rehabilita para corregir la URL y reintentar sin recargar. Lanzar una nueva pasada mientras otra sigue viva es seguro: la más antigua se marca **Sustituido — se pidió una pasada más nueva** (`auto.superseded`) en vez de gastar el doble en una respuesta caducada.

La página vacía es honesta con su único campo: la etiqueta **Ejemplo** y el botón **Pegar URL de ejemplo** (`v2empty.auto.tryExample`) rellenan el input con una vacante de muestra — **no se lanza nada hasta que pulses Ejecutar** (`v2empty.auto.hint`), así que mirar no cuesta nada. **¿Sin API key?** Modo manual: pasos 3–5 colapsan y obtienes un prompt para copiar. Enlazable: `#/auto?url=<enc>&go=1` autoarranca.
> **CLI (v1.38.0).** Un comando hace la cadena: `career-ops-ui setup`. Verbos: `career-ops-ui doctor` (chequeo env/claves/tooling — mismo motor que Health; exit 1 si falla algo requerido), `career-ops-ui run`, `career-ops-ui init` (asistente proveedor+clave, v1.39.0).
> **Proveedores (v1.39.0).** La pestaña API-keys añade un select `LLM_PROVIDER` (`auto`=Anthropic→Gemini · `claude` · `gemini`) y un campo `OPENAI_API_KEY` (lado Codex/OpenCode CLI). `career-ops-ui init` es el asistente interactivo.
>
> **Proveedores (v1.57.0).** La eval en vivo headless abarca **Anthropic → Gemini → OpenAI → Qwen → OpenRouter → GitHub Models → Hermes → DeepSeek → GLM (Z.ai) → Kimi (Moonshot) → MiniMax → Mistral → Grok (xAI) → Together → Fireworks → Ollama → BytePlus Ark → Volcengine Ark** (orden `auto`; `LLM_PROVIDER` fija uno). **OpenRouter** — una `OPENROUTER_API_KEY` da acceso a más de 300 modelos; el desplegable `OPENROUTER_MODEL` carga el catálogo en vivo de OpenRouter (proxy del servidor, fallback curado offline). Corregido también: las claves pegadas con salto de línea / espacios se recortan antes de validar, así que `/#/config` ya no muestra «validation failed» para ningún proveedor.



---

## 2. Ajustes de la app y claves API (`#/config`)

> **Novedades v1.55 → v1.56.** Sin clave LLM, un banner rojo en cada pantalla explica que ⚡ Ejecutar en vivo está en modo prompt manual y enlaza aquí; con una clave se vuelve un chip discreto con el proveedor activo. Antes de cada botón ⚡ Ejecutar en vivo (`#/auto`, `#/evaluate`, `#/deep`, modos) se muestra un coste estimado honesto (p. ej. "Coste estimado: OpenAI gpt-5-codex · ~$0.04/eval", o sin coste de API en modo manual). `#/scan` oculta filtros secundarios tras un desplegable **Filtros avanzados**; `#/tracker` añade chips de embudo clicables + paginación de servidor opcional; `#/pipeline` virtualiza más de 1000 filas.

**Herramientas CLI de IA.** La pestaña **Herramientas CLI de IA** muestra qué CLI de agente (Claude Code, Cursor, Codex, Gemini, OpenCode, Copilot, Qwen, Antigravity, Kimi CLI, Grok Build CLI) están instaladas en el servidor — un escaneo del PATH de solo lectura, sin ejecutarlas. **Apariencia → Mostrar logos de empresa** (desactivado por defecto) muestra el favicon de cada empresa en la tabla de escaneo, obtenido de su propio dominio (nunca un servicio de terceros).

Dos pestañas:

1. **{{t:config.tabApi}}** — edita el `.env` del proyecto padre desde
   el navegador (el mismo archivo que los scripts Node de career-ops
   leen al arrancar). La pestaña también ofrece selectores de modelo
   por proveedor — `OPENAI_MODEL` (OpenAI/Codex) junto a
   `ANTHROPIC_MODEL` y `GEMINI_MODEL`.
2. **Perfil** — editor YAML directo para `config/profile.yml`. El
   guardado estampa el encabezado canónico
   `# Career-Ops Profile Configuration`.

Un guardado en cualquiera de las pestañas se propaga al instante — sin
reiniciar el servidor.

**Configurar tu proveedor LLM (paso a paso).** La ⚡ evaluación en vivo del web UI corre *headless* y usa una clave de API. Funciona vía "OR" — define **cualquiera** de estas y ya funciona; con varias definidas, `auto` las prefiere en este orden: Anthropic → Gemini → OpenAI → Qwen → OpenRouter → GitHub Models → Hermes → DeepSeek → GLM (Z.ai) → Kimi (Moonshot) → MiniMax → Mistral → Grok (xAI) → Together → Fireworks → Ollama → BytePlus Ark → Volcengine Ark. (career-ops en sí es agnóstico de CLI — también lo ejecutas dentro de Claude Code, Cursor, Codex, Gemini, OpenCode, Antigravity, Grok Build, Qwen, Copilot o Kimi; eso es independiente de esta clave headless.)

1. Abre `#/config` → la pestaña **{{t:config.tabApi}}**.
2. Elige tu proveedor en **`LLM_PROVIDER`**: `auto` (usa la clave que esté definida), o fuerza uno con `claude` / `gemini` / `openai` / `qwen`.
3. Rellena la clave + modelo del proveedor que elegiste:
   - **Anthropic** — define `ANTHROPIC_API_KEY` (console.anthropic.com), opcionalmente `ANTHROPIC_MODEL` (default `claude-sonnet-4-6`).
   - **Gemini** — define `GEMINI_API_KEY` (aistudio.google.com/apikey), opcionalmente `GEMINI_MODEL` (default `gemini-3.6-flash`).
   - **OpenAI** — define `OPENAI_API_KEY` (platform.openai.com), opcionalmente `OPENAI_MODEL` (default `gpt-5-codex`).
   - **Qwen** — define `QWEN_API_KEY` (Alibaba Model Studio / DashScope, dashscope.console.aliyun.com), opcionalmente `QWEN_MODEL` (default `qwen-max`). Para el endpoint de China continental define `QWEN_BASE_URL` en el `.env` crudo.
4. Haz clic en **Guardar**. Las claves se escriben en el `.env` del proyecto padre; el cambio surte efecto al instante — sin reiniciar el servidor.
5. Verifica en `#/evaluate`: pega una URL/descripción de vacante y pulsa **⚡ Ejecutar en vivo**. El encabezado del resultado muestra qué proveedor corrió (`anthropic` / `gemini` / `openai` / `qwen`). Sin ninguna clave definida → obtienes el prompt manual de copiar-pegar.

Los secretos se enmascaran tras guardar y nunca se registran. Los campos de id de modelo (`*_MODEL`) no son secretos.

### Pestaña Profile

> **v1.32.0 — formulario por campos.** La pestaña Profile ya no es un textarea de YAML crudo: ahora es un formulario con secciones plegables **Candidato / Narrativa / Compensación**. Al guardar se envían solo las 14 rutas escalares modeladas; el servidor **fusiona** en `config/profile.yml`, así que tus `archetypes`, `proof_points` y claves propias **se conservan intactos**. Compromiso: el guardado por campos re-serializa el YAML y **pierde los comentarios `#`** — usa el desplegable **Advanced: edit raw YAML** al final de la pestaña para preservarlos o editar arrays anidados.
> **v1.35.0 — editores de arrays.** Editores add/remove para **Roles objetivo** y **Superpoderes** (listas de texto), **Arquetipos** (name/level/fit) y **Proof points** (name/url/hero-metric). Misma garantía merge-not-replace; vaciar una lista elimina la clave limpiamente.
> **v1.54.3 — pestaña Modes como formulario estructurado.** `modes/_profile.md` ya no es un editor de markdown por sección: ahora es un formulario derivado del esquema documentado. Las secciones de lista — **Target Roles / Adaptive Framing / Comp Targets** — son campos de línea repetibles (añadir/quitar filas); las secciones de prosa — **Exit Narrative / Location Policy** — son textareas etiquetadas; cualquier sección desconocida o no-lista cae a un textarea etiquetado verbatim. Guardar **sigue fusionando por sección** — preámbulo, secciones intactas y secciones propias se conservan byte a byte. Persiste el desplegable *Advanced: raw markdown* para editar el archivo completo: añadir/quitar secciones o editar el preámbulo.




- El textarea muestra el `config/profile.yml` actual verbatim.
- Edita y haz clic en **💾 Guardar**. El servidor valida el YAML (debe
  ser un mapping, debe contener `candidate`) y escribe el archivo.
- Se añade un encabezado `# Career-Ops Profile Configuration` si no
  está.
- El resumen de solo lectura en `#/profile` es el compañero visual.

### Claves reconocidas

Las claves que más suelen hacer falta. Es una selección, no el registro: `#/config` lista **todas** las claves reconocidas, agrupadas y con una indicación en cada una.

| Clave | Para qué sirve | Dónde obtenerla |
|---|---|---|
| `ANTHROPIC_API_KEY` | Habilita llamadas live al SDK de Anthropic. Preferida cuando ambas Anthropic + Gemini están configuradas — mejor output estructurado largo para puntuación de JD y deep research. | <https://console.anthropic.com/settings/keys> |
| `ANTHROPIC_MODEL` | Sobrescribe el default `claude-sonnet-4-6`. Prueba `claude-opus-4-7` para razonamiento más exigente, `claude-haiku-4-5-20251001` para barato-y-rápido. | — |
| `GEMINI_API_KEY` | Fallback cuando no hay clave Anthropic. La usa `gemini-eval.mjs` para el modo `oferta`. El free tier funciona para volumen bajo. | <https://aistudio.google.com/apikey> |
| `GEMINI_MODEL` | Sobrescribe el modelo Gemini por defecto. | — |
| `PORT` | Puerto de bind de Express. Default 4317. | — |
| `HOST` | Dirección de bind. Default `127.0.0.1`. Poner `0.0.0.0` expone el UI en la LAN — **sin auth gate todavía**, ver el doc de Production-readiness. | — |

### Comportamiento

- **Lectura** (`GET /api/config`) devuelve cada clave reconocida. Las
  claves secretas (`ANTHROPIC_API_KEY`, `GEMINI_API_KEY`) están
  **enmascaradas** — ves `sk-ant•••••••a1b2`, nunca el valor
  completo.
- **Guardado** (`POST /api/config`) valida cada valor, escribe en
  `<parent>/.env`, e inmediatamente aplica al proceso en ejecución.
  No se requiere reinicio.
- **Un valor vacío borra** la clave — el ajuste vuelve a *sin definir* y el valor por defecto del proyecto se aplica de nuevo.
- **Los desplegables encabezan con «Usar el valor por defecto (…)».** Elegirlo significa que la clave **no está** en `.env`: la app usa el valor por defecto del proyecto y seguirás recibiendo el nuevo cada vez que el proyecto lo cambie. Elegir ese mismo valor de la lista de abajo lo **fija**: permanecerá aunque el valor por defecto cambie.
- **Un campo que no tocas nunca se escribe.** Un campo sin definir muestra el valor por defecto para que veas lo que usará el servidor; ese valor mostrado no se guarda salvo que edites el campo.
- **Guardar informa de lo que cambió.** El aviso cuenta las claves escritas *y* las eliminadas, así que vaciar un campo muestra `· 1`, no `· 0`.

### Botones smoke-test

Después de guardar, haz clic en **▶ Test Anthropic** o **▶ Test Gemini** — ambos disparan un prompt diminuto (≤256 tokens de output)
para que gastes esencialmente nada mientras confirmas que la clave
está conectada correctamente. Devuelve una muestra de ~200 caracteres
en caso de éxito.

### Doctor de configuración — detecta un CV o perfil incompleto

La pestaña **Doctor de configuración** en `#/config` ejecuta una comprobación de solo lectura de que tu `cv.md` y tu `config/profile.yml` estén realmente rellenados, y avisa cuando quedan datos de ejemplo o de marcador de posición, o métricas fijadas a mano en tus archivos de prompt (`modes/_shared.md`, `modes/_writing.md`, `batch/batch-prompt.md`). Separa los **errores** (falta algo que la pipeline necesita, como no tener `cv.md`) de las **advertencias** (aún hay datos de ejemplo, un CV demasiado corto, una métrica sospechosa). No escribe nada ni envía nada a ningún sitio: solo lee e informa. Pulsa **Volver a comprobar** después de editar esos archivos. En una instalación independiente sin el proyecto padre, la pestaña muestra en su lugar una línea atenuada de "no disponible".

---

## 3. Perfil (`#/profile` — también accesible como `#/settings`)

Una vista de tarjeta resumen de solo lectura de `config/profile.yml`.
**Para editar**, ve a **App settings → pestaña Profile** (`#/config`
→ Profile). Los guardados aterrizan en el mismo archivo; esta página
re-parsea al recargar.

Los campos que más importan:

- `candidate.full_name` — usado en cada prompt.
  **Reemplaza el template `Jane Smith`** antes de escanear nada de verdad, o tus
  cover letters generadas saldrán bajo el nombre placeholder.
- `candidate.email`, `linkedin`, `github` — referenciados en la
  generación de cover letters y en la apply checklist.
- `target.roles` — títulos de empleo aceptados. El filtro positivo
  del scanner los usa implícitamente (vía
  `portals.yml::title_filter`).
- `target.comp_total_min_usd` — compensación total mínima. La sección
  D de cada evaluación marca ofertas por debajo de esto.
- `target.archetypes` — el *campo más importante*. Estos son los
  patrones de carrera que aceptas (p. ej. `Tech-Lead-Backend`,
  `Founding-Engineer`, `Data-Platform`). Cada JD se mide contra ellos
  y el arquetipo de mejor fit aterriza en el header del reporte.

La página Health expone un check **Profile customized** que falla
mientras `full_name` coincida con un nombre placeholder conocido.

---

## 4. CV (`#/cv`)

Fuente única de verdad para cada evaluación, deep research, y cover
letter. Vive en `cv.md` en la raíz del proyecto padre.

### Opciones de edición

- **Pégalo directamente** — el textarea de la izquierda es un editor
  markdown. El panel derecho refleja lo que el LLM (y tu futuro
  reclutador) verán.
- **📁 Cargar CV** — elige un archivo local en cualquiera de estos
  formatos y el servidor te lo convierte a markdown:
  - **Formatos de texto** — `.md`, `.markdown`, `.txt`, `.html`,
    `.htm` se pasan a través (HTML va vía pandoc → GFM markdown).
  - **Formatos de Office** — `.docx`, `.odt`, `.rtf` se
    convierten vía **pandoc** (`brew install pandoc` en macOS,
    `apt install pandoc` en Linux).
  - **PDF** — `.pdf` se extrae vía **pdftotext** de Poppler
    (`brew install poppler` / `apt install poppler-utils`).
  - El markdown convertido aterriza en el editor; haz clic en **💾 Guardar**
    para persistir. El resultado se sanea (mismo strip XSS
    que el pegado).
  - Tope estricto: **10 MB** por upload. Archivos más grandes → 413.
- **Desde LinkedIn** — la ruta más fácil: abre Claude Code en el
  proyecto padre, ejecuta `/career-ops`, pega tu URL de LinkedIn, y
  pide `extract my CV from this and write it to cv.md`.

### Qué se sanea

Server-side, cada PUT a `/api/cv` pasa por `stripDangerousMarkdown`:

- Tags `<script>`, `<iframe>`, `<object>`, `<embed>`, `<svg>`,
  `<style>`, `<form>` — eliminados por completo.
- Manejadores de eventos inline (`onclick=`, `onerror=`, etc.) —
  eliminados.
- Esquemas URI `javascript:`, `vbscript:`, `data:text/html` —
  neutralizados.

La respuesta incluye `sanitized: true` siempre que se haya eliminado
alguno de los anteriores, así sabes si la fuente tenía algo
desagradable.

Tamaño máximo de body: 1 MB. Cualquier cosa más grande devuelve 413.

### Otros botones

- **sync-check** — ejecuta `cv-sync-check.mjs` en el proyecto padre.
  Marca inconsistencias: un proyecto listado en tu CV pero no en los
  arquetipos de `data/applications.md`, etc.
- **📄 Generar PDF** — streamea `generate-pdf.mjs`. El output
  aterriza en `output/*.pdf`. Requiere Playwright (la página Health
  muestra si está instalado en el `node_modules` del padre). Cuando
  termina la generación, el PDF **más reciente** se descarga
  automáticamente a tu carpeta de Descargas por defecto; la lista
  on-page conserva cada archivo previamente generado.

### Tips de tono / formato

- Un bullet = un logro con métrica.
  *"Reducí la latencia p99 en un 38%"* le gana a *"mejoré el
  rendimiento"* en cada rúbrica de evaluación.
- Secciones en este orden: **Resumen** (3–5 líneas), **Experiencia**
  (reverse-chronological), **Projects** (máximo 5), **Educación**,
  **Habilidades** (deduplicadas, sin sopa de buzzwords).
- Mantén bajo 1500 palabras. La rúbrica de scoring usa información
  densa; un CV desbordante se penaliza por ruido.

---

## 5. Portales y fuentes (`portals.yml`)

La configuración del scanner vive en `portals.yml` en la raíz del
padre. Tres secciones importan. Las tres secciones del SPA (abajo)
coinciden 1:1 con el schema canónico de career-ops.org de
[scan-job-portals](https://career-ops.org/docs/introduction/guides/scan-job-portals).

> **Atajo:** la URL `#/portals` ahora resuelve directamente a **Configuración de la aplicación**
> y (cuando hay una fuente regional configurada) salta al
> grupo **Fuentes regionales** — así un enlace `#/portals` marcado o
> tecleado ya no da 404 (v1.42.0).

### `title_filter`

```yaml
title_filter:
  positive: [backend, engineer, senior, tech lead, golang, php]
  negative: [junior, intern, frontend, ios, android, java]
  seniority_boost: [Senior, Staff, Lead, Principal]
```

Una vacante escaneada pasa cuando su título contiene **al menos una keyword positiva**
Y **ninguna de las keywords negativas**. Ajusta
ambas. Las keywords son substrings case-insensitive.

`seniority_boost` es la tercera clave de title-filter. Las keywords
listadas aquí no filtran nada — empujan los empleos coincidentes más
arriba en los resultados, así un "Senior Backend Engineer" queda por
encima de un "Engineer". Default: `["Senior", "Staff", "Lead"]`.
Ajusta para que coincida con cómo se titulan tus roles objetivo.

Empieza con 3–5 keywords positivas por claridad; amplía después.

**`content_filter` (opcional — web-ui 1.75.0, parent #974).** Un hermano de nivel superior de `location_filter` con las mismas listas de keywords `positive` / `negative`, pero comparadas contra el texto de la **descripción / snippet** de una oferta en lugar de su ubicación:

```yaml
content_filter:
  positive: ["python", "machine learning"]
  negative: ["security clearance", "on-site only"]
```

Semántica idéntica a `location_filter`: sin clave → todo pasa; una oferta con descripción **vacía/ausente** pasa (no se penaliza la falta de datos); un match `negative` → rechazada; `positive` vacía → pasa; `positive` no vacía → debe coincidir al menos una keyword (substring sin distinción de mayúsculas/minúsculas). Lo aplican tanto las pasadas ATS como las regionales. Solo se ven afectadas las fuentes que incluyen una descripción/snippet (p. ej. RSS) — todas las demás ofertas pasan — así que habilitarlo nunca descarta silenciosamente filas de fuentes que no llevan cuerpo. Úsalo para descartar una oferta que pasa el filtro de título pero cuyo cuerpo revela un deal-breaker.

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

Filtra las vacantes escaneadas por su **ubicación** (subcadena, sin distinguir mayúsculas), aplicado por el barrido ATS y el regional. Semántica idéntica al `scan.mjs` canónico de career-ops:

- Sin `location_filter` → todas las ubicaciones pasan (por defecto).
- Ubicación vacía/ausente → pasa (no se penaliza el dato faltante).
- Coincidencia en `block` → **rechazada** (block tiene prioridad sobre allow).
- Una coincidencia en `always_allow` → **pasa** incluso cuando también coincide un `block`: la válvula de escape para cadenas de ubicación multicountry (v1.248.1).
- Una coincidencia en `block_hard` → **rechazada**, y `always_allow` no puede anularla.
- `allow` vacío → pasa (block ya filtró).
- `allow` no vacío → debe coincidir con **al menos una** palabra clave.

Clave de nivel superior en `portals.yml` (hermana de `title_filter`, no anidada en `russian_portals`).

### `years_min` (opcional — web-ui 1.262.0)

```yaml
years_min: 3
```

Descarta las vacantes cuya descripción declare una experiencia mínima por debajo de tu umbral. El parser solo lee requisitos declarados — una vacante sin cifra declarada siempre pasa (nunca se descarta por una suposición). Las filas descartadas se registran en `data/scan-history.tsv` como `skipped_experience`, un estado observacional que nunca fija una URL, así que la vacante vuelve a aparecer en un scan posterior.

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

`search_queries` impulsa el scan AI-powered Option B (`/career-ops
scan` dentro de Claude Code / Cursor / Codex). NO los ejecuta el `npm run
scan` in-process (que solo consulta APIs públicas de tableros). Úsalos
cuando quieras descubrir roles en empresas que aún no están en
`tracked_companies`. Pon `enabled: false` para mantener una entrada
sin ejecutarla.

### `tracked_companies`

```yaml
tracked_companies:
  - { name: Stripe,     enabled: true, careers_url: https://job-boards.greenhouse.io/stripe }
  - { name: Linear,     enabled: true, careers_url: https://jobs.ashbyhq.com/linear }
  - { name: JetBrains,  enabled: true, careers_url: https://jobs.lever.co/jetbrains }
```

Campos requeridos por entrada: `name` y `careers_url`. Opcionales:
`api` (endpoint explícito de Greenhouse / Ashby / Lever / Workable /
SmartRecruiters / Workday), `enabled: true|false` para incluir /
excluir sin borrar la entrada. El ATS scanner detecta el ATS desde el
patrón de URL (`job-boards.greenhouse.io/<slug>` → Greenhouse, etc.)
y consulta la boards-api pública de cada empresa directamente. Las
empresas sin un ATS reconocible se omiten (la tarjeta **Active Companies**
en `/#/scan` las muestra en gris con `○`).

**Fijar un tenant de Personio (v1.237.0).** Muchas empresas incrustan su
tablero de Personio como un **iframe** en una página de empleo con marca
propia, por lo que `careers_url` apunta al dominio propio de la empresa
mientras que el feed en realidad vive en `<slug>.jobs.personio.de`. Sin un
pin, esos tableros no resuelven a nada. Indica el slug del tenant
explícitamente y tiene prioridad sobre `careers_url`:

```yaml
tracked_companies:
  - { name: Acme, enabled: true, provider: personio, personio: acme, careers_url: https://acme.com/careers }
```

El slug tiene un charset restringido (letras, dígitos y guiones, sin
empezar con guion, máximo 63 caracteres) y la URL resultante sigue
pasando por la misma allowlist de hosts y la comprobación HTTPS — un slug
que contenga un punto, una barra, `@` o `:` se rechaza y la entrada
vuelve a `careers_url`.

**Mostrar el tipo de empleo en el título (Jobstreet / SEEK, v1.237.0).**
Actívalo con `appendWorkType` y los tipos de empleo del listado se añaden
al título, para que los filtros de título y el triage puedan verlos en el
momento del scan. Desactivado por defecto:

```yaml
tracked_companies:
  - name: Acme
    enabled: true
    provider: jobstreet
    jobstreet: { siteKey: AU-Main, appendWorkType: true }   # → "Strategy Consultant [Part time]"
```

`siteKey` selecciona el mercado: `ID-Main` (id.jobstreet.com), `SG-Main`,
`MY-Main`, `HK-Main` (hk.jobsdb.com), `AU-Main` (au.seek.com, www.seek.com.au) y
`NZ-Main` (nz.seek.com, www.seek.co.nz). El enlace del empleo se construye por
mercado — solo los hosts de Indonesia usan el prefijo de locale `/id/`,
así que un enlace construido para cualquier otro mercado con él devuelve
404 (corregido en v1.237.0).

### `rss` (RSS / Atom boards)

```yaml
tracked_companies:
  - { name: LaraJobs, enabled: true, provider: rss, rss: https://larajobs.com/feed }
  - { name: WeWorkRemotely, enabled: true, provider: rss, rss: https://weworkremotely.com/remote-jobs.rss }
  - { name: FreshRemoteRoles, enabled: true, provider: rss, rss: https://freshremoteroles.com/feeds/directions/engineering.xml }
```

Apunta el escáner a cualquier portal de empleo que publique un feed RSS/Atom (LaraJobs, WeWorkRemotely, RemoteOK, golangprojects, …) añadiendo una entrada con `provider: rss` y una clave `rss:` (o `feed_url:`) — **sin cambios de código**. El adaptador RSS analiza cada `<item>` (CDATA + entidades HTML, títulos/empresas sin etiquetas), lo normaliza a una oferta y aplica el mismo flujo `title_filter` / `location_filter` + dedup + añadir a pipeline que las fuentes ATS. Luego **RSS** aparece como fuente seleccionable en el desplegable de filtro de `#/scan`. (web-ui v1.62.x)


### `telegram_channels` (canales públicos de Telegram con vacantes)

```yaml
telegram_channels:
  enabled: true
  max_posts: 100          # default cap per channel (hard cap 300)
  channels:
    - { name: "PHP jobs", channel: rabotaphp }
    - { name: "Salary PM", channel: salary_pm, max_posts: 50 }
```

Escanee cualquier canal **público** de Telegram con solo enumerarlo aquí: sin token de bot ni clave de API. Cada canal se lee desde su vista previa pública `https://t.me/s/<canal>`, que es HTML renderizado en el servidor. `channel:` acepta cualquier forma (`rabotaphp`, `@rabotaphp` o un enlace `t.me/…` completo); `max_posts:` limita cuántas publicaciones recientes se leen (100 por defecto, tope duro 300). Los canales viven en su propio bloque de nivel superior y no en `tracked_companies`, porque un canal no es un empleador y no tiene una URL de empleo que detectar.

**Una publicación de canal es prosa, no una ficha de empleo**: no hay campos estructurados. La fuente toma el título de la primera línea sustancial, lee empresa / ubicación / salario solo de etiquetas explícitas (`Компания:`, `Локация:`) y deja el texto completo en la descripción. Separar las ofertas reales de anuncios y resúmenes es tarea de su `title_filter`. Un canal privado o inexistente se reporta como **error**, nunca como «sin vacantes». Después **Telegram** aparece como fuente seleccionable en el filtro de `#/scan`. (web-ui v1.228.0)


### `russian_portals`

```yaml
russian_portals:
  sources: ["hh", "habr", "trudvsem", "getmatch", "geekjob"]      # o solo uno
  area: 113                 # 1=Moscú, 2=SPb, 113=Rusia, 1001=remoto
  per_page: 50
  only_remote: false
  queries:
    - "Senior PHP"
    - "Senior Go"
    - "Тимлид PHP"
```

`queries` son matches de substring case-insensitive contra los títulos
de vacantes en hh.ru y Habr Career.
**Cuida el solapamiento con la lista negativa** — si `"Senior PHP"` está en `queries` pero `"php"`
acaba en `title_filter.negative`, el scan devolverá cero resultados y
la consola te avisará del conflicto.


### Configurar los portales rusos — guía detallada

v1.29.0 incluye 5 adaptadores rusos. Dos no requieren nada más allá del UA por defecto (`habr-career`, scraping HTML; `trudvsem`, API open-data gubernamental — sin key, sin barrera geográfica). Dos son scrapers HTML de portales técnicos (`getmatch`, `geekjob` — tampoco requieren key). Uno es la API canónica de hh.ru, que puede devolver 403 desde IPs fuera de Rusia salvo que configures la variable de entorno `HH_USER_AGENT` vía **App settings → {{t:config.tabApi}}** (o ejecutes el servidor desde una IP rusa / VPN).

#### Inventario de fuentes

| Clave | Etiqueta | Tipo | Auth | Restricción geográfica |
|---|---|---|---|---|
| `hh` | hh.ru | JSON API | `HH_USER_AGENT` opcional | IPs no-RU pueden recibir 403 |
| `habr` | Habr Career | HTML | ninguno | ninguna |
| `trudvsem` | Trudvsem | JSON API (open-data) | ninguno | ninguna |
| `getmatch` | GetMatch | HTML | ninguno | ninguna |
| `geekjob` | GeekJob | HTML | ninguno | ninguna |

#### Paso 1 — Abre `portals.yml`

El archivo vive en la raíz del proyecto padre `career-ops/` (NO dentro de `web-ui/`). Si aún no existe, copia el ejemplo que viene con el proyecto padre:

```bash
# from the parent career-ops/ root (NOT web-ui/)
cp templates/portals.example.yml portals.yml
$EDITOR portals.yml
```

#### Paso 2 — Habilita las 5 fuentes

Añade o actualiza el bloque `russian_portals` listando todas las fuentes que quieres escanear. El orden no importa; el scanner las recorre en el orden del registry.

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

#### Paso 3 — Ajusta queries y filtros

`queries` son las cadenas que el scanner usa para buscar en cada fuente. Cada query se ejecuta una vez por fuente — 4 queries × 5 fuentes = 20 llamadas por escaneo. Mantén la lista enfocada (3–7 queries) para que el escaneo no supere el minuto. `area` es el código de región de hh.ru (las demás fuentes lo ignoran). `per_page` limita cuántas vacantes devuelve cada fuente por query. `only_remote: true` filtra a remoto a nivel de adaptador (la tabla de resultados aún tiene su propio chip Remoto).

#### Errores comunes

**Colisión con la lista negativa.** Si una palabra de una query (`"php"`, `"senior"`) también está en `title_filter.negative`, todos los resultados se filtran antes de verlos. El scanner emite una advertencia stderr en tiempo de escaneo — busca la línea `⚠ config: query "Senior PHP" contains "php" which is in the negative list`. Soluciona quitando la palabra de la lista `negative`:

```yaml
title_filter:
  positive: [backend, senior, lead, php, go, golang, python]
  negative: [junior, intern, frontend, ios, android]
russian_portals:
  queries:
    - "Senior PHP"     # OK — "php" no longer in negative list
    - "Senior Go"
```

#### Desactivar temporalmente una fuente

Para deshabilitar una fuente sin borrar sus datos, simplemente quita su clave de `sources`:

```yaml
russian_portals:
  sources: ["hh", "habr", "trudvsem"]   # only 3 of 5 sources will run
```

#### Verificar la configuración

Después de guardar `portals.yml`:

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

### Flujo bootstrap CLI ([scan-job-portals](https://career-ops.org/docs/introduction/guides/scan-job-portals))

El setup canónico de career-ops (ejecutar desde la raíz del padre una
sola vez):

```bash
cp templates/portals.example.yml portals.yml
$EDITOR portals.yml
```

Eso es todo el bootstrap. Edita las tres secciones (`title_filter`,
`tracked_companies`, `search_queries`, y opcionalmente
`russian_portals`), guarda, y estás listo para escanear.

### Comportamiento de bootstrap del SPA

En el primer arranque el servidor añade un bloque `russian_portals:`
documentado a `portals.yml` si falta — idempotente (el segundo boot
es un no-op porque la línea literal `russian_portals:` ya está). Las
secciones en inglés NO se auto-inyectan; vienen del
`templates/portals.example.yml` que copiaste según el bootstrap
canónico de arriba.

### Descubre el panel ATS de una empresa

En la parte superior de `#/portals` hay una caja **Descubrir panel ATS**. Escribe el nombre de una empresa (por ejemplo "Stripe") y la app sondea Greenhouse, Ashby y Lever en busca de un panel de empleo público con ese nombre: solo lectura, sin IA, sin navegador. Por cada proveedor que tenga un panel *y* liste ahora mismo al menos una vacante abierta, obtienes una coincidencia con el proveedor, la URL de empleo y el número de vacantes abiertas. Pulsa **Añadir a seguidas** y ese panel se anexa a `tracked_companies:` en tu `portals.yml`, de modo que el escáner empieza a vigilarlo desde el siguiente escaneo. Se detectan duplicados (verás "Ya seguida") y solo se pueden añadir hosts ATS conocidos: se rechazan las URL arbitrarias. Solo se sondean Greenhouse, Ashby y Lever; una empresa en otro portal, o sin vacantes publicadas ahora mismo, no mostrará coincidencia.

---

## 6. Estado (`#/health`)

Cada gate de setup, en badges OK / OPTIONAL / FAIL. Lee esto antes de
abrir cualquier issue de "no funciona".

**Uso y coste de IA.** La página **Uso de IA** (💳, junto a Salud) muestra los tokens de generaciones de IA en vivo por proveedor en 24 h / 7 d / 30 d / todo, con un coste estimado en USD de una tabla de precios editable (nunca se factura). Un medidor **USO** compacto también está fijado al fondo de la barra lateral izquierda en cada página — los mismos totales de tokens de 24h/7d/30d y un coste estimado de 24 horas, actualizado en vivo; el menú siempre queda despejado por encima, y al pulsar su cabecera se pliega.

### Checks requeridos (el sistema no puede funcionar sin estos)

- `Node version` ≥ 18 — el servidor usa `fetch` y `node:test`
  nativos.
- `Project root` — que `CAREER_OPS_ROOT` (env o auto-detectado)
  exista.
- `cv.md`, `config/profile.yml`, `portals.yml`,
  `data/applications.md`, `data/pipeline.md`, `modes/oferta.md`.

### Checks opcionales (solo warnings)

- `Profile customized` — `candidate.full_name` no es el placeholder
  del template.
- `GEMINI_API_KEY` / `ANTHROPIC_API_KEY` — configuradas en `.env`.
  fuera de Rusia.
- `Playwright (parent node_modules)` — requerido para generación de
  PDF y `check-liveness.mjs`. Instálalo con
  `cd $CAREER_OPS_ROOT && npm install && npx playwright install chromium`.
- `Parent project dependencies` — `cd $CAREER_OPS_ROOT && npm
  install` si faltan.
- Directorios `data/`, `reports/`, `output/`, `jds/` — se
  auto-crean en la primera escritura.

Cuando el servidor está expuesto más allá de loopback (`HOST=0.0.0.0`)
las rutas absolutas y la versión Node exacta se reemplazan por
`"hidden"` en la respuesta para que un vecino curioso no pueda hacer
fingerprinting de tu instalación.

### Botones de ejecución

- **Ejecutar doctor** ejecuta `node doctor.mjs` y muestra el output en un
  modal.
- **▶ Verificar embudo** ejecuta `node verify-pipeline.mjs`.

---

## 7. Búsqueda (`#/scan`)

El scanner crawlea cada board habilitado, deduplica contra tu
historia, y escribe los hits a `data/last-scan.json` y
`data/pipeline.md`.

**Buscar + Excluir.** El cuadro Buscar trata las comas como O ("roles a encontrar"); el nuevo campo Excluir oculta filas que coincidan con cualquier palabra separada por comas. Ambos se guardan con tus búsquedas.

### Scan de un clic (SPA)

**🌐 Buscar** ejecuta cada fuente habilitada en una sola pasada:

- Greenhouse / Ashby / Lever / Workable / SmartRecruiters / Workday
  (la pasada ATS) para cada empresa de `tracked_companies` con una
  URL ATS reconocible.
- Los agregadores de v1.75.0 para cada entrada de `tracked_companies`
  que opte por uno: RemoteOK / Remotive / Working Nomads (feeds remotos
  de todo el board, `provider: <slug>`) e IBM / Arbeitsagentur / Glints /
  Jobstreet · SEEK (config-driven, bloque `<provider>:` por entrada).
- API de hh.ru + HTML de Habr Career para cada query de
  `russian_portals`.

**Dos fases en un clic (v1.29.2).** El único botón 🌐 Buscar dispara TANTO el sweep ATS COMO el regional en un único stream SSE. En el log verás dos encabezados de fase, en orden:

1. `▶ ATS scan (Greenhouse + Ashby + Lever)` — boards ATS EN.
2. `▶ Regional scan (hh.ru + Habr Career)` — 5 fuentes RU del registry.

Cada fase termina con un resumen `✓ done · NEW=N`. Si solo ves la fase ATS, tu stand está en un build pre-v1.29.2 — actualiza. Antes de v1.29.2 el cliente SSE cerraba en el primer `done` y la fase regional se descartaba silenciosamente.

El log SSE en vivo se va mostrando en el panel derecho mientras corre
el scan. Haz clic en **Detener** (o simplemente navega fuera) para
abortar — el servidor cancela los requests HTTPS en vuelo vía
`AbortController`.

### Filtrado de resultados

Debajo del log, la tabla de resultados renderiza filas de
`data/last-scan.json`.

> **v1.78.1 — autoactualización en vivo.** La tabla de resultados ahora se
> actualiza automáticamente mientras corre un escaneo y una vez más justo al
> terminar — sin recargar a mano ni cambiar de página.

> **v1.85.0 — Máximo por fuente y cuarentena de fuentes.** El campo **Máximo por fuente** junto al botón Escanear limita cuántos empleos aporta cada bolsa (vacío/0 = sin límite, el valor por defecto) — útil cuando una bolsa enorme dominaría de otro modo. Por separado, cualquier fuente que devuelva un **404 / 410** permanente se escribe en `data/scan-quarantine.json` y se omite en escaneos posteriores (autorreparación: se reintenta tras 14 días), de modo que los slugs muertos dejan de inundar el log. Desactívalo con `scan_quarantine: false` en `portals.yml`.

Mientras la tabla carga (y en cada refresco) ves filas grises con
brillo en vez de un panel vacío, y el título de la página está ahí
desde el primer fotograma — un escaneo lento nunca se lee como página
muerta.

El chrome v2 de resultados mantiene los controles a la vista:

- **Filtros activos** (`scan.v2.activeFilters`) — cada filtro aplicado se muestra como una chip eliminable sobre la tabla; pulsa la **✕** de una chip (**Quitar filtro**, `scan.v2.removeFilter`) para soltar solo esa, o **Restablecer todo** (`scan.v2.resetAll`) para limpiarlas.
- **Ordenar por** (`scan.v2.sortBy`) — pulsa un encabezado de columna
  (empresa, puesto, salario, antigüedad) para ordenar; pulsa otra vez
  para invertir.
- **Vista rápida** (`scan.v2.quickView`) — pulsa una fila para expandir su descripción inline (**Descripción**, `scan.v2.description`) sin salir de la página; las ofertas sin cuerpo capturado lo dicen (`scan.v2.noDescription`) en vez de enseñar una tarjeta vacía.
- **Registro** (`scan.v2.log`) — colapsa/expande el log de escaneo en vivo
  para dar el ancho completo a la tabla.

Cada fila trae sus propias acciones: **Evaluar** (`scan.v2.evaluate`)
salta directo a una evaluación puntuada de esa oferta,
**Al pipeline** (`scan.v2.toPipeline`) encola la URL (con toast de ya
encolada, `scan.v2.pipelineDup`), **Abrir oferta ↗**
(`scan.v2.openPosting`) abre la página de carreras en otra pestaña, y
la ☆ marca favorito.

**Búsqueda + Excluir.** La caja **Búsqueda** es tu filtro «puestos a
encontrar» — teclea uno o más términos **separados por comas** y una
fila aparece si coincide con **cualquiera** de ellos (OR); un `-word`
inicial **excluye** ese término (`scan.v2.moreHint`). La caja aparte
**Excluir** (`scan.lblExclude`) hace lo mismo con términos completos:
palabras separadas por comas que **ocultan** toda fila cuya empresa /
puesto / ubicación las contenga (p. ej. excluir `senior, staff,
java`). Ambos se recuerdan en tus búsquedas guardadas junto a los
filtros de remoto / fuente / país / antigüedad / salario.

Filtros (siempre visibles: búsqueda, excluir, tipo, fuente, país;
todo lo demás vive tras **Filtros avanzados**, `scan.advancedFilters` —
el panel completo se agrupa bajo **Filtros de resultados**,
`scan.filtersGroup`):

- **Texto libre** — match de substring contra título / empresa.
- Dropdown **Fuente** — todas las fuentes que el registro conoce (123
  ahora mismo: 118 EN + 5 RU, **All sources** por defecto). Se
  auto-rellena en vivo desde `GET /api/scan/sources`, así que un
  adaptador recién soltado aparece aquí sin cambiar la app — la lista
  nunca está cableada a mano.
- Dropdown **Remote / Hybrid / Onsite**.
- Dropdown **País** — un filtro de geografía poblado a partir de los países detectados en los resultados actuales, cada uno mostrado con su emoji de bandera y un recuento (p. ej. `🇩🇪 Germany (12)`). Elige uno para quedarte solo con los puestos ligados a ese país. La detección mapea la ubicación en texto libre de una oferta (nombres de países/alias + ~100 grandes ciudades del mercado laboral) a un país; es conservadora y nunca adivina, así que una oferta cuya ubicación no pueda resolverse — o un anuncio puramente "Remote" — se queda bajo **Todos los países**. Combínalo con el desplegable de tipo de trabajo para encontrar puestos ligados a un país *y* remotos.
- Dropdown **Publicado en los últimos** — un filtro de antigüedad del lado del cliente (Últimas 24 horas / 7 días / 30 días). Las filas cuyo `pubDate` sea más antiguo se ocultan; las filas **sin fecha listada pasan** (no se penalizan los datos faltantes).
- **Salario desde / Salario hasta** (`scan.salaryFrom` / `scan.salaryTo`) — cotas numéricas simples comparadas con los importes parseados del texto de la oferta (la moneda se ignora, `scan.v2.salaryHint`); marca **Incluir empleos sin salario** (`scan.v2.includeNoSalary`) para que el filtro de salario no suelte filas que no citan cifra alguna.
- **Nivel** dropdown (`scan.lblSeniority`) — Lead / Staff / Senior / Mid / Junior / Intern, detectado del título.
- **★ Favoritos** — haz clic en la ☆ de cualquier fila para marcar un empleo (guardado en `localStorage` por URL); marca **★ Favoritos** (`scan.favOnly`) en el panel de filtros para mostrar solo las filas marcadas. Las estrellas sobreviven a los escaneos y a las recargas.
- **Búsquedas guardadas** (`scan.savedSearches`) — pon nombre al conjunto de filtros actual y **Guardar búsqueda** (`scan.saveSearch`); las guardadas se cargan de un clic (`scan.v2.loadSearch`) y borrar una pregunta primero (`scan.v2.deleteSearchConfirm`). Se guarda en `localStorage`; un valor corrupto/editado se restablece limpiamente a vacío.
- **Chips de stack** (PHP / Go / Backend / Senior / …) —
  auto-detectados por fila por `Skills.detectTech` y
  `Skills.detectLevel`. Intersección multi-select — seleccionar `PHP
  + Senior` muestra filas que tienen AMBAS.
- **Chips dinámicos** debajo de los chips de stack estáticos — top-25
  tokens capitalizados más frecuentes de los títulos, así el UI se
  adapta a cualquier rol que de hecho escanees (marketing, design,
  finance…) en vez de quedar fijado al vocabulario de backend
  engineer.

### Tarjeta Active Companies

Una tarjeta colapsable que resume cada empresa de `portals.yml`,
encabezada por **Empresas activas** (`scan.activeCo`) con un contador
en vivo `N/M` — *N* son las empresas que de hecho devolvieron
resultados en el último scan, *M* las empresas con API habilitadas
ahora, de modo que ambos números siempre describen el mismo universo
(una pasada solo de boards rusos no puede inflar el numerador por
encima del denominador de ATS). El tooltip lo dice con las mismas
palabras simples (`scan.activeCo.help`). La lista se divide en dos
grupos:

- ✓ **API directa** (`scan.apiBacked`) — el board se obtiene
  directamente de su API ATS pública (uno de los 118 adapters EN,
  desde Greenhouse / Ashby / Lever / Workable / SmartRecruiters /
  Workday hasta la cola larga).
- ○ **Solo web-search** (`scan.websearchBacked`) — ningún adapter
  coincide con la URL, así que la cubre el scan con IA del CLI.

**Haz clic en el nombre de la empresa** → rellena el filtro de
resultados arriba con ese nombre. **Haz clic en el icono ↗** → abre
el `careers_url` de la empresa en una pestaña nueva.

### Flujo CLI de scan ([scan-job-portals](https://career-ops.org/docs/introduction/guides/scan-job-portals))

Dos formas de escanear desde el lado CLI (ambas depositan URLs en el
mismo `data/pipeline.md` que el SPA lee):

**Option A — script directo (~30 s, cero tokens de IA consumidos):**

```bash
npm run scan                          # todos los boards Greenhouse/Ashby/Lever
npm run scan -- --dry-run             # preview sin persistir
npm run scan -- --company Anthropic   # acota a una empresa rastreada
```

Funciona solo para Greenhouse / Ashby / Lever / Workable /
SmartRecruiters / Workday (URLs ATS reconocibles). No se consumen
tokens de IA — consulta las APIs públicas de los tableros
directamente.

**Option B — scan AI-powered desde navegador:**

```
/career-ops scan
```

Dentro de Claude Code / Cursor / Codex / OpenCode / Antigravity CLI / Grok Build CLI / Qwen Code / Kimi / GitHub Copilot CLI (Gemini CLI legacy). Usa tokens del
modelo. Visita cada página de `tracked_companies` directamente y
puede descubrir boards sin API (career pages, ATS custom, portales
regionales). Más lento pero más amplio. Útil cuando una pasada ATS
no devuelve nada para un target que sabes que está contratando.

**Output (ambos paths)** — nuevos JD URLs añadidos a
`data/pipeline.md`, cada URL visitada loggeada a
`data/scan-history.tsv` (dedup entre todos los scans futuros),
resumen impreso: empresas escaneadas · empleos encontrados · filtrados
por título · duplicados omitidos · nuevas ofertas añadidas.

**Umbrales de acción por puntuación** (aplica después de que
`/career-ops pipeline` puntúe en batch las URLs nuevas):

| Puntuación | Siguiente paso recomendado |
|---|---|
| **≥ 4.5** | `/career-ops apply` — fit alto, envía de inmediato |
| **4.0 – 4.4** | aplica, o `/career-ops contacto` para warm intro |
| **3.5 – 3.9** | `/career-ops deep` — investiga primero |
| **< 3.5** | salta salvo razón personal específica |


El `#/dashboard` y el `#/tracker` del SPA resaltan cada fila en 4.0
o por encima para que puedas tomar acción sin re-ejecutar nada.

### Comandos de seguimiento

Después del scoring, los seguimientos canónicos son:

- `/career-ops apply` — rellena candidatura con respuestas adaptadas
- `/career-ops contacto` — redacta outreach a LinkedIn / email
- `/career-ops deep` — investiga empresa / rol a fondo
- `/career-ops tracker` — visualiza el estado del pipeline

---
### hh.ru — escaneado desde la web (desde julio de 2026 requiere IP rusa)

hh.ru se escanea leyendo su web pública de búsqueda (`hh.ru/search/vacancy`), igual que Habr Career — sin clave ni configuración. **Sin embargo, desde julio de 2026 hh.ru devuelve HTTP 451 (bloqueo legal regional) a las IP de fuera de Rusia**, así que el escaneo solo funciona desde una IP rusa — ejecuta el servidor desde Rusia o mediante una VPN con salida rusa. Al primer 451 (o un 403 anti-bot) el escáner desactiva hh.ru para el resto de la pasada y lo indica en el log, de modo que las demás fuentes rusas terminan igualmente. La API JSON (`api.hh.ru`) *no* se usa a propósito: devuelve `403 forbidden` a todo cliente programático sea cual sea la IP o el User-Agent.

Incluso desde una red que *parece* correcta, hh.ru puede marcar la IP de salida como VPN/proxy (cualquier IP de datacenter/hosting cuenta) y redirigir el escaneo con 302 a un interstitial `/vpncheeck` (“VPN мешает работе сайта”) que devuelve HTTP 200 con **cero** vacantes. El escáner detecta esta redirección, desactiva hh.ru durante el resto de la ejecución y lo indica en el log. La solución está en la red: asegúrate de que el tráfico salga realmente por una IP residencial — un VPN o proxy a nivel de sistema suele seguir activo aunque el interruptor del navegador esté apagado (comprueba tu IP de salida real, p. ej. en api.ipify.org).

## 8. Vacantes (`#/pipeline`)

Inbox de URLs esperando ser evaluadas. Vive en `data/pipeline.md`.

**Tira de resumen.** Una tira compacta arriba muestra tu pipeline de un vistazo — cuántas URL hay **en bandeja** (`pipe.ovInbox`), cuántas **en seguimiento** (`pipe.ovTracked`) y los recuentos **Applied / Responded / Interview / Offer** del tracker. Cada chip enlaza directo a `#/tracker` (las chips de estado lo abren filtrado). Se degrada al solo recuento de bandeja si el tracker no se puede leer.

### Añadir URLs

Tres formas:

- Tipea / pega una URL en el input + haz clic en **Añadir URL** (`pipe.add`).
- Usa el **menú de comandos**: **Cmd/Ctrl+K** (o el botón **Menú de comandos** de la barra lateral, `nav.v2.palette`), pega cualquier enlace `http(s)://…` y el menú ofrece **Embudo automático: {url}** (`nav.v2.evalUrl`) — Enter corre la cadena completa sobre él. Cualquier otro texto + Enter salta a `#/scan` con ese término pre-rellenado.
- Ejecuta un Scan (ver arriba) — los hits frescos van al pipeline
  automáticamente.

Cada URL pasa por `isValidJobUrl()` del lado del servidor. Loopback
(`localhost`, `127.0.0.1`), `file://`, `javascript:`, IP literales, y
strings con chars de template (`<`, `>`, `"`) — todos 400.

### Panel de vista previa server-side

Haz clic en cualquier fila del pipeline para cargar una vista previa
a la derecha. La mayoría de los boards ATS no envían cabeceras CORS
así que el navegador no puede fetchearlos directamente; el servidor
proxea la petición, elimina `<script>` / `<style>` / tags HTML, y
devuelve hasta 8 KB de texto plano.

El proxy de preview camina las redirecciones manualmente con
**validación SSRF por hop** — cada cabecera `Location` re-pasa por
`isValidJobUrl()`, así un board hostil no puede hacerte rebotar a
loopback / IP privada / `file://`. Capado a 3 hops, timeout de 15
segundos.

### Acciones de fila

- **▶** (`pipe.evaluateBtn`) — salta a `#/evaluate?url=…` con la URL pre-rellenada.
- **✕** — elimina la URL de `data/pipeline.md` (pregunta primero, `pipe.confirmDel`).

**Vista agrupada, descarte en bloque, undo sin pérdida.** Limpiar una
bandeja grande tras un escaneo es la pieza central v2 de la página:

- **Agrupada** (`pipe.viewGrouped`) / **Lista compacta** (`pipe.viewFlat`)
  — la barra alterna entre lista plana y un tablero agrupado por
  empresa: las ofertas del mismo empleador colapsan bajo un desplegable
  (el grupo más grande primero), así un board ruidoso no entierra al
  resto. Las empresas desconocidas se agrupan por su host — pero un
  host ATS compartido (digamos `jobs.lever.co`) solo toma prestado un
  nombre de empresa cuando *todas* las entradas con empresa de ese host
  coinciden.
- **Ocultar ya evaluadas** (`pipe.hideTracked`) — activo por defecto;
  las ofertas que ya tienen fila en el tracker salen de la vista (y de
  la selección en bloque) para que solo actúes sobre trabajo fresco.
- **Selecciona** (`pipe.selectOne`) filas, o **Seleccionar las visibles** (`pipe.selectAllShown`) — la selección siempre sigue los filtros actuales, jamás filas invisibles. La barra muestra el recuento (`pipe.selectedCount`) y ofrece **✕ Eliminar seleccionadas (N)** (`pipe.bulkRemove`) más **Evaluar la primera seleccionada** (`pipe.evaluateSelected`) — el borrado en bloque confirma una vez para todo el conjunto, no por fila.

Nada se pierde por error: cada eliminación — individual o en bloque —
devuelve un token de restauración opaco, y una barra al pie de la
página (**Eliminadas: N**, `pipe.deleted`) ofrece **Deshacer**
(`pipe.undo`) / **Descartar** (`pipe.undoDismiss`). Las eliminaciones
se apilan hasta cinco lotes (el más viejo se suelta); **Deshacer**
reintroduce el más reciente enviando sus tokens a
`POST /api/pipeline/restore`, que reinserta las líneas originales
exactas (metadatos del checklist incluidos — nada se re-deriva ni
re-añade) y confirma con **Restaurado al pipeline** (`pipe.undone`). La
barra vive fuera del markup propio de la página, así que un re-render
(navegación, el flujo de alta rápida) no puede tragarse un undo
pendiente; si el servidor ya no conoce un token (reinicio), esa URL se
re-añade a la manera simple en vez de perderse.

### Botones arriba a la derecha

- **⚡ Evaluar primero** (`pipe.evaluateAll`) — abre la primera URL encolada en la página
  Evaluate, lista para puntuar (confirma primero, porque decide sobre qué oferta gastarás la pasada).
- **Búsqueda de vacantes** — vuelve al scanner si quieres más URLs.

---

## 9. Evaluar (`#/evaluate`)

Puntúa una sola Job Description contra `cv.md` y
`config/profile.yml`. Devuelve una evaluación estructurada A–G según
`modes/oferta.md` más una puntuación 0–5.

### Input

Pega el JD en el textarea, o llega aquí desde `#/pipeline` con
`?url=<href>` — la página fetchea la URL a través del mismo proxy
SSRF-safe usado para previews del pipeline y pre-rellena el textarea.

Haz clic en **💾 Save JD** para persistir el JD a
`jds/jd-<date>-<ts>.txt` para el audit trail (o pasa `save: true` en
la llamada API — mismo efecto).

### Cadena de fallback

1. **Anthropic** — preferida cuando `ANTHROPIC_API_KEY` está
   configurada. El servidor agrupa `cv.md`, `config/profile.yml`,
   `modes/_shared.md` y `modes/oferta.md` en un bloque
   `<project_context>` antes del prompt (límites por tipo de archivo — cv 64 KB, archivos mode 128 KB, otros 32 KB — prompt completo soft-cap a 256 KB). Devuelve markdown
   fundamentado directo a la página.
2. **Gemini** — cuando solo `GEMINI_API_KEY` está configurada. El
   servidor spawnea `gemini-eval.mjs` con el JD como archivo
   temporal. El modelo del free tier (`gemini-3.6-flash`) está bien
   para scoring rutinario.
3. **Manual** — sin clave configurada. La página devuelve un prompt
   completamente formado que puedes pegar en Claude Code, ChatGPT, o
   cualquier otro LLM.

### Secciones de salida (A–G — `modes/oferta.md`)

> La plantilla actual `modes/oferta.md` produce siete secciones A–G. El resultado 0–5 y el estado breve de legitimidad figuran en la cabecera; G contiene la comprobación detallada de la oferta. H incluye borradores de respuestas solo si la puntuación es al menos 4,5. Las letras no son las cinco dimensiones de puntuación. Los informes anteriores se muestran sin modificarlos.

A. **Role Summary**
B. **Match with CV**
C. **Level and Strategy**
D. **Comp and Demand**
E. **Customization Plan**
F. **Interview Plan**
G. **Posting Legitimacy**
H. **Draft Application Answers**

### Guardar el reporte

Haz clic en **💾 Guardar reporte** (o usa el toggle de save en la llamada
API) para persistir el markdown a
`reports/<date>-<company>-<role>.md`. El header parseado del reporte
(Score / Legitimacy / URL) aparece en la página **Reportes** y en el
**Panel**.

### Evaluación en batch cuando tienes 10+ JDs

Para un solo JD esta página `#/evaluate` es la herramienta correcta.
Para 10+ URLs encoladas en el pipeline, el click-through por JD es
impráctico — salta a la subsección **Evaluación en lote** del §14
(ejecutando `./batch/batch-runner.sh` desde el padre), deja que
trabaje toda la noche, después vuelve a `#/reports` / `#/tracker`
para los resultados. Flujo completo:
[batch-evaluate-offers](https://career-ops.org/docs/introduction/guides/batch-evaluate-offers).

---

## 10. Reportes (`#/reports`)

Navega cada evaluación guardada. La página abre en una vista de
**Tarjetas** (`rep2.viewCards`) — una tarjeta por informe: título,
fecha, badge de legitimidad y píldora de score con color (verde ≥ 4.0,
amarillo ≥ 3.0, rojo por debajo, con una píldora apagada «Score no
detectado» cuando la cabecera no trae score parseable) — y puede
cambiar a una vista densa de **Tabla** (`rep2.viewTable`) para leer
filas. Cada tarjeta y fila nombra además el **siguiente paso sugerido**
para su banda de score: **Aplica ya — encaje máximo**
(`rep2.actApply`), **Aplica, o busca antes un contacto cálido**
(`rep2.actContact`), **Investiga la empresa primero**
(`rep2.actResearch`) o **Salta salvo motivo personal** (`rep2.actLow`)
— cada uno enlace directo a la página correcta. Una tarjeta sin score
muestra la píldora apagada **Score no detectado** (`rep.scoreUnparsed`)
con tooltip hacia el propio informe.

**Encontrar el informe correcto.** Una fila de filtros vive sobre la
lista y todo compone:

- **Buscar informes** (`rep2.searchLabel`) — texto libre contra
  empresa, puesto y título de cada informe.
- **Empresa** (`rep2.companyLabel`) — elige un empleador del dropdown.
- **Banda de score** (`rep2.bandLabel`) — **Alta (4.5+)** / **Buena (4.0+)** / **Media (3.5+)** / **Bajo 3.5** (`rep2.bandHigh` … `rep2.bandLow`), más un cubo para informes sin score parseable.
- **Desde / Hasta** (`rep2.dateFrom` / `rep2.dateTo`) — acota la lista
  a un periodo.
- **Ordenar por** (`rep2.sortLabel`) — **Fecha** / **Puntuación** / **Empresa** (`rep2.sortDate` …), ascendente o descendente (`rep2.sortDirAsc` / `rep2.sortDirDesc`).
- Un **histograma de distribución de scores** (`rep2.histogramLabel`)
  — pulsa una columna para filtrar a esa banda y ver la forma de tu
  pipeline de un vistazo.
- **Restablecer filtros** (`rep2.reset`) lo limpia todo; cuando nada encaja, la página lo dice (`rep2.noMatches`) en vez de enseñar una rejilla vacía.

Haz clic en una tarjeta para leer el markdown completo. Paginación:
20 por página; controles abajo.

La vista de reporte individual también tiene:

- **← Todos los reportes** — vuelve al grid.
- **🔗 Open JD** — abre el job posting original en una pestaña nueva.

### Exportar un informe a PDF

Abre un informe guardado y pulsa **📄 Generar PDF**. Ejecuta
`generate-pdf.mjs` en el proyecto padre y escribe el archivo en
`output/*.pdf` (requiere Playwright; la página Salud indica si está
instalado). No se envía nada: revisa el PDF antes de adjuntarlo a una
candidatura.

### Revisión del anuncio — comprobación de integridad del JD (v1.262.0)

En las acciones de cabecera de un informe individual, el botón **🛡 Revisión del anuncio** ejecuta el gate de integridad determinista y zero-LLM del proyecto padre sobre el JD archivado de ese informe (su captura en `jds/`, resuelta por el número de informe del slug). Los hallazgos se muestran inline: el veredicto, cada comprobación y su motivo. Todo corre en local: sin modelo y sin escrituras. Mientras tu checkout del padre no incluya `posting-guard.mjs`, el botón responde honestamente con una nota de "script not found" en lugar de fallar.

---

## 11. Tracker (`#/tracker`)

El CRM. Una fila por candidatura; vive en `data/applications.md` como
tabla GitHub-Flavored Markdown.

El badge de estado de cada fila es también un **select** — elige una etapa y se guarda al instante: el servidor transmite el `set-status.mjs` canónico y la fila se actualiza in situ; un guardado fallido revierte el valor y muestra un toast. Las filas con un estado editado a mano o desconocido, y las filas de backfill numeradas `N/A`, muestran en su lugar un badge de solo lectura.

### Flujo de estados

`Evaluated` → `Applied` → `Responded` → `Interview` → `Offer` /
`Hired` / `Rejected` / `Discarded` / `SKIP`.

`Hired` (v1.118.0) es el estado final feliz: la oferta fue aceptada. El tracker lo marca con una insignia celebratoria y lo recibe con un banner de «trabajo conseguido».

**Tablero de pestañas de etapa (v1.131.0).** Encima de la tabla, una **franja de pestañas de etapa** permite recorrer el embudo: una pestaña **Todas** más una por cada estado canónico, cada una mostrando un recuento en vivo de todo el historial —**incluidas las etapas con recuento cero**, para que el embudo completo sea siempre visible de un vistazo. Pulsa una etapa para filtrar la tabla a esa etapa; púlsala de nuevo para volver a **Todas**. Las pestañas (y el plegado de alias de estado localizados/legacy de los recuentos) provienen de `GET /api/tracker/stages`, que lee el mismo `templates/states.yml` que usa el servidor — así el conjunto de pestañas se mantiene sincronizado automáticamente con el vocabulario de estados del padre, sin lista fija en la página. La búsqueda, el filtro de puntuación, las columnas ordenables y el informe/PDF/legitimidad por fila no cambian; con los logos activados, la empresa de cada fila muestra una marca.

**Vista kanban (reconstruida en v1.269.0).** El tablero de arrastrar y soltar se convirtió en una única vista de embudo — ver **Tablero kanban de embudo** abajo. El kanban anterior con vista previa (tablero anunciado como *{{t:track.kanbanBoardAria}}*, movimientos previsualizados antes de escribirse, columnas del pipeline de solo lectura) ya no se monta.

La whitelist de estados se aplica del lado del servidor; enviar
cualquier otra cosa en un `POST /api/tracker` cae por defecto a
`Evaluated`. La transición canónica `Evaluated → Applied` es
automática cuando confirmas `Submitted.` al final de `/career-ops
apply` (ver §14).

### Layout de columnas

| Columna | Qué es |
|---|---|
| `#` | Auto-numerado, con ceros a la izquierda (`001`, `002`, …). |
| `Date` | Fecha ISO (`YYYY-MM-DD`). Default: hoy. |
| `Company` | Texto libre. **Pipes () y newlines se escapan automáticamente.** |
| `Role` | Lo mismo. |
| `Score` | Formato `N/5` (p. ej. `4.2/5`). |
| `Status` | Enum de la whitelist. |
| `PDF` | ✅ una vez que `generate-pdf.mjs` tuvo éxito para esta fila. |
| `Report` | Enlace markdown al `reports/*.md` correspondiente. |
| `Notes` | Texto libre, capado a 200 chars. |

### Tablero kanban de embudo (v1.269.0)

La vista de tablero del tracker se reconstruyó como un único **embudo kanban**: cambia con el alternador **{{t:track.viewTable}} | {{t:kanban.tab}}** sobre la tabla — la tabla sigue siendo el modo por defecto y tu elección se recuerda por navegador. En vez de filas tienes una columna por etapa canónica, **incluidas las vacías**, cada una con un contador en vivo, así que todo el embudo se ve de un vistazo.

**Mover una tarjeta.** Arrástrala a otra columna — el cambio se guarda de inmediato con el escritor canónico del tracker (`set-status.mjs` bajo el bloqueo de applications); si el guardado falla, la tarjeta vuelve a su columna con un aviso honesto. Cada columna canónica acepta tarjetas, incluso una vacía; las tarjetas de la columna final **{{t:track.kanbanOther}}** (un estado que el vocabulario canónico no conoce) pueden arrastrarse a cualquier etapa canónica, pero esa columna no acepta depósitos.

**Teclado y lectores de pantalla.** Una tarjeta es enfocable: **←** / **→** la mueven a la etapa anterior / siguiente, **Enter** abre su menú. Los contadores de columna se anuncian al cambiar, y cada tarjeta lleva una etiqueta hablada (`#{num} {company}, {role} — {stage}`).

**Notas y hora de entrevista.** **Enter** (o el botón ⋯) abre el diálogo **{{t:kanban.modalTitle}}**: **{{t:kanban.notes}}** en texto libre y una **{{t:kanban.interviewAt}}** (fecha y hora). Guardar las escribe en la celda Notes de la fila mediante el escritor canónico de notas — el estado no cambia — y el diálogo siempre prellena los últimos valores guardados, porque las notas son un diario de solo adiciones.

**En el móvil.** Por debajo de 900 px el tablero se vuelve una tira de desplazamiento horizontal. Arrastrar funciona donde la plataforma lo permite, y nada lo exige: el selector **{{t:kanban.status}}** dentro del menú de la tarjeta mueve cualquier tarjeta sin arrastrar.

### Filtros

- Dropdown **Estado**.
- Dropdown **Puntuación** — `≥ 4.0` (alto), `≥ 3.0` (medio), `< 3.0`
  (bajo).
- **Buscar** — match de substring a través de empresa + rol.

Cada filtro resetea el paginador a la página 1. 25 filas por página.

### Botones de mantenimiento

- **▶ Normalizar** ejecuta `normalize-statuses.mjs` —
  re-canonicaliza la ortografía de estados (`applied` → `Applied`,
  `interview` → `Interview`).
- **▶ Quitar duplicados** ejecuta `dedup-tracker.mjs` — elimina duplicados
  case-insensitive por `(empresa, rol)`.
- **▶ Merge** ejecuta `merge-tracker.mjs` — trae entradas pendientes
  de `batch/tracker-additions/*.tsv` (donde el flujo batch del padre
  deposita candidaturas enviadas vía el helper Apply). Deduplica y
  archiva los archivos procesados a `batch/tracker-additions/merged/`.
  Ver
  [batch-evaluate-offers](https://career-ops.org/docs/introduction/guides/batch-evaluate-offers)
  para el flujo batch upstream.

### Añadir filas

`POST /api/tracker` — body `{ company, role, score?, status?, url?,
reportSlug?, notes?, date? }`. Dedup por `(empresa, rol)`
case-insensitive. Desde el UI, la página Evaluate ofrece un botón
"Add to tracker" tras una puntuación exitosa.

### Importar el CSV de otro tracker (v1.262.0)

El botón **Importar CSV** de la barra de herramientas acepta el export CSV de otro tracker (Teal, Huntr, Simplify o una hoja de cálculo hecha a mano — alias de columnas para company/role/status/date/url, parseo RFC-4180) y previsualiza cada fila con su destino: importar, duplicada (misma URL de oferta) u omitir. Nada se registra hasta que confirmas. Una etapa que la app no reconoce no bloquea la fila — se registra como Evaluated con una nota. Las fechas se entienden en ISO, día-primero o con nombre de mes.

### "¿Sigue activa?" — comprueba si una oferta ATS sigue abierta

Cada fila del seguimiento que enlaza a una oferta alojada en un ATS (Greenhouse, Lever, Ashby, Workday o SmartRecruiters) obtiene un pequeño botón **¿Sigue activa?**. Al pulsarlo, la app pregunta al propio endpoint JSON público de ese ATS si la oferta sigue en pie: sin navegador, sin tokens de IA, sin guardar nada. Obtienes una de tres insignias:

- **Activa** — la oferta sigue listada.
- **Caducada** — el ATS devolvió un "ya no existe" definitivo (HTTP 404/410), así que el puesto se retiró.
- **Desconocido** — la comprobación no fue concluyente (la URL no es una oferta ATS reconocida, o la API tenía el ritmo limitado, agotó el tiempo o respondió de forma ambigua).

La comprobación es deliberadamente conservadora: solo dice **Caducada** ante un 404/410 rotundo, nunca por conjetura, así que nunca te apartará de un puesto que en realidad sigue abierto. La API pública de Lever se trata como no autoritativa (oculta algunas ofertas confidenciales), por lo que esas se resuelven como **Desconocido** en vez de Caducada.

### Registrar un resultado

Cuando una candidatura llega a su fin —conseguiste la oferta, aceptaste el puesto, te rechazaron o simplemente nunca respondieron— pulsa el botón **Resultado** en esa fila del seguimiento para registrarlo. Se abre un pequeño diálogo de vista previa y confirmación:

- **Elige qué pasó** — Rechazado, Oferta recibida, Contratado / aceptado, Oferta rechazada, Sin respuesta / ignorado, o Pasó a entrevista.
- **Nota (opcional)** — una línea breve para ti.
- **Vista previa** — la app muestra exactamente lo que hará (p. ej. *«Pondrá #12 Acme → Rechazado»*) y no escribe nada todavía.
- **Registrar resultado** — lo confirma.

Registrar hace tres cosas a la vez: añade el resultado a un diario de resultados de solo-anexado, archiva el CV y la carta de presentación que enviaste en la carpeta de resultados de esa candidatura, y sincroniza el **Estado** canónico de la fila — así un **Contratado** o **Rechazado** aparece en el seguimiento y en las estadísticas sin que edites la tabla a mano. Como las demás herramientas del seguimiento, permanece de solo lectura hasta que pulsas **Registrar resultado**, y necesita el proyecto padre career-ops junto a la app (el botón se oculta si ese proyecto no está).

---

## 12. Investigación (`#/deep`)

Genera un briefing estructurado de la empresa: snapshot, cultura de
ingeniería, news recientes, sentiment de Glassdoor, proceso de
entrevistas, palancas de negociación, tres preguntas inteligentes para
hacerle al reclutador.

### Input

Dos campos — nombre de empresa y (opcional) rol. La plantilla del
modo (`modes/deep.md`) es la que da forma a la estructura.

### Rutas de salida

Misma cadena de fallback que Evaluate:

1. **Anthropic live** (preferida) — `bundleProjectContext` inlinea
   cv + profile + `_shared.md` + `deep.md`. Output: 10–30 KB de
   markdown fundamentado guardado a
   `interview-prep/<company>-<role>.md`.
2. **Gemini live** — invocación de `gemini-eval.mjs`. Mismo target de
   guardado.
3. **Prompt manual** — la página te entrega un prompt listo para
   Claude Code (que tiene WebFetch + WebSearch y puede hacer
   research real).

### Tips

- Anthropic en `claude-sonnet-4-6` típicamente devuelve ~13 KB de
  texto útil en 1–3 minutos por llamada.
- El SDK de Anthropic no tiene web search built-in. Para roles donde
  necesitas news frescas + sentiment de Glassdoor, pega el prompt
  manual en Claude Code y deja que use su herramienta WebFetch.
- Las ejecuciones live se facturan; una llamada de deep-research con
  Sonnet 4.6 cuesta ≈ $0.30–0.50.

---

## 13. Prompts de modos (las siete páginas `/#/<mode>`)

**Tablero de cadencia (v1.117.0).** La página de seguimiento ahora abre con un **tablero de cadencia** determinista alimentado por el `followup-cadence.mjs` del padre: urgencia por candidatura (🔴 urgente / 🟠 atrasado / 🟡 en espera / 🔵 frío) con días al siguiente paso, más un botón **Sembrar fechas de seguimiento** que fija una primera fecha para cada fila Applied (`followup-seed.mjs --backfill`). Sin los scripts del padre, el tablero muestra un aviso honesto de "no disponible".

Siete generadores de prompts: ideas de **Proyecto**, planes de
**Formación**, emails de **Seguimiento**, evaluaciones **Lote**,
**Contacto** a reclutadores, one-pagers de **Preparación de entrevistas**, y
retrospectivas de **Patrones**. Cada uno envuelve una plantilla
`modes/<slug>.md` específica:

| Página | Slug | Propósito |
|---|---|---|
| `#/project` | `project` | Adaptar un proyecto del portfolio para un rol objetivo. |
| `#/training` | `training` | Análisis de skill-gap → currículum. |
| `#/followup` | `followup` | Borrador de email post-entrevista. |
| `#/batch` | `batch` | Prompt de evaluación batch multi-JD. |
| `#/contacto` | `contacto` | Mensaje de outreach a un reclutador / referido. |
| `#/interview-prep` | `interview-prep` | One-pager de prep para una ronda específica. |
| `#/patterns` | `patterns` | Análisis reflexivo "¿Qué patrones me hicieron exitoso?". |

### Forma compartida

Cada página tiene un pequeño formulario (los campos son específicos
del modo), un botón **{{t:deep.run}}** (manual), y — cuando hay
una clave Anthropic o Gemini presente — un botón **⚡ Ejecutar en vivo** que
asciende a primary.

Hacer clic en **{{t:deep.run}}** devuelve el prompt ensamblado con
tus valores del formulario JSON-stringificados en un bloque
`User-supplied context:`, seguido por la plantilla `modes/<slug>.md`
verbatim. Copia y pega en tu LLM de elección.

Hacer clic en **⚡ Ejecutar en vivo** envía el mismo prompt a Anthropic (o
Gemini), con `cv.md` + `profile.yml` + `_shared.md` inlineados vía
`bundleProjectContext`. El resultado se renderiza en la página, es
copiable, y descargable como `.md`.

Las siete páginas son una allowlist explícita — los modos que tienen
una ruta dedicada (`oferta` → Evaluate, `deep` → Deep research) y los
modos que el proyecto padre solo soporta dentro de Claude Code
(`apply`, `scan`, `pipeline`, `tracker`, `pdf`, `latex`, `ofertas`,
`auto-pipeline`) deliberadamente se quedan fuera de este UI.

---

## 14. Checklist de aplicación (`#/apply`)

Una vez que has decidido aplicar, esta página Apply helper genera una
checklist de envío para el paso de candidatura real. **NO**
auto-rellena formularios — ese flujo se queda en `/career-ops apply`
dentro de Claude Code, que usa Playwright en el proyecto padre.

### Modo checklist SPA (`#/apply`)

La checklist del SPA es para usuarios que prefieren rellenar el
formulario a mano sin invocar Playwright. Una página vacía no te deja
adivinando: muestra **Generar un checklist de solicitud** con un
ejemplo resuelto (`v2empty.apply.emptyTitle` /
`v2empty.apply.emptyBody`) y, si ya evaluaste la oferta, un atajo para
**elegir un informe evaluado** (`v2empty.apply.pickReport`) que arranca
el checklist desde los datos de ese informe. Cubre:

0. Ejecuta `/career-ops apply <url>` en Claude Code para leer el
   formulario vía Playwright (omite este paso si lo rellenas a mano).
1. Verifica que el posting siga vivo (`check-liveness.mjs`).
2. Confirma que el CV es el último (`cv-sync-check.mjs`, después PDF
   si la puntuación ≥ 4.0).
3. Adapta la cover letter / respuesta "Why us?" usando proof points
   STAR+R de `cv.md`.
4. Responde con honestidad las preguntas de EEO / sponsorship /
   start-date.
5. Guarda las respuestas rellenadas en
   `interview-prep/{company}-{role}.md` antes de enviar.
6. **NUNCA auto-enviar** — tú (el humano) haces clic en el botón
   final.
7. Tras enviar: añade una fila a `data/applications.md` (o escribe un
   TSV a `batch/tracker-additions/`).

### Rellenado manual vs asistido por Playwright

Dos rutas para el envío real:

- **Manual** — abre la página de careers en una pestaña normal del
  navegador, sigue la checklist SPA de arriba, copia/pega las
  respuestas. No se requiere Playwright. Úsalo cuando el formulario
  es corto o no tienes Chromium instalado.
- **Asistido por Playwright** — ejecuta `/career-ops apply <company>`
  en Claude Code (proyecto padre). Playwright abre su propio
  navegador, lee cada campo del formulario, devuelve respuestas
  numeradas en borrador. Tú aún haces clic en Submit. Úsalo cuando
  el formulario es largo, dinámico, o quieres el audit trail de qué
  preguntas tuvieron qué respuestas.

### Flujo CLI completo de apply ([apply-for-a-job](https://career-ops.org/docs/introduction/guides/apply-for-a-job))

**Prerrequisitos:**

1. Ejecuta `/career-ops pipeline` primero para que el JD tenga un
   reporte de evaluación bajo `reports/`. El comando apply depende de
   una evaluación existente; sin una, ejecuta el pipeline
   inicialmente.
2. Tener el reporte y el profile cargados.
3. **Recomendado:** Playwright instalado (`npx playwright install
   chromium` — ver Setup de Playwright abajo). Cae a WebFetch
   (preview de formulario solo texto, sin click-fill) cuando falta.

**Flujo numerado** (los 8 pasos canónicos):

1. **Ejecuta el comando** con el nombre de la empresa:

   ```
   /career-ops apply <company>
   ```

   Ejemplo: `/career-ops apply Anthropic`. Sin argumento, comparte un
   screenshot del formulario, el texto del formulario pegado, o la
   URL de la candidatura en el siguiente turno.

2. **Localiza el reporte.** El sistema encuentra la evaluación
   correspondiente en `reports/` (la creada por `/career-ops
   pipeline` o `#/evaluate` previamente).

3. **Abre el formulario.** Playwright lanza una ventana del navegador
   **automáticamente** — tú NO la abres.

4. **Lee los campos.** El sistema lee y parsea cada campo del
   formulario (label, type, required, options para los selects).

5. **Genera respuestas.** career-ops crea respuestas adaptadas para
   cada campo basadas en tu profile, proof points, y el rol.

6. **Devuelve lista numerada.** Recibes respuestas ordenadas para
   coincidir con el layout del formulario — campos simples (name,
   email) primero, campos de texto libre (cover letter, "Why us?")
   al final. Los items marcados apuntan a cosas que necesitan
   atención humana — salary anchor, detalles del currículum
   ausentes, preguntas opcionales.

7. **Rellenado manual.** Tú copias y pegas cada respuesta en el
   campo correspondiente. Este paso es manual, no automatizado.
   Revisas cada respuesta primero.

8. **El usuario envía.** Tú haces clic en Submit tú mismo. career-ops
   **nunca** hace clic en Submit. Confirma la finalización tipeando
   en el chat:

   ```
   Submitted.
   ```

**Actualizaciones automáticas al confirmar `Submitted.`:**

- El estado cambia `Evaluated → Applied` en `data/applications.md`.
- Las respuestas rellenadas persisten en la `## Application Answers` del reporte
  para referencia futura.

**Handoff al tracker:**

```
/career-ops tracker
```

Monitorea el estado de todo tu pipeline, independientemente de la
puntuación del rol.

### Batch evaluate ([batch-evaluate-offers](https://career-ops.org/docs/introduction/guides/batch-evaluate-offers))

Cuando tienes 10+ JDs para puntuar a la vez (el `#/evaluate` del SPA
uno-por-uno es impráctico para ese volumen), usa el batch runner
desde la CLI. La página `#/batch` te recibe con la misma honestidad: su
estado vacío muestra **Empieza con una lista de ofertas**
(`v2empty.batch.emptyTitle`) y un asistente **Pegar lista de URLs**
(`v2empty.batch.pasteList`) que levanta las URLs http(s) de tu
portapapeles directo al input (`v2empty.batch.pasteAdded`), así
desde el CLI.

**Archivo de entrada — `batch/batch-input.tsv`** (tab-separado):

| Columna | Propósito |
|---|---|
| `id` | Número secuencial único |
| `url` | Enlace completo del job posting |
| `source` | Plataforma de origen (LinkedIn, Greenhouse, etc.) |
| `notes` | Detalle contextual opcional |


Fila de ejemplo:

```
1<TAB>https://jobs.example.com/senior<TAB>LinkedIn<TAB>
```

**Flags de `./batch/batch-runner.sh`:**

- `--dry-run` — Previsualiza ofertas pendientes sin evaluación.
  Ejecuta esto siempre primero para validar el TSV.
- `--parallel N` — Ejecuta N workers simultáneamente (1, 2, o 3
  recomendados).
- `--min-score X.X` — Omite persistir ofertas que puntúen por debajo
  del umbral. Útil para quedarte solo con reportes de roles de alto
  fit.
- `--retry-failed` — Reprocesa solo las ofertas que dieron error en
  la ejecución anterior (fallos de red, rate limits).
- `--max-retries N` — Reintenta las ofertas fallidas hasta N veces
  (default: 2).
- `--model NAME` — Modelo Claude pasado a `claude -p --model` (career-ops 1.8.0, #504). Sin valor = el modelo por defecto de tu suscripción Claude Max. Usa uno más barato para lotes grandes, p. ej. `claude-sonnet-4-6`. En `#/config` → no; en `#/batch` aparece como el campo **Modelo** (web-ui 1.31.0).
- `--start-from N` — Omite los IDs de oferta por debajo de N (reanuda un lote parcialmente procesado). En `#/batch` aparece como el campo **Desde #** (web-ui 1.31.0).

**Secuencia estándar:**

1. **Edita** `batch/batch-input.tsv` — una fila por JD.

2. **Dry-run** (recomendado primero):

   ```bash
   ./batch/batch-runner.sh --dry-run
   ```

3. **Ejecuta** — secuencial o en paralelo:

   ```bash
   ./batch/batch-runner.sh                       # uno a uno
   ./batch/batch-runner.sh --parallel 2          # dos concurrentes
   ./batch/batch-runner.sh --parallel 3          # tres concurrentes
   ./batch/batch-runner.sh --parallel 2 --min-score 4.0  # solo persistir high-fit
   ```

4. **Reintentar fallos** (red / rate-limit):

   ```bash
   ./batch/batch-runner.sh --retry-failed --max-retries 3
   ```

5. **Los reportes** aterrizan en `reports/` como
   `{id}-{company}-{YYYY-MM-DD}.md`. Las filas resumen se añaden a
   `batch/tracker-additions/`.

6. **Merge al tracker:**

   ```bash
   node merge-tracker.mjs                 # aplica las batch additions
   node merge-tracker.mjs --dry-run       # previsualiza el merge
   ```

   El comando merge deduplica las entradas y archiva los archivos
   procesados a `batch/tracker-additions/merged/`.

El SPA expone los reportes resultantes en `#/reports` (paginados,
con pill de score coloreada) y las filas del tracker bajo `#/tracker`
— exactamente como si hubieras añadido cada uno a través de
`#/evaluate`. Combínalo con el botón de mantenimiento **▶ Merge** en
`#/tracker` si prefieres no bajar al CLI.

### Setup de Playwright ([set-up-playwright](https://career-ops.org/docs/introduction/guides/set-up-playwright))

Requerido para dos features de career-ops:

- **Form-fill** en `/career-ops apply` (paso 3 de arriba — Playwright
  abre el navegador, lee labels de campos, sugiere respuestas).
- **Generación de PDF** vía `/career-ops pdf` y el botón **📄 Generar PDF**
  del SPA en `#/cv` / `#/reports/:slug` /
  `#/evaluate` / `#/deep` / `#/interview-prep`.

**Fallback cuando falta Playwright:** el flujo apply cae a WebFetch
(preview de formulario solo texto, sin click-fill). La generación de
PDF simplemente da error.

**Setup principal (ejecutar desde la raíz del padre career-ops):**

```bash
# Instalar Chromium para Playwright
npm install
npx playwright install chromium

# Registrar el MCP de Playwright para que Claude Code pueda manejar formularios
claude mcp add playwright npx @playwright/mcp@latest

# Verificar los tres componentes (Chromium, lib de Playwright, MCP)
npm run doctor
```

**Registro MCP alternativo** — añadir a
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

**Notas de comportamiento:**

- **Headless por defecto.** Playwright opera silenciosamente. Para
  ver el navegador en acción, dile a Claude `open up with playwright
  the browser and fill out the entire form.`
- **Tres roles en un paquete** — la instalación npm de Playwright te
  da la librería de automatización del navegador, el motor de
  renderizado de PDF para `/career-ops pdf`, y (vía el MCP) el
  workflow de form-fill dentro de Claude Code.
- **Verifica antes de confiar en él** — `npm run doctor` confirma
  que los tres están operativos. La página Health del SPA expone un
  check `Playwright (parent node_modules)` que falla rápido si
  falta.

---

## 15. Preparación para entrevistas

Esta es la fase post-research, pre-interview. Tres artefactos en
esta app convergen:

1. **Archivos de deep-research guardados** bajo `interview-prep/`,
   uno por pareja company-role que ejecutaste. Navégalos desde la
   página **Investigación** o directamente vía `/api/interview-prep`.
2. **Modo Patterns** (`#/patterns`) — genera un prompt
   auto-reflexivo: "a través de mis últimas N entrevistas / ofertas
   / rechazos, ¿qué patrones se mantienen?" Útil cuando hayas
   acumulado 5+ filas en el tracker.
3. **Modo Interview-prep** (`#/interview-prep`) — pre-rellena un
   one-pager para una ronda upcoming específica (behavioral,
   technical, system design). El output va al mismo folder
   `interview-prep/`.

### Workflow recomendado

Para cada entrevista que tengas agendada:

1. **Re-ejecuta Deep** (o abre el archivo guardado) el día anterior.
2. **`#/interview-prep`** — genera un one-pager para la ronda
   específica. Pégalo en tus notas.
3. **Rondas de System design / coding** — abre `#/training` y pide
   un refresher de 30 minutos dirigido sobre el subsistema específico
   que el JD enfatiza.
4. **Rondas de compensación** — abre el archivo de deep-research,
   salta a "Negotiation leverage points." Lleva 2–3 datos específicos
   (banda de Glassdoor, funding reciente, oferta comparable en otra
   empresa).
5. **Rondas behavioral** — saca historias STAR+R de tu `cv.md` que
   aterrizan en la sección B del reporte de Evaluate original.

Tras la entrevista, inmediatamente:

1. Actualiza la fila del tracker: estado → `Responded` (después
   `Interview`, `Offer`, etc.).
2. Ejecuta `#/followup` para redactar el email de agradecimiento.
3. Si conseguiste inteligencia nueva (rango de compensación,
   composición del equipo, sorpresa del stack tecnológico), edita el
   `interview-prep/<company>-<role>.md` guardado con `## Post-round
   notes` así future-you lo tiene.

---

## 16. Activity log + Troubleshooting

### Activity log (`#/activity`)

Audit trail de cada request state-changing que llega al servidor.
Registra: adiciones al pipeline, escrituras al tracker, guardados de
CV, guardados de JD, ejecuciones de evaluate, ejecuciones de
deep-research, ejecuciones de scan, cambios de configuración,
ejecuciones de modos.

Los secretos (`ANTHROPIC_API_KEY`, `GEMINI_API_KEY`) se redactan al
entrar; nunca verás un valor real de clave en `data/activity.jsonl`.

Filtra por prefijo de acción (`pipeline.`, `cv.`, `evaluate`,
`scan.`, etc.). 25 filas por página; el servidor devuelve hasta los
500 eventos más recientes.

### Troubleshooting

| Síntoma | Causa probable | Solución |
|---|---|---|
| Página Health roja en `cv.md` | Primer arranque, el archivo aún no existe | `touch $CAREER_OPS_ROOT/cv.md` y después refresca. |
| Health roja en `Profile customized` | `candidate.full_name` aún dice `Jane Smith` | Edita `config/profile.yml`. |
| `hh.ru: HTTP 451` o `403` en el registro de escaneo | La IP de salida está fuera de Rusia, o hh.ru la marcó como VPN/centro de datos | Ejecuta desde una IP **residencial** rusa. No existe ninguna clave ni ajuste de User-Agent: el escáner envía un UA de navegador por su cuenta. |
| `gemini-eval.mjs: ERR_MODULE_NOT_FOUND` | Dependencias del proyecto padre no instaladas | `cd $CAREER_OPS_ROOT && npm install`. |
| Errores al Generate PDF | Playwright no instalado en el padre | `cd $CAREER_OPS_ROOT && npx playwright install chromium`. |
| `/career-ops apply` dice "no report found" | El pipeline nunca puntuó este JD | Ejecuta `/career-ops pipeline` (o `#/evaluate`) primero; ver prerrequisitos del §14. |
| `batch-runner.sh: no such file` | Ejecutando desde el directorio incorrecto | `cd $CAREER_OPS_ROOT` antes de invocar `./batch/batch-runner.sh`. |
| El servidor reporta `EADDRINUSE: 4317` | Instancia vieja aún corriendo | `pkill -f 'node server/index.mjs'` y reinicia. |
| Llamada LLM live cuelga > 2 min | Prompt enorme o Anthropic lento | Revisa el flag de Anthropic en `/api/health`; el servidor pone soft-cap a los prompts en 256 KB y devuelve 413. |
| Pipeline preview muestra `(unsafe redirect)` | El posting redirigió a una IP privada / loopback | Es un feature de seguridad (REVIEW-B1). El target de redirect se rechaza y la URL original se mantiene sin cambios. |
| El texto de una fila del tracker rompe la tabla | Pipe en el nombre de empresa pre-v1.9.1 | Actualiza a v1.9.1+ — los pipes se escapan end-to-end (BF-1). |
| `npm test` falla en clon fresco | Los tests asumen el layout del proyecto padre | Usa `CAREER_OPS_ROOT=$(mktemp -d)` y bootstrapea fixtures. |


Para diagnóstico más profundo: ejecuta **Ejecutar doctor** en la página
Health, copia el output, y busca el issue en el tracker en
<https://github.com/Fighter90/career-ops-ui/issues>.


---

## 17. Cómo añadir una nueva fuente de portal de empleo

career-ops-ui trata cada bolsa de empleo como un **adapter** — un único archivo bajo [`server/lib/sources/<slug>.mjs`](../../server/lib/sources/) que sabe cómo obtener y normalizar los resultados de una bolsa concreta. Actualmente el registro `server/lib/sources/` incluye **161** fuentes — **156 en inglés + 5 rusos**. El conjunto en inglés abarca los principales ATS (Greenhouse / Ashby / Lever / Workable / SmartRecruiters / Workday), agregadores de todo el board seleccionados por un `provider:` explícito (RemoteOK, Remotive, We Work Remotely, NoDesk, Get on Board, Amazon, …), y ATS por tenant autodetectados desde un host `careers_url` o una URL `api:` explícita (BambooHR, Personio, Recruitee, Teamtailor, Avature, SAP SuccessFactors, …). Los paneles de la plataforma **Deel** (`jobs.deel.com/<slug>` — el board multi-tenant donde publican Klarna y otros) se autodetectan desde la URL: añadir uno son dos líneas en portals.yml. **La lista completa nunca hace falta contarla a mano aquí — se autodescubre desde `server/lib/sources/` y se muestra en vivo en el desplegable Source de `#/scan`.** Consulta §5 para el YAML y `docs/portals-examples.md` para entradas listas para copiar y pegar.

> **v1.69.0 (P-14) — auto-descubrimiento drop-in.** Añadir una 12.ª fuente es ahora
> una **operación de soltar el archivo**. El registro
> ([`server/lib/sources/registry.mjs`](../../server/lib/sources/registry.mjs))
> ya no mantiene una lista a mano — al arrancar escanea esta carpeta
> (`readdirSync` + `import()` dinámico) y recoge el bloque `export const meta`
> de cada `*.mjs`. Escribe el adapter, declara su `meta`, y aparece
> inmediatamente en el escáner, en el desplegable de filtros de `#/scan` y en el
> dispatcher RU — **sin editar `registry.mjs`**. (Las fuentes RU siguen necesitando
> una línea en el `portals.yml` del proyecto padre; ver Paso 5.)

### Paso 1 — Escribe el adapter

Crea `server/lib/sources/<slug>.mjs`. Hay dos patrones según si la fuente
tiene API JSON o solo renderiza HTML:

**Fuente con API** (lo más limpio — úsalo cuando el sitio tenga un
endpoint de datos abierto):

```js
// server/lib/sources/example.mjs
const ENDPOINT = 'https://example.com/api/v1/vacancies';
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ...';

// v1.69.0 (P-14) — self-describing metadata. The registry auto-discovers
// this block at boot; THIS is what registers the source (see Step 2).
export const meta = {
  value: 'example',          // ← must equal job.source written below
  label: 'Example.com',      // ← shown in the #/scan filter dropdown
  region: 'ru',              // ← 'en' (ATS sweep) | 'ru' (regional dispatcher)
  configKey: 'example',      // ← RU only; the key used in portals.yml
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
    source: 'example',           // ← must match the registry `value` exactly
  };
}
```

**Fuente HTML-scrape** (cuando no hay API — ver
[`getmatch.mjs`](../../server/lib/sources/getmatch.mjs) y
[`geekjob.mjs`](../../server/lib/sources/geekjob.mjs) como ejemplos completos):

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

Todo adapter DEBE cumplir tres contratos:

- **Exportar un bloque `meta` válido** (ver Paso 2). Sin él, el registro
  omite el archivo en silencio (un `console.warn` al arrancar) y la fuente
  nunca aparece.
- **Aceptar `{ onlyRemote, fetchImpl, signal }` en `opts`.** `fetchImpl`
  es lo que hace los adapters testeables sin red; `signal` es necesario
  para propagar la desconexión del cliente (REVIEW-B3).
- **Devolver registros con la forma común** —
  `{ id, title, company, url, salary, location, isRemote, workplaceType,
  relocates, date, snippet, source }`, donde `source` coincide con el
  `meta.value`.

### Paso 2 — Declara el `meta` del adapter (auto-registro)

Este es el paso de registro completo. **No editas `registry.mjs`.**
Solo asegúrate de que el adapter exporta un bloque `meta` — el registro
lo auto-descubre al arrancar:

```js
// at the top of server/lib/sources/example.mjs
export const meta = {
  value: 'example',          // job.source value AND #/scan option.value
  label: 'Example.com',      // display label in the dropdown
  region: 'ru',              // 'en' | 'ru'
  configKey: 'example',      // RU only — key in portals.yml::russian_portals.sources
};
```

Cómo valida el descubrimiento (un archivo que incumpla cualquier regla se omite, con un
aviso `[sources/registry]`, para que una rama a medio migrar siga siendo diagnosticable):

- `value` — cadena no vacía. DEBE coincidir con `job.source` de tu adapter.
- `label` — cadena no vacía.
- `region` — exactamente `'en'` o `'ru'`; cualquier otro valor es rechazado.
- `configKey` — **obligatorio** para `region: 'ru'`, ignorado para `'en'`.

`region: 'en'` se une al barrido ATS (auto-descubre desde los patrones de URL de `tracked_companies`);
`region: 'ru'` se une al dispatcher regional. La API pública
(`SOURCES`, `SOURCES_BY_REGION`, `RU_CONFIG_KEYS`, `getRegionalSources`) se
reconstruye desde cada `meta` descubierto, ordenando primero `en` y luego `ru`,
alfabéticamente por label dentro de cada región — así el orden del desplegable permanece
estable para los usuarios.

### Paso 3 — Conecta al dispatcher (sólo RU)

Los adapters ATS EN se auto-descubren desde los patrones de URL de `tracked_companies` —
no hace falta ninguna conexión adicional. Para fuentes RU, abre
[`server/lib/ru-scanner.mjs`](../../server/lib/ru-scanner.mjs), localiza
la tabla `RU_DISPATCH` y añade una fila:

```js
import { searchExample } from './sources/example.mjs';
// …
const RU_DISPATCH = {
  // …existing…
  example: { label: 'example.com', search: searchExample },
};
```

El bucle del dispatcher llama a `entry.search(query, opts)` para cada clave
presente en `cfg.sources`. No se necesita ningún otro cambio de código.

### Paso 4 — Test (mockeado, jamás en vivo)

Crea un archivo bajo `tests/sources-<slug>.test.mjs`. La red real está
**prohibida** en los tests (contrato CI-isolation):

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

### Paso 5 — Activa en tu `portals.yml`

El `portals.yml` del proyecto padre es la config del usuario. Añade el
`configKey` de la nueva fuente al array:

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

Recarga `#/scan` en el navegador. El dropdown del filtro de fuente recoge
la nueva entrada automáticamente (única fuente de verdad vía
[`GET /api/scan/sources`](../../server/lib/routes/scan.mjs) →
[`registry.mjs`](../../server/lib/sources/registry.mjs)). El
botón 🌐 Buscar ahora incluye la nueva fuente en cada barrido regional.

### Adapters de referencia (úsalos como espejo para nuevas fuentes)

| Archivo del adapter | Tipo | Notas |
|---|---|---|
| [`hh.mjs`](../../server/lib/sources/hh.mjs) | JSON API | Adapter de API RU canónico; fallback de UA según geo. |
| [`trudvsem.mjs`](../../server/lib/sources/trudvsem.mjs) | JSON API | Open-data del gobierno ruso; sin barrera de IP. |
| [`habr.mjs`](../../server/lib/sources/habr.mjs) | HTML scrape | Tablón tech ruso; parser de tarjetas basado en regex. |
| [`getmatch.mjs`](../../server/lib/sources/getmatch.mjs) | HTML scrape | Parser defensivo, `[]` si falla el parseo. |
| [`geekjob.mjs`](../../server/lib/sources/geekjob.mjs) | HTML scrape | Mismo estilo defensivo que GetMatch. |
| [`greenhouse.mjs`](../../server/lib/sources/greenhouse.mjs) | JSON API | Adapter ATS EN canónico; usa el patrón de URL `tracked_companies`. |

### Pitfalls comunes

- **Olvidar la exportación `meta`.** Desde v1.69.0 el bloque `meta` es lo
  *único* que registra una fuente. Sin `meta` (o con uno mal formado) =
  el archivo se omite en silencio al arrancar con un único aviso
  `[sources/registry] <file> has no valid \`export const meta\` — skipped`,
  y la fuente nunca llega al desplegable. Revisa el log del servidor
  si un adapter recién creado no aparece.
- **Desajuste del campo `source`.** El string que escribe tu adapter DEBE
  coincidir exactamente con el `meta.value`. Si se desincronizan, el
  dropdown del filtro de `#/scan` mostrará la fuente pero al seleccionarla
  filtrará todas las filas (porque la comprobación de igualdad es `r.source === fs`).
- **Lanzar excepción al fallar el parseo.** Los scrapers HTML DEBEN devolver `[]` ante un
  200 sano sin tarjetas parseables. Lanzar excepción rompe el bucle del
  dispatcher multi-fuente — una estructura HTML mala mata todas las demás fuentes para
  la misma consulta.
- **Olvidar `fetchImpl` / `signal`.** Sin ellos, tu adapter
  no puede probarse en unit tests sin tocar la red real, y las desconexiones del
  cliente no se propagan (el fetch en background sigue vivo después de que el
  usuario cierra la pestaña).
- **Confiar en `tracked_companies` para RU.** Esa lista es sólo para fuentes
  ATS EN. Los adapters RU se autoabastecen desde
  `russian_portals.queries` — sin entradas por empresa.

---

## 18. Notificaciones (🔔 en la barra superior)

> v1.58.34 — cada toast en la esquina inferior derecha se captura en un diario in-memory (tope 50, se descartan los más viejos). Haz clic en 🔔 en la barra superior para abrir el drawer **Notificaciones** y releer lo que te perdiste. El diario es por pestaña y por sesión — cerrar la pestaña lo borra.

El drawer **solo se abre al hacer clic en la campana** (o Enter / Space con foco). Nunca aparece solo. El badge rojo cuenta entradas no vistas; abrir el drawer lo reinicia.

### Categorías

| Categoría | Cuándo dispara | Pista visual |
|---|---|---|
| **Éxito** | `Guardado`, `Copiado`, `Actualizado`, scan completo, CV importado, apply-checklist, perfil guardado | borde izquierdo verde; toast verde |
| **Error** | URL inválida, errores de API con sufijo `(MÉTODO /ruta · HTTP NNN)`, fallos de red, duplicados de pipeline-400, doctor/verify exit ≠ 0 | borde izquierdo rojo; toast rojo; postfix en `Detalles` (U-4) |
| **Info** | `Running doctor.mjs…`, `Refreshing…`, `Loading…`, progreso de scan | borde gris |


Cada entrada muestra hora local, mensaje humano y, si existe, el postfix técnico en monospace.

### Qué NO es una notificación

- Modal de resultado de Doctor / verify (es modal, no toast).
- Líneas SSE en `#/scan`/`#/auto` (van al cuerpo de la página).
- Estados de spinner sin toast.

### Teclado

- **Clic** o **Enter / Space** en la campana → abrir.
- **Esc**, **×**, o nuevo clic en la campana → cerrar; el foco vuelve a la campana.


## 19. Localizar la aplicación a tu idioma

La interfaz se distribuye en 18 idiomas (English, Español, Français, Português, 한국어, 日本語, Русский, 简体中文, 繁體中文, Polski, Dansk, العربية, Deutsch, Italiano, Türkçe, हिन्दी, தமிழ், Tiếng Việt). Cada etiqueta en pantalla proviene de un diccionario de traducciones, y puedes añadir o corregir un idioma sin tocar la lógica de la app.

**Dónde viven las traducciones.** Desde la v1.60.0 cada idioma es su propio archivo en `public/js/lib/locales/` — `i18n-dict.en.js`, `i18n-dict.es.js`, `i18n-dict.ru.js`, etc. — una lista simple de pares `'clave': 'texto'`. Un `i18n-dict.aliases.js` compartido permite que claves que deben leerse igual (una etiqueta del menú y el título de su página) apunten a una sola traducción. `i18n-dict.js` los ensambla al cargar; nunca lo edites.

**Corregir o añadir un texto.** Abre el archivo de tu idioma, busca la clave (p. ej. `'nav.scan'`) y edita el texto. Para añadir una etiqueta nueva, agrega la misma clave a **los 18** archivos de idioma con el valor traducido y úsala en la página con `t('tu.clave')`. Ejecuta `npm test` — falla si a algún idioma le falta la clave, así nada se publica a medio traducir.

**Añadir un idioma nuevo.** Copia `i18n-dict.en.js` a `i18n-dict.<código>.js`, traduce cada valor y registra el código en `i18n.js` (la lista de idiomas + autodetección del navegador), en el ensamblador `i18n-dict.js`, y añade una línea `<script>` en `index.html`. La lista completa — incluido el snapshot de tests y los archivos de ayuda / README — está en `docs/LOCALIZATION.md`.

**Bueno saberlo.** El selector de idioma está en el pie de la barra lateral; tu elección se recuerda por navegador. Los mensajes de diagnóstico del servidor permanecen en inglés a propósito (para que los logs sean consistentes) — solo se traduce la interfaz en pantalla.

Consulta **`docs/LOCALIZATION.md`** en el repositorio para la guía de localización completa, paso a paso.

## 20. Estadísticas por roles objetivo (`#/stats`)

La página **Analytics → Estadísticas por rol objetivo** convierte los escasos datos que tus escaneos ya recopilan en una radiografía del mercado para los roles que realmente estás buscando: número de vacantes y niveles salariales por país, además de una tendencia que puedes seguir en el tiempo. No se inventa nada: solo agrega lo que encontraron los escáneres, y es honesta sobre lo pequeña que es la muestra.

### De dónde salen los números

- Los **roles objetivo** se leen de tu Perfil (`config/profile.yml` → target roles), nunca están codificados a mano. Configúralos primero en `#/profile`; sin roles, la página muestra un aviso de "define tus roles objetivo" en lugar de gráficos vacíos.
- **Las ofertas** provienen de tu último escaneo (ejecuta uno primero en `#/scan`). La ubicación de cada empleo se asigna a un país (el mismo detector que el filtro de país del escáner) y su cadena salarial se analiza y normaliza a **USD** mediante una tabla de tipos de cambio aproximada.
- Todo se agrega **en tu navegador**: ningún dato sale de tu máquina, y lo único que la página llega a escribir es una instantánea que guardas explícitamente.

### Cómo leer los gráficos

- **Vacantes por país**: cuántas ofertas coincidentes hay en cada país. Usa los filtros de **Rol** y **País** en la parte superior para acotar a un solo rol objetivo o a un solo país.
- **Salario mediano por país (USD)**: el salario intermedio analizado por país. Solo se cuentan las ofertas con un salario interpretable; el tamaño de la muestra se muestra junto al gráfico, y los importes se convierten a tipos aproximados, así que léelo como *indicativo*, no exacto. Un `¥` a secas (ambiguo entre el yen japonés y el yuan chino) se descarta en lugar de adivinarse, para evitar una gran distorsión de FX.
- Cuando el escaneo actual no tiene salarios interpretables, el gráfico salarial lo indica en lugar de inventar cifras.

### Guardar instantáneas y seguir la tendencia

- Haz clic en **Guardar instantánea** para añadir el agregado actual a `data/role-stats.jsonl`. Cada instantánea recibe una marca de tiempo en el servidor; las instantáneas son lo único que escribe esta página y nunca tocan tu CV ni tu perfil.
- El gráfico de **tendencia** traza el número de vacantes a lo largo de tus instantáneas guardadas: guarda una periódicamente (por ejemplo, tras cada escaneo semanal) para observar cómo evoluciona con el tiempo el mercado para tus roles objetivo.

## 21. Tu documento de dos páginas — encaje candidato-mercado (`#/two-pager`)

Casi todo career-ops-ui pregunta "¿esta oferta encaja con mi CV?". El **documento de dos páginas** responde la otra mitad: "¿esta oferta encaja con lo que *yo realmente quiero*?". Está inspirado en el **"documento de dos páginas de Mnookin"** de *Never Search Alone* — una declaración breve, en primera persona, de lo que te da energía, lo que exiges y lo que no aceptarás. Ábrelo desde **Configuración → Documento de dos páginas 🎯**.

**Autorrelleno con IA + exportación (v1.100).** El "✨ asistente de relleno IA" ahora rellena todos los campos en vivo desde tu CV (revisa y guarda); **👁 Vista previa y exportar** renderiza el two-pager y lo exporta a Markdown, PDF o DOCX.

### Lo que rellenas

- **Quién soy** — unas pocas frases en primera persona sobre tu trayectoria y el tipo de rol en el que rindes mejor.
- **Entorno objetivo** — el tamaño, la etapa y la cultura de empresa que buscas.
- Cinco listas de chips — escribe y pulsa **Enter** (o coma) para añadir cada elemento, haz clic en **×** para quitarlo:
  - **Lo que me encanta** — energizantes (remoto, autonomía, greenfield, mentoría…).
  - **Imprescindibles** — requisitos duros (un salario mínimo, un país, un stack…).
  - **Lo que odio** — desgastantes (guardias, reuniones interminables, solo legacy…).
  - **Factores excluyentes** — noes absolutos (solo presencial, sin patrocinio de visado, por debajo de una cifra…).
  - **Innegociables** — límites (ubicación, remoto, salario mínimo…).

Haz clic en **Guardar documento de dos páginas** para conservarlo. Se escribe en la **capa de usuario de tu proyecto padre career-ops** en `config/two-pager.yml`, así que — como tu CV y tu perfil — **nunca** se sobrescribe cuando actualizas el sistema.

### El asistente de relleno con IA

¿No sabes cómo formularlo? Haz clic en **✨ Asistente de relleno con IA**. Construye un prompt listo para ejecutar (el formato Mnookin, con tu CV y tu perfil incrustados) y lo muestra en un diálogo. Ejecuta ese prompt en cualquier LLM y luego pega los campos YAML resultantes de vuelta en el formulario. El asistente solo usa **tu propio** CV y perfil — nunca inventa datos sobre ti, y no se hace ninguna llamada a API en vivo desde este botón.

### La puntuación de encaje con lo que quieres

Una vez que hayas guardado un documento de dos páginas, cada oferta en **`#/scan`** gana una pequeña insignia **`◎ N`** (0–100). Compara el **tipo de trabajo** (remoto/híbrido/presencial), el **país**, el **salario mínimo** y la **reubicación** de cada oferta con tu documento de dos páginas — una insignia verde significa buen encaje, roja significa que se activó un factor excluyente. Pasa el cursor por encima para ver los detalles (✓ lo que coincidió, ✗ qué factor excluyente se violó).

Es deliberadamente honesta: cuando una oferta no da **ninguna señal comparable** (por ejemplo, si tus preferencias son todas texto libre que una fila de escaneo no puede confirmar), **no se muestra ninguna insignia en absoluto** — el sistema nunca inventa un número. La violación de un **factor excluyente** duro pesa más que un **odio** blando hacia lo mismo. Más allá de la insignia, tu documento de dos páginas guardado se incrusta en cada **evaluación** con LLM, así que tus preferencias declaradas moldean también el veredicto escrito, no solo el encaje CV-vs-oferta.

## 22. Entrevista simulada (`#/mock-interview`)

Leer la preparación de entrevistas es una cosa; *decir las respuestas en voz alta* es otra. La página **Entrevista simulada** (ábrela desde **Preparación de entrevistas → Entrevista simulada 🎤** en la barra lateral) ejecuta un ensayo turno a turno contra un puesto concreto, apoyado en tu propio CV, perfil, documento de dos páginas y banco de historias. No es una lista de preguntas enlatadas — el entrevistador reacciona a lo que realmente dices.

### Iniciar una sesión

- Introduce un **puesto objetivo** (y opcionalmente una **empresa**). Pega también la **descripción del puesto** si la tienes — las preguntas se vuelven notablemente más afiladas.
- Haz clic en **Iniciar entrevista**. El entrevistador abre con una pregunta enfocada, adaptada al puesto y a tu trayectoria.
- Escribe tu respuesta y haz clic en **Enviar respuesta**. Repite todo lo que quieras — es una conversación, no un cuestionario fijo.

### Qué te da cada turno

Después de cada respuesta, el entrevistador responde con tres partes:

- **Comentarios** — qué funcionó (fortalezas) y qué faltó, planteado en términos **STAR+R** (Situación, Tarea, Acción, Resultado, Reflexión). Nombra la dimensión concreta que te saltaste.
- **Puntuación** — un rápido `N/5` con una justificación de una línea, para que puedas sentir el progreso a lo largo de una sesión.
- **Siguiente pregunta** — un seguimiento que sondea deliberadamente la parte más débil de tu última respuesta.

Todo se apoya en tus materiales reales: `cv.md`, `config/profile.yml`, `config/two-pager.yml` y tu banco de historias STAR+R (`interview-prep/story-bank.md`) se incrustan todos en el prompt. El entrevistador presionará sobre lagunas genuinas pero nunca inventa experiencia que no tienes. Si no hay ninguna clave de LLM configurada, la página te entrega un prompt listo para ejecutar y pegar en cualquier asistente — el mismo recurso honesto que se usa en otras partes de la app.

### Guardar y revisitar sesiones

Haz clic en **Guardar transcripción** para conservar un ensayo terminado. Se escribe en la capa de usuario de tu proyecto padre en `interview-prep/mock-{company}-{role}-{date}.md`, de modo que vive junto a tus demás notas de preparación de entrevistas y nunca se sobrescribe con las actualizaciones del sistema. La lista de **Sesiones guardadas** al final de la página te permite reabrir cualquier transcripción o eliminarla. Usa **Nueva entrevista** para empezar de cero con un puesto diferente.

## 23. Networking e investigación profunda de empresas (`#/networking`)

Postular por la puerta principal es solo la mitad del juego — la otra mitad es *conocer a alguien*, o al menos saber a quién contactar y qué decir. La página **Networking** (ábrela desde **Investigación profunda → Networking 🤝** en la barra lateral) convierte una empresa en un plan concreto para conseguir una entrevista, apoyado en tu propio CV, tu perfil y tu two-pager.

### Construir un plan

- Introduce una **empresa** (obligatorio) y, opcionalmente, un **puesto** y la **descripción del puesto**. La descripción afina los ganchos de "por qué encajo".
- Haz clic en **Construir plan**. Con una clave de LLM se ejecuta en vivo y renderiza el plan en línea; sin clave te entrega un prompt listo para pegar en cualquier asistente (el mismo fallback honesto que se usa en toda la app — no se inventa nada).

### Qué contiene el plan

El plan vuelve en cuatro secciones:

- **Dossier de la empresa** — un resumen compacto de lo que hace la empresa, señales recientes que vale la pena citar, y dos o tres ganchos de "por qué encajo" extraídos de tu trayectoria real.
- **A quién contactar** — de tres a cinco perfiles objetivo (el responsable de contratación del equipo, un reclutador interno, un ingeniero senior del equipo, un contacto cercano o de exalumnos) con una **cadena de búsqueda de LinkedIn** concreta para encontrar a cada uno. Nunca inventa nombres reales — te dice cómo encontrar a las personas adecuadas.
- **Vía de presentación más cercana** — la ruta cálida de entrada más realista para *tu* trayectoria: un empleador, universidad o comunidad en común; un contacto de segundo grado; o un mensaje en frío de alta señal cuando esa sea genuinamente la mejor opción.
- **Borradores de contacto** — mensajes cortos y específicos (de tres a cinco frases, sin relleno) para tus perfiles principales, apoyados en tus puntos de prueba reales para que no suenen genéricos.

### Guardar y revisar planes

Haz clic en **Guardar plan** para conservar uno. Se escribe en la capa de usuario de tu proyecto padre en `networking/net-{company}-{role}-{date}.md` — tu propio archivo, nunca sobrescrito por las actualizaciones del sistema. La lista de **Planes guardados** al final de la página te permite reabrir o eliminar cualquier plan. Como los borradores y los perfiles se apoyan únicamente en tus materiales reales, trátalos como un primer borrador sólido para personalizar — no como un guion para enviar a ciegas.

## 24. CV Studio (`#/cv-studio`)

**Añadir al CV (v1.117.0).** Una nueva tarjeta convierte un proyecto, publicación o página de portafolio (URL o texto pegado) en viñetas listas para ATS basadas SOLO en esa fuente — métricas, empleadores o fechas ausentes se omiten, nunca se inventan. Tú revisas las sugerencias y pegas las aceptadas en el editor de CV; nada se escribe automáticamente y las URL pasan por el mismo validador anti-SSRF que el pipeline.

La página `#/cv` es donde *escribes* tu CV; **CV Studio** (ábrelo desde **Setup → CV Studio 🎨** en la barra lateral) es donde lo *afinas*. Le ofrece a tu `cv.md` tres herramientas honestas, dos de las cuales nunca salen de tu navegador.

**Adaptar a un empleo (v1.101).** Pega una descripción de empleo y CV Studio produce un CV adaptado más una carta de presentación, pasados por una verificación tipo reclutador (los errores bloquean, las advertencias aconsejan), basado solo en tus materiales.

### Diagnóstico del CV

En el momento en que abres la página, puntúa tu CV sobre 100 y enumera los hallazgos por comprobación, cada uno con una breve explicación para que seas *tú* quien decida qué cambiar (nunca reescribe en silencio):

- **Longitud** — ¿está el CV en un rango saludable de una a dos páginas?
- **Impacto cuantificado** — ¿qué proporción de tus viñetas incluye un número o métrica real? Los reclutadores los buscan de un vistazo.
- **Verbos de acción fuertes** — marca frases débiles como «responsable de» o «ayudé a».
- **Palabras de moda** — marca clichés vacíos («orientado a resultados», «jugador de equipo»).
- **Secciones esenciales** — comprueba que estén Resumen, Experiencia, Educación y Habilidades.
- **Datos de contacto** — se asegura de que haya un correo electrónico.

Esto se ejecuta por completo en tu navegador sin ningún LLM: los números son deterministas y nada se inventa.

### Máscara de privacidad

Antes de compartir tu CV como muestra de escritura o captura de pantalla, la **Máscara de privacidad** oculta los datos de identificación personal: correo electrónico, teléfono, enlaces/identificadores y dirección postal, además de tu **nombre → iniciales** si lo activas y lo introduces. Activa o desactiva cada categoría, copia la versión enmascarada y compártela con seguridad. Todo ocurre íntegramente en el navegador, informa exactamente de cuántos elementos ocultó y nunca almacena ni transmite el original.

### Hazlo humano (coincidencia de voz)

Pega una frase o un párrafo rígido —ese tipo de redacción genérica de IA que suena a plantilla— y **Hazlo humano** lo reescribe con *tu* voz. La reescritura se fundamenta en el servidor en tu `voice-dna.md` (cómo se lee tu escritura) y en tus `writing-samples/` (tu prosa real). La regla estricta: puede reordenar, condensar y reajustar la voz, pero **nunca** introducirá un hecho, métrica o logro que no esté ya en el texto que pegaste. Con una clave de LLM lo reescribe en vivo; sin clave te entrega un prompt listo para pegar en cualquier asistente. Luego edita tu CV en la página `#/cv` como de costumbre: CV Studio sugiere, tú decides.

### Comprobación de frases hechas (v1.262.0)

La tarjeta **Comprobación de frases hechas** analiza cualquier texto pegado en busca de 27 frases hechas de currículum ("passionate about", "proven track record", "leveraged", "spearheaded"…) y resalta las coincidencias exactas. Un guion entre años — `2022–2024` — es un rango de fechas, no un cliché, pero `20–30%` sí se marca como cliché. Es de solo lectura: no escribe nada en ningún sitio. El checklist de **Adaptar a un empleo** cuenta las frases hechas como su sexto invariante.

### Pista "¿Reutilizar un CV anterior?"

Cuando eliges una descripción de puesto guardada en CV Studio, una pista atenuada de una línea te dice si ya has adaptado un CV para un puesto similar. La app compara la descripción seleccionada con tus otras descripciones guardadas (una puntuación determinista de solapamiento de palabras más una comprobación de seniority: sin IA, sin guardar nada) y muestra la mejor coincidencia como uno de tres veredictos:

- **reutilizar** — muy similar a una descripción guardada; probablemente puedas reutilizar ese CV tal cual.
- **reutilizar con ediciones** — similar; reutiliza ese CV pero retócalo.
- **regenerar** — no hay ninguna descripción guardada parecida, así que adapta un CV nuevo.

La pista aparece automáticamente en cuanto tienes al menos dos descripciones guardadas, y se actualiza al cambiar la descripción seleccionada. Es solo un empujón: nunca cambia tu CV ni tus descripciones.

## 25. Memoria (`#/memory`)

Todas las demás páginas empiezan de cero cada vez. **Memoria** (ábrela desde **Configuración → Memoria 🧠** en la barra lateral) es el único lugar donde le dices algo al asistente *una sola vez* y queda fijado. Contiene una nota breve y editable del tipo "recuerda esto sobre mí" que se inyecta en **cada** petición a la IA.

### Para qué sirve

Úsala para preferencias duraderas y estilo de trabajo, por ejemplo:

- Los tipos de puestos y empresas que te interesan (y los que nunca quieres ver).
- Cómo te gusta que se redacten las respuestas — escuetas o detalladas, tono senior, sin relleno.
- Restricciones firmes que vale la pena repetir — solo remoto, un salario mínimo, sin guardias.

Limítala a preferencias y orientación. **No** es el lugar para hechos sobre tu experiencia — tus habilidades, empleadores y logros viven en tu CV, tu perfil y tu resumen de dos páginas, que siguen siendo las únicas fuentes de cualquier cosa que aparezca en tus CV y cartas de presentación. La nota de memoria moldea *cómo* trabaja el asistente contigo, nunca *qué* afirma sobre ti.

### Cómo llega a todo

Cuando haces clic en **Guardar memoria**, la nota se escribe en la capa de usuario de tu proyecto padre, en `config/memory.md`, y se incorpora al contexto compartido del proyecto. Eso significa que viaja automáticamente con **cada** petición a la IA — evaluaciones, entrevistas simuladas, planes de networking, reescrituras en CV Studio — y a través de **cada** proveedor que hayas configurado. Escríbela una vez; no tienes que repetirte en cada página. Como tus demás archivos de la capa de usuario, nunca se sobrescribe cuando actualizas el sistema, y solo sale de tu máquina dentro de los prompts al LLM que decidas ejecutar.

### Sugerir a partir de tus datos

¿No sabes qué escribir? **✨ Sugerir a partir de mis datos** lee tu seguimiento de candidaturas y redacta un conjunto de puntos de comportamiento — los patrones de lo que persigues, aceptas y rechazas. Ejecuta el prompt que te da en cualquier LLM, revisa las sugerencias y pega una versión editada en la nota. Solo extrae de tu propio seguimiento y nunca inventa hechos; siempre revisas antes de que se guarde nada.

## 26. Estadísticas (`#/stats`)

**Pestaña de patrones de rechazo (v1.117.0).** Una cuarta pestaña ejecuta el `analyze-patterns.mjs` del padre (solo lectura) y muestra la mezcla de resultados, recomendaciones accionables y la tasa de avance por proveedor ATS (la señal de "monocultivo algorítmico" — Bommasani et al., FAccT 2026). Los proveedores bajo la muestra mínima llevan asterisco; sin el proyecto padre la pestaña lo indica honestamente.

La página **Estadísticas** reúne tres vistas en una sola sección: un informe de mercado generado por IA, analíticas de tu propio pipeline y la tendencia de vacantes para tus roles objetivo a partir de tus escaneos. Cambia entre ellas con las pestañas de la parte superior.

### Informe de mercado

La pestaña **Informe de mercado** le pide al modelo un análisis salarial y de mercado laboral de *tus* roles objetivo — lee tu CV y tu perfil para saber qué roles y seniority cubrir. Escribe una **Región / mercado** (por ejemplo `Russia`, `EU-remote`, `US` o `Germany`), elige una **Moneda** y haz clic en **Generar informe de mercado**. Obtienes un informe estructurado con un resumen ejecutivo, salario por nivel (mediana más P10/P25/P75/P92), principales empleadores, una tabla de habilidades demandadas, frecuencia de beneficios, el reparto oficina/híbrido/remoto, tendencias de 12–24 meses incluido el impacto de la IA, y orientación de negociación. Cada cifra es una **estimación orientativa del conocimiento de entrenamiento del modelo** — no son datos scrapeados ni en vivo — y el informe lo indica; trata los números como rangos, no como cotizaciones. Sin una clave de API configurada obtienes un prompt para copiar y pegar en lugar de un informe fabricado. Usa **Descargar .md**, **Guardar como PDF** o **Copiar** para sacar el informe de la app.

### Mi pipeline

La pestaña **Mi pipeline** grafica tu propio tracker de candidaturas — nada externo. Muestra cuántos roles has seguido, tu distribución de puntuaciones, el embudo de estados, tus principales empresas y roles, las candidaturas a lo largo del tiempo y las tasas de conversión (qué proporción de candidaturas alcanza Applied, Responded, Interview y Offer). Es el espejo honesto de tu búsqueda: solo refleja lo que ya está en `data/applications.md`.

### Tendencia de roles objetivo

La pestaña **Tendencia de roles objetivo** es la vista original: recuento de vacantes y salario mediano por país para tus roles objetivo, agregados a partir de tu último escaneo, con un selector de moneda y un resumen de **Vacantes por rol objetivo**. **Guardar snapshot** registra el agregado actual para que puedas observar cómo se mueven los recuentos de vacantes con el tiempo, y la línea de tendencia relee esos snapshots. Los datos escasos son esperables y se etiquetan como indicativos — nunca se rellenan con números inventados.

### Estadísticas detalladas (v1.269.0)

La pestaña **{{t:statsd.tab}}** convierte cada aplicación y cada vacante escaneada en un conjunto de datos filtrable — salarios en la moneda que elijas, cuatro gráficos y una tabla ordenable con enlaces profundos a `#/reports`.

- **{{t:statsd.currency}}** — conversión USD→EUR/RUB/GBP/CNY a tipos aproximados documentados; todas las cifras, ejes y columnas la siguen (una moneda desconocida cae a USD en vez de adivinar).

- **{{t:statsd.period}}** — último mes / último trimestre / último año / todo el tiempo. Las entradas sin fecha utilizable quedan fuera de los períodos acotados (honesto, no adivinado) y solo cuentan en «todo el tiempo».

- **{{t:statsd.search}}** y chips de facetas — búsqueda por subcadena de empresa y rol, más chips **{{t:statsd.facet.country}}** / **{{t:statsd.facet.status}}** / **{{t:statsd.facet.source}}** con contadores en vivo. Los chips se combinan: dentro de un grupo basta uno, entre grupos deben coincidir todos; **{{t:statsd.reset}}** lo borra todo.

- **Cuatro gráficos** — {{t:statsd.chart.salary}} (mínimo / mediana / máximo por país), {{t:statsd.chart.funnel}}, {{t:statsd.chart.monthly}} y {{t:statsd.chart.companies}}.

- **Profundizar** — una tabla ordenable por vacante bajo tarjetas KPI (entradas, entradas con salario analizado, países, empresas); la celda de empresa es un enlace real a `#/reports/{slug}` cuando la fila tiene informe.

La moneda de visualización y el período persisten entre recargas (`career-ops-ui:statsCurrency` / `career-ops-ui:statsPeriod` en localStorage).

### Histórico y compensación

La pestaña **Histórico** (v1.118.0) retransmite, en solo lectura, dos scripts del padre de cero tokens: `stats.mjs` — el resumen histórico de tu tracker, las tasas del embudo acumulado (respuesta / entrevista / oferta), los totales del escáner y la cobertura de portales — y `salary-gap.mjs` — compensación deseada vs anunciada vs real por candidatura, consolidada desde los Machine Summary de los informes y `data/salary-observations.tsv`. Las muestras pequeñas se marcan como orientativas; sin el proyecto padre la pestaña muestra una nota honesta.

### Registro de autoevaluación de skills (`#/assessments`)

`#/assessments` es un registro sencillo de las evaluaciones de skills que haces: una prueba de código en la plataforma de una empresa, un ejercicio para casa, un test de certificación. Registra un evento — la **empresa**, la **plataforma**, la **skill**, un **umbral %** de aprobado opcional y tu **puntuación %**, más una nota de texto libre — y se anexa, una fila por evento, a `data/assessments.tsv` en el proyecto padre. La página también lista todo lo que has registrado y lo agrega por plataforma para que veas cómo evolucionas. Es una escritura explícita que tú activas; cuando el proyecto padre no está presente, la página muestra una línea atenuada de "no disponible".

## 27. Plan de carrera (`#/career-plan`)

La página **Plan de carrera** convierte tu CV y tu perfil en un plan de desarrollo concreto y personalizado — del tipo que construirías con un coach de carrera, pero generado a partir de tus propios materiales y tuyo para editar.

### Generar un plan

Elige un **Horizonte** (6, 12 o 24 meses), escribe opcionalmente un **Enfoque** (por ejemplo «pasar a un puesto de gestión», «trabajar en remoto» o «cambiarme a Go») y haz clic en **Generar plan**. El modelo lee tu CV, tu perfil, tu two-pager y tu nota de memoria (a través del contexto de proyecto compartido) y redacta un plan estructurado: una instantánea honesta de tu punto de partida, un DAFO de fortalezas y áreas de crecimiento, objetivos expresados como SMART / OKR / WOOP, trayectorias profesionales alternativas con sus contrapartidas, un plan de habilidades técnicas y blandas, una hoja de ruta mes a mes para el horizonte que elijas, cómo hacer seguimiento del progreso, los escollos probables y las acciones de apoyo. Cada recomendación se fundamenta en lo que tus materiales muestran realmente — planifica hacia adelante, nunca inventa hechos sobre tu historial. Si no hay ninguna clave de API configurada, obtienes en su lugar un prompt para copiar y pegar.

### Editar y guardar

El plan aparece en un área de texto editable — ajusta lo que quieras y luego haz clic en **Guardar plan**. Se escribe en la capa de usuario de tu proyecto padre, en `config/career-plan.md`, de modo que sobrevive a las actualizaciones del sistema y solo se envía dentro de los prompts del LLM que decidas ejecutar. **Vista previa** renderiza tu Markdown para que puedas leerlo con formato antes de guardar.

### Exportar

Usa **Descargar .md**, **Guardar como PDF** o **Copiar** para sacar el plan de la aplicación — los mismos controles de exportación que se usan en todos los informes de IA de la app. El PDF pasa por el generador de PDF en línea existente; el Markdown es una descarga directa.

### Tablero de tareas profesionales

**{{t:nav.tasks}}** (`#/tasks`, en el grupo de navegación **Crecimiento**) es un kanban personal para tu propio trabajo profesional — preparación de entrevistas, planes de aprendizaje, seguimientos de contactos — separado del tracker de aplicaciones, que sigue evaluando ofertas. El tablero tiene tres columnas — **{{t:tasks.col.backlog}}**, **{{t:tasks.col.inProgress}}** y **{{t:tasks.col.done}}**, cada una con un contador en vivo — y arrastrar una tarjeta entre ellas *es* el cambio de estado: el movimiento se guarda de inmediato con una única llamada canónica a la API y, si el guardado falla, la tarjeta vuelve a su columna con un aviso honesto. El recorrido de teclado lo replica — **←** / **→** mueven la tarjeta enfocada, **Entrar** abre el diálogo de detalles — y por debajo de 900 px un selector de estado por tarjeta hace lo mismo sin arrastrar.

Crea una tarea con el botón **{{t:tasks.add}}** de la columna donde pertenezca. El diálogo de detalles contiene **{{t:tasks.field.title}}**, **{{t:tasks.field.notes}}** de texto libre, una **{{t:tasks.field.priority}}** de tres niveles (alta / normal / baja) y hasta ocho **{{t:tasks.field.tags}}** separadas por comas; guarda con **{{t:tasks.save}}** o elimina tras una confirmación con **{{t:tasks.delete}}**. Todo persiste en `data/career-tasks.json` en la carpeta de datos de tu proyecto padre — local primero, sin nube.

- **Dónde** — `#/tasks`, la entrada **{{t:nav.tasks}}** bajo Crecimiento.
- **Mover** — arrastrar entre las tres columnas (o **←** / **→** con la tarjeta enfocada) = un cambio de estado canónico, optimista y con reversión.
- **Crear / editar** — **{{t:tasks.add}}** por columna; detalles: título, notas, prioridad, etiquetas (≤ 8, separadas por comas); **{{t:tasks.delete}}** pide confirmación primero.
- **Almacenamiento** — `data/career-tasks.json` (capa de usuario, sobrevive a las actualizaciones).

## 28. Orientación profesional (`#/orientation`)

La página de **Orientación profesional** responde a la pregunta «¿qué direcciones encajan realmente conmigo?» — el tipo de lectura que obtendrías de un test vocacional, pero inferida a partir de tu propio CV y perfil en lugar de un cuestionario.

### Qué produce

Haz clic en **Generar perfil** y el modelo lee tu CV, tu perfil, tu two-pager y tu nota de memoria y redacta un perfil de orientación profesional: tus **vectores de carrera con mejor ajuste** (cuáles de los ocho arquetipos — Funcionalista, Administrador, Comunicador, Especialista, Analista, Innovador, Gestor, Emprendedor — encajan mejor, con evidencia de tu CV), una **inclinación de tipo profesional**, un conjunto de **roles recomendados**, tus **fortalezas profesionales** ligadas a lo que muestra el CV, **tendencias de estilo de trabajo** («cómo se lee tu CV» en unos pocos ejes) y **recomendaciones de desarrollo** para ampliar tu ajuste.

### Cómo se genera

Es una **reflexión de IA sobre cómo se lee tu CV — no un test psicométrico.** El prompt se fundamenta por completo en tus propios materiales: no inventa logros y nunca informa puntuaciones numéricas de test como si fueran medidas. Sin ninguna clave de API configurada obtienes un prompt para copiar y pegar y ejecutar en cualquier LLM en lugar de un perfil en vivo. No se escribe nada en el disco — el perfil se genera de nuevo cada vez.

### Exportar

Usa **Descargar .md**, **Guardar como PDF** o **Copiar** para conservar el perfil — los mismos controles de exportación que se usan en los informes de IA de la app. El PDF pasa por el generador de PDF en línea existente; el Markdown es una descarga directa.

## 29. El manifiesto de CareerOps

career-ops — el proyecto padre al que esta app pone una interfaz — es la primera implementación de referencia de [el Manifiesto de CareerOps](https://career-ops.org/manifesto) (padre v1.20.0). El manifiesto nombra la práctica para la que existe todo este conjunto de herramientas: llevar una búsqueda de empleo como los ingenieros llevan la producción — con evidencia, con disciplina y con herramientas del lado del candidato en la mesa.

### Qué dice

Seis principios — «postula mejor a menos ofertas», «señal sobre volumen», «evidencia sobre palabras clave», «decide un humano», «local-first», «dignidad en ambos lados de la mesa» — más una declaración de derechos del candidato para la era de la contratación mediada por IA: eres invisible por defecto, nadie te propone sin tu sí, tu sí es humano y no puede delegarse a un agente, nunca pagas, tus datos son tuyos. La app sigue estas reglas por diseño: nunca se envía nada automáticamente, todo se ejecuta en local, y cada afirmación en un CV generado remite a tus propios materiales.

### Leerlo y firmarlo

El enlace en el pie de la barra lateral abre la página del manifiesto. También puedes leer `MANIFESTO.md` en el proyecto padre, o ejecutar allí `npm run manifesto` para abrir la página de firma. Firmar es opcional y lleva diez segundos — tu firma se convierte en un commit público en el registro `SIGNATURES.md` del repositorio padre. Nada en la app depende de si firmas o no.

**Cómo está construida esta app.** El manifiesto trata de cómo llevar una
búsqueda de empleo; el software que la presenta está construido con agentes
de código, y esa práctica tiene su propio catálogo: [Agentic Coding Design Patterns](https://mokevnin.github.io/agentic-coding-design-patterns/en/)
de Kirill Mokevnin ([edición en ruso](https://mokevnin.github.io/agentic-coding-design-patterns/ru/)).
career-ops-ui lo sigue de forma deliberada — barreras ejecutables en un hook
de pre-commit versionado, workflows empaquetados como skills, fan-outs
paralelos aislados, un diccionario de dominio, ADRs, un log de progreso y
workflow evals. Lo que realmente está implementado, y lo que no, se audita en
la página *Agentic Practices* de la wiki del proyecto.

## 30. Hermes & Telegram

**Hermes de Nous Research** es un agente autónomo abierto — llamada de herramientas, skills y más de 20 canales de mensajería, Telegram entre ellos. **Desde v1.151.0, Hermes es un proveedor de LLM conectado:** ejecuta su API Server compatible con OpenAI (`hermes gateway`), define `HERMES_API_KEY` en **Ajustes de la app** y career-ops-ui ejecuta sus evaluaciones en vivo a través de tu Hermes local. Esta sección también cubre ejecutar la app en un servidor en la nube y puentear sus eventos a Telegram mediante Hermes — esas dos partes son guía para operadores, no funciones de la app. La guía completa está en `docs/integrations/HERMES.md`, y la skill `hermes-bridge` recorre los pasos.

### Qué es Hermes

Hermes es un runtime de agente que se conecta a tus propios proveedores de LLM — y además expone un **API Server compatible con OpenAI**: `hermes gateway` sirve `POST /v1/chat/completions` en `http://127.0.0.1:8642/v1` con una clave Bearer (su `API_SERVER_KEY`). Por eso career-ops-ui lo trata como un proveedor más (la vía «Shape A» de la guía): la app hace POST a ese endpoint local igual que para OpenAI o Qwen, y Hermes enruta la petición al modelo que hayas configurado dentro. Va **el último** en el orden auto, así que nunca anula una configuración Anthropic/Gemini/OpenAI/Qwen existente.

### Ejecutar en un servidor en la nube

career-ops-ui escucha en `127.0.0.1` por defecto. Para alcanzar un agente Hermes que vive en un servidor te sales del loopback — con cuidado. Mantén la app en loopback y pon delante un reverse proxy (nginx o Caddy) que termine HTTPS; ejecútala con systemd o pm2 como usuario sin privilegios; y conserva intacto el contrato de solo lectura con el proyecto padre career-ops en la máquina headless. La envoltura de seguridad debe sobrevivir al traslado: una Content-Security-Policy sin scripts en línea, la protección SSRF en cada fetch de URL suministrada por el usuario, la frontera markdown/XSS y ningún secreto en los logs. La guía tiene la lista completa — nunca expongas `0.0.0.0` directamente a internet.

### Telegram a través de Hermes

El puente hace que los eventos de la app — un escaneo terminado, un informe nuevo, un seguimiento que se vuelve urgente — lleguen a un chat de Telegram a través de Hermes. El token del bot de Telegram vive en la configuración de Hermes, nunca en career-ops-ui. Envía solo lo mínimo útil: «Escaneo terminado — 12 coincidencias nuevas» más un enlace que abres tú. **Nunca envíes** el texto del CV, cifras salariales, cuerpos de informes, claves de API ni URLs internas al canal — la lista del modelo de amenazas «qué NO exponer» de la guía es la regla. Esta página es accesible desde `#/help`, y el asistente de documentación integrado responde preguntas basándose en ella.

## 31. Ejecutar toda la pila en la nube

La mayoría de la gente ejecuta career-ops en su propio portátil. Pero el pipeline da lo mejor de sí cuando está **siempre activo** — escaneando portales mientras duermes, manteniendo el tracker al día, listo en un navegador desde cualquier dispositivo. Esta sección es la receta de extremo a extremo para poner **toda la pila** en un pequeño servidor en la nube: el pipeline padre **career-ops**, este visor **career-ops-ui**, y el **motor** que ejecuta la IA — ya sea tu **suscripción a Claude** (a través de la CLI de Claude Code) o una puerta de enlace **Hermes** local. Se apoya en las notas de Hermes en la nube del §30; la lista de verificación completa para el operador está en `docs/integrations/HERMES.md`.

### Las tres piezas móviles

La pila son tres piezas que cooperan, y ayuda tenerlas claras. **career-ops** (el padre) es el pipeline de búsqueda de empleo con IA — es dueño de tu `cv.md`, `config/`, `reports/` y `portals.yml`, y lo controla una **CLI de agente**. **career-ops-ui** (esta app) es un visor web mayormente de solo lectura que se sitúa *dentro* de career-ops como `web-ui/` y muestra los mismos archivos en un navegador; solo escribe de vuelta con acciones explícitas. El **motor** es lo que realmente responde a los prompts de IA. Dos de las tres piezas son iguales en un servidor que en tu portátil — solo cambian la elección de motor y la exposición de red.

### Aprovisiona e instala

Alquila un pequeño VPS (1 vCPU / 1 GB de RAM es de sobra para el visor) con un Linux actual, e instala **Node ≥ 18** (se recomienda 22.5+ — habilita el índice SQLite del tracker del padre). Instala `git`. Luego haz exactamente lo mismo que una instalación local: clona el padre `career-ops`, y clona este repositorio dentro de él como `career-ops/web-ui/`. Pon las claves de proveedor en el `.env` del padre (nunca lo subas al repositorio — `.env` / `.env.*` están en el gitignore; parte de `.env.example`). Ejecuta el visor con `npm start` — pero mantenlo enlazado a `127.0.0.1`; lo expondrás mediante un proxy, no directamente (ver abajo).

### Elige tu motor

career-ops es agnóstico respecto a la CLI, así que tienes tres opciones honestas para la IA. **Tu suscripción a Claude** — instala la CLI de **Claude Code** en la máquina y haz `claude login` con tu plan Pro/Max; el agente del padre entonces usa tu suscripción, sin factura de API por token. **Hermes** — ejecuta `hermes gateway` en la misma máquina (expone una API compatible con OpenAI en `http://127.0.0.1:8642/v1`) y define `HERMES_API_KEY` en **Ajustes de la app**; las evaluaciones en vivo de career-ops-ui pasan por ahí (el último en el orden auto de proveedores). **Claves de API** — define `ANTHROPIC_API_KEY` (o cualquiera de los proveedores: Anthropic → Gemini → OpenAI → Qwen → OpenRouter → GitHub Models → Hermes → DeepSeek → GLM (Z.ai) → Kimi (Moonshot) → MiniMax → Mistral → Grok (xAI) → Together → Fireworks → Ollama → BytePlus Ark → Volcengine Ark) en el `.env` del padre, y las acciones en vivo ⚡ funcionan sin intervención. Puedes combinarlos: una suscripción a Claude para el trabajo pesado del agente del padre, y un proveedor barato o local para las evaluaciones rápidas del visor.

### Exponlo con seguridad

Salir de `127.0.0.1` significa que la seguridad que el loopback te daba gratis ahora hay que construirla explícitamente — **el código es idéntico; solo cambia la exposición.** Mantén la app enlazada al loopback y pon delante un reverse proxy (**nginx** o **Caddy**) que termine **HTTPS** (Let's Encrypt / TLS automático) y reenvíe a `127.0.0.1:4317`; ejecútalo bajo **systemd** o `pm2` como un usuario dedicado **sin privilegios de root**, con `Restart=on-failure`. Pon la **autenticación** por delante — la app no tiene login propio, así que el proxy (basic-auth, un forward-auth de SSO, o una red privada / VPN) es lo que mantiene fuera a los desconocidos. Cuando defines `HOST=0.0.0.0` para que el proxy pueda alcanzarla, el endurecimiento incorporado que era un no-op en loopback se activa y pasa a ser estructural: el límite de tasa del LLM, la defensa contra DNS-rebinding de `safeGet`, y el saneado de nombres de ruta. Cuatro invariantes deben sobrevivir al traslado, y no debes relajarlos: la **CSP** (sin scripts en línea, `frame-ancestors 'none'` — el proxy no debe eliminar estas cabeceras), la **protección SSRF** en cada fetch de URL proporcionada por el usuario, la **frontera markdown/XSS** (`stripDangerousMarkdown()` en el servidor + `UI.md()` con escape primero en el cliente), y **ningún secreto en los logs**. El contrato de solo lectura del padre sigue vigente en la máquina headless — el servidor solo lee tu `cv.md` / `config/` / `reports/` y escribe con acciones explícitas.

## 32. Ejecútalo desde OpenWorker (compañero de trabajo con IA)

¿Prefieres un compañero de trabajo con IA de escritorio antes que el navegador? **[career-ops-coworker](https://github.com/Fighter90/career-ops-coworker)** es un compañero de trabajo de **[OpenWorker](https://github.com/andrewyng/openworker)** (la app de compañero de trabajo con IA de código abierto y local-first de Andrew Ng) que dirige por ti todo este pipeline — escanea portales, puntúa el encaje con tu CV, adapta un CV + carta de presentación bien fundamentados, hace seguimiento de las candidaturas, redacta mensajes de seguimiento — y puede **abrir este panel** cuando se lo pidas. Es una única «persona» en Markdown, sin código; OpenWorker no ejecuta nada de eso como programa, las instrucciones solo guían al agente. Su guía se distribuye en los 19 idiomas.

### Qué hace el compañero de trabajo

Trabajando dentro de la carpeta de tu proyecto `career-ops`, el compañero de trabajo ejecuta los mismos pasos que el pipeline: escanea los portales de tu `portals.yml` (sin tokens), califica cada oferta de 0 a 5 frente a tu `cv.md` + `config/profile.yml` y —cuando se lo pides— adapta un CV + carta de presentación específicos para el puesto, fundamentados **solo** en hechos que ya están en tu CV (nunca inventa un empleador, una fecha ni una métrica). Actualiza `data/applications.md`, redacta correos de seguimiento y puede reservar franjas de entrevista — con cada envío o escritura **sujeto a aprobación**, exactamente como la propia doctrina de career-ops. Para abrir este visor, ejecuta `bash web-ui/bin/start.sh` (o `npm start`) y te entrega `http://127.0.0.1:4317`.

### Instala y ejecuta

Instala OpenWorker y añade una clave de modelo (Anthropic / OpenAI / Google, o un Ollama local). Lo más rápido es **un comando** — prepara el pipeline `career-ops` que maneja el coworker y es idempotente: reutiliza un `career-ops` / `web-ui` existente sin sobrescribir tus datos:

```bash
curl -fsSL https://raw.githubusercontent.com/Fighter90/career-ops-coworker/main/install.sh | bash
```

Luego añade el coworker en el panel **Install a coworker** de OpenWorker — por **GitHub URL** (`https://github.com/Fighter90/career-ops-coworker`), por **.zip** (desde [Releases](https://github.com/Fighter90/career-ops-coworker/releases)) o **importando** `career-ops.md`. Abre una sesión **Job-Search Coworker**, elige tu carpeta `career-ops` y pide algo real — *"escanea mis portales y dame los 5 mejores encajes de la semana"* o *"abre el panel."* Los conectores (Gmail, Google Calendar, GitHub) y la guía completa están en la [guía de ayuda](https://github.com/Fighter90/career-ops-coworker/tree/main/help) del repo. Verificado como instalable contra el loader de OpenWorker y su instalador de repo.

## 33. Mapa de empleos (`#/map`)

El mapa muestra los resultados del escaneo, el pipeline pendiente y tu seguimiento sobre un mapa de OpenStreetMap. Un **punto relleno** es una puntuación de evaluación (seguimiento); un **anillo** es una pista de afinidad del título para una oferta aún no evaluada (pipeline, escaneo). Un **número** agrupa ofertas cercanas; acerca el zoom para separarlas. 📍 marca la dirección del empleador encontrada en OpenStreetMap; si no, el punto queda en el centro de la localidad. El selector de capas muestra u oculta escaneo, pipeline y seguimiento.

### Cómo usar el mapa

<p align="center"><img src="https://raw.githubusercontent.com/Fighter90/career-ops-ui/main/images/job-map-es.png" alt="Mapa de empleos: resultados del escaneo, pipeline y ofertas del seguimiento sobre un mapa de OpenStreetMap" width="760"></p>

1. **Haz primero un escaneo** (`#/scan`): el mapa dibuja lo que contienen el último escaneo, el pipeline y el seguimiento; un proyecto vacío muestra un mapa vacío.
2. **Abre `#/map`.** La línea bajo el título cuenta el progreso: *Lugares localizados: N/M* va creciendo a medida que se buscan los lugares (los que están en caché aparecen al instante), y *Sin ubicación* cuenta las ofertas que no nombran ningún lugar (solo remoto, "Anywhere").
3. **Lee los colores.** Relleno = tu puntuación de evaluación (verde buena · amarillo aceptable · azul media · rojo baja). Anillo = afinidad del título antes de evaluar (mismos colores, gris = sin señal de afinidad).
4. **Acerca el zoom** sobre un número para separar un grupo; a nivel de calle, las ofertas situadas en el mismo punto se abren en abanico para poder pulsar cada una.
5. **Pulsa un punto** para abrir la oferta, o el informe de evaluación si es una entrada del seguimiento.
6. **Cambia de capa** (arriba a la derecha) para comparar, por ejemplo, solo el seguimiento con los resultados recientes del escaneo.

Una oferta que enumera varios lugares ("Berlin Office · Berlin · Germany · Bosnia · …", "Berlin; Munich", "Remote U.S. · Toronto") se sitúa en su **primer lugar real**; se omiten los segmentos "Remote …", "(HQ)" y un "Office" final. El mapa encuadra donde está la mayoría de las ofertas, de modo que unas pocas muy lejanas no reducen la vista: aleja el zoom para verlas.

### Datos y privacidad

El mapa es la única vista que contacta servicios externos, y solo mientras está abierto: el navegador carga las teselas desde el servidor de teselas y el servidor envía **la ubicación y el nombre de la empresa** de cada oferta (nunca tu CV ni tu perfil) al geocodificador Nominatim. Las respuestas se guardan en caché en `web-ui/.cache/geocode.json`, así que cada lugar se consulta una sola vez. Para mantener estas peticiones en tu propia infraestructura, apunta las variables de abajo a servidores autoalojados.

### Configuración

| Variable | Por defecto | Uso |
|---|---|---|
| `NOMINATIM_URL` | `https://nominatim.openstreetmap.org` | URL base del geocodificador (Nominatim autoalojado) |
| `NOMINATIM_EMAIL` | — | Dirección de contacto enviada al Nominatim público, como pide su política de uso |
| `NOMINATIM_GAP_MS` | `1100` | Intervalo mínimo entre consultas al host público (súbelo si varias instancias comparten una IP) |
| `MAP_TILE_URL` | `https://tile.openstreetmap.org/{z}/{x}/{y}.png` | Plantilla de teselas de Leaflet; su host se añade al `img-src` de la CSP |
| `MAP_TILE_ATTRIBUTION` | OpenStreetMap | Atribución mostrada para teselas propias |
