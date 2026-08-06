import { existsSync, readFileSync, appendFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { itensJaBuscados } from './config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const reportsDir = path.resolve(__dirname, '..', 'reports');
export const csvPath = path.join(reportsDir, 'itens_baixados.csv');

const COLUNAS = ['chave', 'Vit_Ano', 'Vit_Numero', 'Vit_Codigo', 'NomeExameOuRa', 'NomeIML', 'Arquivo', 'DataHora'];

function escapeCsv(value) {
  const str = String(value ?? '');
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

function garantirArquivo() {
  if (!existsSync(reportsDir)) mkdirSync(reportsDir, { recursive: true });
  if (!existsSync(csvPath)) {
    appendFileSync(csvPath, COLUNAS.join(',') + '\n', 'utf8');
  }
}

/** Chaves (Ano-Numero) que já foram baixadas: LISTA_ITENS do .env + o que já está no CSV. */
export function carregarSkipSet() {
  garantirArquivo();
  const skip = new Set(itensJaBuscados);
  const linhas = readFileSync(csvPath, 'utf8').split('\n').slice(1);
  for (const linha of linhas) {
    const chave = linha.split(',')[0]?.trim();
    if (chave) skip.add(chave);
  }
  return skip;
}

export function registrarItem({ chave, item, arquivo }) {
  garantirArquivo();
  const linha = [
    chave,
    item.Vit_Ano,
    item.Vit_Numero,
    item.Vit_Codigo,
    item.NomeExameOuRa,
    item.NomeIML,
    arquivo,
    new Date().toISOString(),
  ]
    .map(escapeCsv)
    .join(',');
  appendFileSync(csvPath, linha + '\n', 'utf8');
}
