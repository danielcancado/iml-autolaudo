import 'dotenv/config';

const { LINK, LISTA_ANOS, LISTA_ITENS } = process.env;

if (!LINK) {
  throw new Error('LINK não definido no .env');
}

function parseCsv(value) {
  return (value ?? '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
}

export const link = LINK;
export const anos = parseCsv(LISTA_ANOS);
export const itensJaBuscados = new Set(parseCsv(LISTA_ITENS));

// Filtros fixos confirmados a partir da gravação de "filtros" (ver CLAUDE.md). Só o Ano varia,
// via LISTA_ANOS no .env — o resto é sempre o mesmo para essa automação.
export const FILTROS_FIXOS = {
  vit_CodigoEspecialidade: '1',
  vit_CodigoTiposExames: '21',
  vit_codigoStatus: '4',
  vit_CodigoUnidade: '115',
};

export function chaveItem({ Vit_Ano, Vit_Numero }) {
  return `${Vit_Ano}-${Vit_Numero}`;
}
