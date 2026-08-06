import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import readline from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { launchPersistentChrome } from '../scripts/browser.js';
import { link, anos, chaveItem } from './config.js';
import { buscarLaudos, baixarLaudoPdf } from './api.js';
import { carregarSkipSet, registrarItem, csvPath } from './report.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const downloadsDir = path.join(root, 'downloads');

function nomePastaExecucao(data = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${data.getFullYear()}-${pad(data.getMonth() + 1)}-${pad(data.getDate())}_${pad(data.getHours())}-${pad(data.getMinutes())}-${pad(data.getSeconds())}`;
}

// Cada execução salva os laudos numa subpasta própria com timestamp, em vez de despejar tudo
// junto em downloads/ — fica claro quais PDFs vieram de qual rodada.
const pastaExecucao = nomePastaExecucao();
const downloadsExecucaoDir = path.join(downloadsDir, pastaExecucao);
mkdirSync(downloadsExecucaoDir, { recursive: true });

// Pausa entre downloads pra não martelar o servidor com centenas de requisições seguidas.
const PAUSA_ENTRE_ITENS_MS = 300;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function sanitizeFilename(name) {
  return name.replace(/[\\/:*?"<>|]/g, '_');
}

if (anos.length === 0) {
  console.error('LISTA_ANOS está vazio no .env — defina ao menos um ano (ex: LISTA_ANOS=2025,2026).');
  process.exit(1);
}

// Login e todos os downloads acontecem no mesmo processo/sessão (ver CLAUDE.md): o cookie de
// sessão do ASP.NET é "session cookie" e é apagado pelo Chrome se o navegador fechar no meio.
const context = await launchPersistentChrome();
const page = context.pages()[0] ?? (await context.newPage());
await page.goto(link);

const rl = readline.createInterface({ input: stdin, output: stdout });
await rl.question(
  '\nFaça o login manualmente na janela do Chrome que abriu.\nQuando terminar, volte aqui e pressione Enter para começar a baixar os laudos...\n'
);
rl.close();

const skipSet = carregarSkipSet();

let baixados = 0;
let pulados = 0;
let falhas = 0;

for (const ano of anos) {
  console.log(`\n=== Ano ${ano} ===`);
  const laudos = await buscarLaudos(context, ano);
  console.log(`${laudos.length} laudo(s) encontrado(s) para ${ano}.`);

  for (const item of laudos) {
    const chave = chaveItem(item);
    if (skipSet.has(chave)) {
      pulados++;
      continue;
    }

    try {
      const vitCodigo = decodeURIComponent(item.Vit_Codigo);
      const { buffer, filename } = await baixarLaudoPdf(context, {
        vitCodigo,
        vitCodigoStatus: item.Vit_codigoStatus,
      });
      const nomeArquivo = sanitizeFilename(filename) || `${chave}.pdf`;
      const arquivo = path.join(pastaExecucao, nomeArquivo);
      writeFileSync(path.join(downloadsDir, arquivo), buffer);
      registrarItem({ chave, item, arquivo });
      skipSet.add(chave);
      baixados++;
      console.log(`  [OK] ${chave} -> ${arquivo}`);
    } catch (err) {
      falhas++;
      console.error(`  [ERRO] ${chave}: ${err.message}`);
    }

    await sleep(PAUSA_ENTRE_ITENS_MS);
  }
}

await context.close();

console.log('\n=== Resumo ===');
console.log(`Baixados: ${baixados}`);
console.log(`Já baixados antes (pulados): ${pulados}`);
console.log(`Falhas: ${falhas}`);
console.log(`Pasta desta execução: downloads/${pastaExecucao}`);
console.log(`Relatório: ${csvPath}`);
