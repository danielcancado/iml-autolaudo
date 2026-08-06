import 'dotenv/config';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import readline from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { launchPersistentChrome } from './browser.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const recordingsDir = path.join(root, 'recordings');
if (!existsSync(recordingsDir)) mkdirSync(recordingsDir);

const { LINK } = process.env;
if (!LINK) {
  console.error('LINK não definido no .env');
  process.exit(1);
}

const rl = readline.createInterface({ input: stdin, output: stdout });

// Login e gravação acontecem no MESMO browser, na mesma execução, sem fechar entre uma etapa
// e outra — muitos sites derrubam a sessão (mesmo com profile persistente) se o processo do
// Chrome for fechado e reaberto. O Enter no terminal só sinaliza "pode continuar", nunca fecha
// o navegador.
const context = await launchPersistentChrome();
let browserClosed = false;
context.on('close', () => {
  browserClosed = true;
});

const page = context.pages()[0] ?? (await context.newPage());
await page.goto(LINK);

await rl.question(
  '\nFaça o login manualmente na janela do Chrome que abriu.\nQuando terminar, volte aqui e pressione Enter (o navegador continua aberto)...\n'
);

let nextStepName = process.argv[2];

while (!browserClosed) {
  const stepName =
    nextStepName || (await rl.question('\nNome desta etapa (ex: filtros, abrir-item, baixar-pdf): ')).trim();
  nextStepName = undefined;
  if (!stepName) continue;

  const outputFile = path.join(recordingsDir, `${stepName}.js`);
  console.log(`\nGravando "${stepName}" em recordings/${stepName}.js — grave as ações na janela do Chrome.`);

  await context._enableRecorder({
    language: 'javascript',
    mode: 'recording',
    outputFile,
    handleSIGINT: false,
  });

  await rl.question('Quando terminar esta etapa, volte aqui e pressione Enter (o navegador continua aberto)...\n');
  if (browserClosed) break;

  await context._disableRecorder();
  console.log(`Etapa "${stepName}" salva em recordings/${stepName}.js`);

  const more = await rl.question('Gravar outra etapa agora? (Enter = sim / "sair" para terminar): ');
  if (more.trim().toLowerCase() === 'sair') break;
}

rl.close();
if (!browserClosed) await context.close();
console.log('\nSessão encerrada.');
