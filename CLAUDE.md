# GDL-IML — Automação de download de laudos

Automação Node.js/Playwright que loga no sistema GDL-IML (perícia médico-legal, SP —
`gdl-iml.policiacientifica.sp.gov.br`), busca laudos por ano e baixa o PDF de cada um. Este
arquivo é a fonte da verdade do projeto — mantenha atualizado a cada mudança relevante.

## Como rodar
```bash
npm run baixar
```
Abre o Chrome, pede login manual (Enter no terminal pra continuar), depois busca e baixa todos
os laudos de cada ano em `LISTA_ANOS` (`.env`) que ainda não estão em `LISTA_ITENS`/no CSV de
relatório. Pré-requisito: `.env` preenchido (`LINK`, `LISTA_ANOS`, `LISTA_ITENS` opcional — ver
`.env.example`).

**Regra importante**: `npm run baixar` e `npm run record` pedem login/interação manual no
terminal. Têm que ser rodados pelo **usuário, no terminal dele** — nunca pela IA via Bash tool.
Se a IA rodar, o prompt "pressione Enter" fica preso no terminal da IA, que o usuário não
consegue acessar (já aconteceu nesta sessão).

## Arquitetura

```
scripts/browser.js       launchPersistentChrome() — Chrome real (channel: 'chrome'),
                          profile persistente em chrome-profile/ (gitignored), com
                          extensões habilitadas (ignoreDefaultArgs remove
                          --disable-extensions).
scripts/record.js        Ferramenta de gravação via Playwright Codegen (npm run record --
                          <nome-etapa>). Login + todas as gravações no mesmo processo/
                          sessão do Chrome, sem fechar entre etapas. Usar de novo se
                          precisar mapear um fluxo manual novo (site mudou, novo tipo de
                          filtro/relatório, etc.) — grava em recordings/<nome>.js, depois
                          o fluxo real vira código em src/ (não usar a gravação bruta
                          direto em produção).

src/config.js             Carrega .env: link, anos (array), itensJaBuscados (Set, chave
                          "Ano-Numero"), FILTROS_FIXOS (Especialidade=1, TiposExames=21,
                          Status=4, Unidade=115 — fixos, só o Ano varia). chaveItem(item)
                          gera a chave "Ano-Numero".
src/api.js                buscarLaudos(context, ano) e baixarLaudoPdf(context, {vitCodigo,
                          vitCodigoStatus}) — chamam os endpoints diretamente via HTTP
                          (context.request), sem clicar em nada na UI. Ver "Endpoints"
                          abaixo.
src/report.js             reports/itens_baixados.csv (gitignored). carregarSkipSet() junta
                          LISTA_ITENS do .env com as chaves já no CSV. registrarItem()
                          acrescenta uma linha.
src/download-laudos.js    Orquestrador (npm run baixar). Login manual -> por ano em
                          LISTA_ANOS -> buscarLaudos -> pula quem já está no skip-set ->
                          baixarLaudoPdf -> salva em downloads/<timestamp-da-execução>/ ->
                          registra no CSV. Erro num item só loga e segue pros outros.
```

## Endpoints reais do sistema (descobertos via HAR durante o desenvolvimento)

O site usa DataTables + iframes aninhados pra mostrar resultados e o visualizador de PDF, mas
por baixo tudo é HTTP simples — a automação bate direto nesses endpoints, sem UI:

**Busca** — `POST /GDL_IML/GenericHandler/controles/CmPesquisa.ashx`
form-urlencoded, campos principais: `Funcao=PesquisarExame`, `vit_Ano`, `vit_CodigoEspecialidade`,
`vit_CodigoTiposExames`, `vit_codigoStatus`, `vit_CodigoUnidade`, mais paginação estilo
DataTables (`draw`, `start`, `length`) e uma lista grande de `columns[N][...]` que o backend
espera receber mesmo vazios (por isso `src/api.js` clona um corpo-molde inteiro em vez de montar
do zero). Responde `{ draw, recordsTotal, recordsFiltered, data: [...] }`, cada item com
`Vit_Codigo` (id interno, vem URL-encoded), `Vit_Numero`, `Vit_Ano`, `Vit_codigoStatus`,
`NomeExameOuRa`, `NomeIML`, etc. `buscarLaudos` pede `length=1` primeiro só pra saber
`recordsFiltered`, depois `length=<recordsFiltered>` pra trazer tudo de uma vez (sem paginar).

**Download do PDF** — `POST` depois `GET` em `/GDL_IML/GenericHandler/VisualizarLaudo.ashx`:
1. `POST funcao=VerificarStatus&codigoLaudo=<Vit_Codigo decodificado>&tipoPesquisa=vit_codigo&paginaOperacao=...`
   → `{"sucesso": "...", "tipoPerito": "..."}` ou `{"erro": "..."}` (sessão caiu, etc.)
