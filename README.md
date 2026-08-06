# GDL-IML — Automação de download de laudos

Automação em Node.js + Playwright que loga no sistema **GDL-IML** (perícia médico-legal, SP),
busca laudos por ano e baixa o PDF de cada um automaticamente — sem precisar clicar item por
item na tela.

> Para detalhes de arquitetura, decisões de projeto e os endpoints internos usados, veja o
> [`CLAUDE.md`](./CLAUDE.md).

## Pré-requisitos

- **Node.js 18 ou mais recente** — [nodejs.org](https://nodejs.org) (baixe a versão "LTS").
- **Google Chrome** instalado normalmente no computador (não é o Chromium que o Playwright
  baixa sozinho — a automação usa o Chrome de verdade, com um perfil próprio, pra permitir
  login e extensões).
- Uma conta com acesso ao sistema GDL-IML (login e senha que você já usa normalmente).

## 1. Instalar

### Windows
1. Instale o Node.js: baixe o instalador em [nodejs.org](https://nodejs.org) e execute (marque
   a opção de adicionar ao PATH, já vem marcada por padrão).
2. Baixe este projeto (Code → Download ZIP no GitHub, ou `git clone` se tiver o Git instalado) e
   extraia numa pasta de sua preferência.
3. Abra o **PowerShell** ou **Prompt de Comando**, navegue até a pasta do projeto:
   ```powershell
   cd C:\caminho\para\gdl-iml
   ```
4. Instale as dependências:
   ```powershell
   npm install
   ```

### macOS
1. Instale o Node.js: baixe o instalador em [nodejs.org](https://nodejs.org) (ou, se usar
   Homebrew: `brew install node`).
2. Baixe este projeto (Code → Download ZIP no GitHub, ou `git clone`) e extraia/clone numa pasta
   de sua preferência.
3. Abra o **Terminal**, navegue até a pasta do projeto:
   ```bash
   cd ~/caminho/para/gdl-iml
   ```
4. Instale as dependências:
   ```bash
   npm install
   ```

## 2. Configurar

Copie o arquivo de exemplo e preencha com os dados reais:

```bash
cp .env.example .env
```
(No Windows, se `cp` não funcionar no seu terminal, use `copy .env.example .env` no Prompt de
Comando, ou simplesmente duplique o arquivo `.env.example` no Explorador de Arquivos e renomeie
para `.env`.)

Abra o `.env` num editor de texto e preencha:

| Variável       | O que é                                                                 | Exemplo              |
|----------------|--------------------------------------------------------------------------|-----------------------|
| `LINK`         | URL da página de login do sistema                                        | `https://gdl-iml.policiacientifica.sp.gov.br/GDL_IML/Login.aspx` |
| `LISTA_ANOS`   | Anos a buscar, separados por vírgula                                     | `2025,2026`           |
| `LISTA_ITENS`  | (Opcional) laudos que já foram baixados fora desta automação, no formato `Ano-Numero`, separados por vírgula, pra não baixar de novo | `2026-1925,2026-2340` |

O `.env` **nunca** deve ser commitado — já está no `.gitignore`. Ele fica só na sua máquina.

## 3. Rodar

```bash
npm run baixar
```

O que acontece:
1. Abre uma janela do Google Chrome de verdade.
2. Pede pra você **fazer login manualmente** na página que abriu.
3. Depois de logar, volte pro terminal onde rodou o comando e **pressione Enter** — é ali, no
   mesmo terminal, que o comando fica esperando (não em outro lugar).
4. A automação busca todos os laudos de cada ano do `LISTA_ANOS`, baixa o PDF de cada um pra uma
   pasta `downloads/<data-e-hora-da-execução>/`, e registra tudo em
   `reports/itens_baixados.csv`.
5. Ao rodar de novo depois, laudos que já foram baixados (já estão no CSV ou no
   `LISTA_ITENS`) são pulados automaticamente.

No final aparece um resumo no terminal: quantos foram baixados, quantos pulados e se algum deu
erro.

### Gravar um novo passo (avançado)
Se o site mudar ou você precisar automatizar um fluxo novo, tem uma ferramenta de gravação:
```bash
npm run record -- nome-da-etapa
```
Isso abre o Chrome, espera login manual, e depois grava suas ações na tela num arquivo em
`recordings/nome-da-etapa.js`. Essa gravação é só um ponto de partida — precisa ser adaptada e
incorporada em `src/` como código de verdade (veja `CLAUDE.md` pra entender o padrão usado nos
outros arquivos de `src/`).

## Importante — regra de ouro
`npm run baixar` e `npm run record` pedem interação manual (login, Enter no terminal). Sempre
rode esses comandos você mesmo, direto no seu terminal — nunca através de um agente/IA rodando
comandos por trás, senão o prompt de "pressione Enter" fica preso num lugar que você não
consegue acessar.

## Dados sensíveis
Os PDFs baixados (`downloads/`) e o relatório (`reports/*.csv`) contêm dados pessoais reais de
exames forenses. Essas pastas já estão no `.gitignore` — não force a adição delas ao Git nem
compartilhe esse conteúdo fora do necessário.

## Estrutura do projeto
```
scripts/browser.js       Abre o Chrome real com perfil persistente e extensões habilitadas.
scripts/record.js        Ferramenta de gravação (Playwright Codegen) pra mapear novos fluxos.
src/config.js             Lê o .env e define os filtros fixos de busca.
src/api.js                Chama a API do sistema direto (busca de laudos + download de PDF).
src/report.js             Lê/escreve o CSV de controle de itens já baixados.
src/download-laudos.js    Script principal (é o que roda no "npm run baixar").
recordings/               Gravações brutas do Codegen (vazio por padrão).
reports/                  CSV de controle (gerado automaticamente, gitignored).
downloads/                PDFs baixados, uma subpasta por execução (gitignored).
```

## Problemas comuns

**"Sua sessão expirou" logo de cara** — normal se ficar muito tempo sem usar; é só rodar
`npm run baixar` de novo e logar quando pedir.

**Chrome não abre / erro sobre `channel: 'chrome'`** — confirme que o Google Chrome (a versão
normal, não Chromium) está instalado no computador na localização padrão.

**Um laudo ficou marcado como baixado mas o arquivo não existe mais** — abra
`reports/itens_baixados.csv` num editor de planilhas e apague a linha correspondente; na próxima
execução ele será baixado de novo.