2. `GET funcao=FuncaoVisualizarLaudo&codigoLaudo=...&tipoPesquisa=vit_codigo&paginaOperacao=...&Vit_codigoStatus=...`
   → `application/pdf` bruto, com `Content-Disposition: inline; filename=LAUDO_CODIGO_..._ANO_..._....pdf`.

Detalhe de encoding: o `filename` do `Content-Disposition` vem em UTF-8, mas o header HTTP é lido
como Latin-1 por padrão (acentos corrompidos tipo `NECROSCÃ"PICO`) — `src/api.js` corrige com
`Buffer.from(filename, 'latin1').toString('utf8')` antes de usar como nome de arquivo.

## Decisões de arquitetura (e o porquê)

- **Sessão do ASP.NET é "session cookie"** (sem `Expires`) — o Chrome apaga esse cookie sempre
  que o navegador fecha por completo, mesmo com profile persistente em disco. Por isso login e
  download rodam **no mesmo processo Node, do início ao fim, sem fechar o browser no meio**.
  Rodar dois `node` separados (logar num, usar a sessão no outro) não funciona.
- **API direta em vez de clicar na UI**, tanto pra busca (`CmPesquisa.ashx`) quanto pra download
  do PDF (`VisualizarLaudo.ashx`). Motivo da busca: muito mais rápido/robusto que paginar
  clicando (recordsTotal facilmente passa de 400). Motivo do PDF: o botão "Baixar" fica dentro
  de 3 iframes aninhados e o gravador do Playwright (codegen) atrapalha esse clique — via HTTP
  direto o problema nem existe.
- **Filtros fixos** (Status=4 "Concluído e remetido", Especialidade=1, Unidade=115) — só o Ano
  varia, via `LISTA_ANOS`. Decisão do usuário; se precisar variar mais filtros no futuro, virá
  do `.env` também (adaptar `src/config.js` e o corpo em `src/api.js`).
- **Chave de item = `Ano-Numero`** (ex: `2026-1925`) em vez do `Vit_Codigo` interno — mais
  legível pra editar `LISTA_ITENS` à mão. Usada tanto no `.env` quanto no CSV.
- **Pasta de download com timestamp por execução** (`downloads/<AAAA-MM-DD_HH-mm-ss>/`) — cada
  rodada de `npm run baixar` fica isolada na sua própria subpasta.
- **Pausa de 300ms entre downloads** pra não martelar o servidor com centenas de requisições
  seguidas.
- **Erro por item não derruba a execução** — item problemático loga `[ERRO]` e o loop segue.

## Dados sensíveis
`downloads/`, `reports/*.csv`, `chrome-profile/` e `.env` são todos gitignored. Os PDFs e o CSV
contêm dados pessoais reais de exames forenses (nomes, tipo de exame — muitas vezes de pessoas
falecidas). Nunca commitar, compartilhar ou colar esse conteúdo fora deste projeto.

## Pasta `github/`
Cópia limpa do projeto (código + `.env.example` + `CLAUDE.md` + `README.md`), sem nada
sensível (`.env`, `chrome-profile/`, `downloads/*.pdf`, `reports/*.csv`, `node_modules/`), pra
upload manual no GitHub — o usuário faz o upload ele mesmo, não é um repositório git deste
projeto. **É um snapshot, não fica sincronizada automaticamente**: se `src/`, `scripts/`,
`package.json`, `.gitignore` ou `CLAUDE.md` mudarem depois, tem que copiar os arquivos
atualizados pra dentro de `github/` de novo antes do próximo upload. O `github/README.md` tem
instruções de instalação/uso pra quem for rodar o projeto a partir do GitHub (Windows e Mac).

## Notas operacionais
- O projeto vive dentro do iCloud Drive por enquanto (o usuário pretende tirar de lá no
  futuro, mas não é urgente). Arquivos podem sumir de `downloads/`/`reports/` se alguém mexer
  na lixeira manualmente — já aconteceu duas vezes nesta sessão por ação direta do usuário, não
  é bug da automação. Se um item some fisicamente mas continua marcado como baixado no CSV, ele
  vai ficar sendo pulado pra sempre — nesse caso, remova a linha correspondente do
  `reports/itens_baixados.csv` pra forçar rebaixar.
- Não há repositório git inicializado ainda.

## Estado atual (2026-08-06)
Automação completa e testada de ponta a ponta: `npm run baixar` rodou de verdade, encontrou e
baixou os laudos de 2026 sem erro, nomes de arquivo com acentuação correta, CSV coerente. Pasta
do projeto limpa dos artefatos intermediários de gravação (recordings brutos e script de
diagnóstico já foram incorporados em `src/` e removidos). Sem pendências críticas — próxima
sessão deve tratar disso como manutenção/extensão de um projeto que já funciona, não como
trabalho em andamento.
