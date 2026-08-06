import { FILTROS_FIXOS } from './config.js';

const BASE = 'https://gdl-iml.policiacientifica.sp.gov.br/GDL_IML';

// Corpo "molde" copiado de uma chamada real de PesquisarExame (ver recordings/HAR_filtros.har),
// com todos os campos que a tela de busca manda (a maioria vazia). Mantido por completo em vez
// de reduzido ao mínimo porque o backend usa um helper de DataTables que espera a lista de
// `columns[]` presente; só sobrescrevemos draw/start/length/os filtros de fato usados.
const PESQUISA_TEMPLATE =
  'draw=1&columns%5B0%5D%5Bdata%5D=Vit_codigoStatus&columns%5B0%5D%5Bname%5D=&columns%5B0%5D%5Bsearchable%5D=false&columns%5B0%5D%5Borderable%5D=true&columns%5B0%5D%5Bsearch%5D%5Bvalue%5D=&columns%5B0%5D%5Bsearch%5D%5Bregex%5D=false&columns%5B1%5D%5Bdata%5D=Vit_Numero&columns%5B1%5D%5Bname%5D=&columns%5B1%5D%5Bsearchable%5D=false&columns%5B1%5D%5Borderable%5D=true&columns%5B1%5D%5Bsearch%5D%5Bvalue%5D=&columns%5B1%5D%5Bsearch%5D%5Bregex%5D=false&columns%5B2%5D%5Bdata%5D=Vit_Ano&columns%5B2%5D%5Bname%5D=&columns%5B2%5D%5Bsearchable%5D=false&columns%5B2%5D%5Borderable%5D=true&columns%5B2%5D%5Bsearch%5D%5Bvalue%5D=&columns%5B2%5D%5Bsearch%5D%5Bregex%5D=false&columns%5B3%5D%5Bdata%5D=Vit_NomeEApelido&columns%5B3%5D%5Bname%5D=&columns%5B3%5D%5Bsearchable%5D=false&columns%5B3%5D%5Borderable%5D=true&columns%5B3%5D%5Bsearch%5D%5Bvalue%5D=&columns%5B3%5D%5Bsearch%5D%5Bregex%5D=false&columns%5B4%5D%5Bdata%5D=NomeIML&columns%5B4%5D%5Bname%5D=&columns%5B4%5D%5Bsearchable%5D=false&columns%5B4%5D%5Borderable%5D=true&columns%5B4%5D%5Bsearch%5D%5Bvalue%5D=&columns%5B4%5D%5Bsearch%5D%5Bregex%5D=false&columns%5B5%5D%5Bdata%5D=Usr_Nome&columns%5B5%5D%5Bname%5D=&columns%5B5%5D%5Bsearchable%5D=false&columns%5B5%5D%5Borderable%5D=true&columns%5B5%5D%5Bsearch%5D%5Bvalue%5D=&columns%5B5%5D%5Bsearch%5D%5Bregex%5D=false&columns%5B6%5D%5Bdata%5D=NomeExameOuRa&columns%5B6%5D%5Bname%5D=&columns%5B6%5D%5Bsearchable%5D=false&columns%5B6%5D%5Borderable%5D=true&columns%5B6%5D%5Bsearch%5D%5Bvalue%5D=&columns%5B6%5D%5Bsearch%5D%5Bregex%5D=false&columns%5B7%5D%5Bdata%5D=Esp_Setor&columns%5B7%5D%5Bname%5D=&columns%5B7%5D%5Bsearchable%5D=false&columns%5B7%5D%5Borderable%5D=true&columns%5B7%5D%5Bsearch%5D%5Bvalue%5D=&columns%5B7%5D%5Bsearch%5D%5Bregex%5D=false&order%5B0%5D%5Bcolumn%5D=0&order%5B0%5D%5Bdir%5D=desc&start=0&length=50&search%5Bvalue%5D=&search%5Bregex%5D=false&Funcao=PesquisarExame&vit_DataAbertura=&vit_Oco_Local=&vit_Oco_Viatura=&vit_Oco_Obito=&vit_Oco_Observacao=&ori_CodigoTipoOrigem=&ori_numero=&ori_ano=&ori_codigoOrgaoDelegaciaOrigem=&ori_codigoOrgaoDelegaciaDestino=&vit_CodigoNaturezaExame=&vit_CodigoNaturezaCausa=&vit_CodigoEspecialidade=1&vit_CodigoTiposExames=21&vit_Numero=&vit_Ano=2026&vit_Nome=&vit_CodigoSexo=&vit_Pai=&vit_Mae=&vit_DataNascimento=&vit_NaturalUf=&vit_NaturalCidade=&vit_Nacionalidade=&vit_CodigoEstado=&vit_CodigoCidade=&vit_Documentos=&vit_Profissao=&vit_CodigoEstadoCivil=&vit_CodigoPais=&vit_Endereco=&vit_Idade=&vit_Rg=&vit_Cpf=&vit_TipoIdade=&Vit_TipoPessoaPesquisa=&IdTipoAnexo=&vit_NumeroControle=&vit_EnderecoComplemento=&vit_Bairro=&vit_TelefonePref=&vit_Telefone=&vit_codigoStatus=4&Org_codigoOrigen=&Org_codigoDestino=&vit_CodigoUnidade=115&vit_CodigoPerito1=&vit_TelefonePref1=&vit_Telefone1=&vit_TelefonePref2=&vit_Telefone2=&vit_TelefonePref3=&vit_Telefone3=&carFis_SelectedValues=&txtDescricao=&txtVestimenta=&txtObjetoPessoal=&txtSinalMarca=&vit_Protocolo=&vit_ProtocoloRaSufixo=&vit_DataAberturaRealInicio=&vit_DataAberturaRealFim=&Vit_AutoriSolicitante=&Vit_Indireto=&IdIntegracao=&IdFila=&limpar=false&Vit_TipoLaudo=&Vit_TipoSigilo=&Vit_Identificado=&Vit_Reclamado=&Vit_IdentidadeDeGenero=&Vit_Ano_Protocolo=&idSSP=&Vit_CodigoUnidadeOrigem=&idIMESC=&Vit_Cep=&Vit_ExameSalaLilas=';

function montarCorpoPesquisa({ ano, draw, start, length }) {
  const params = new URLSearchParams(PESQUISA_TEMPLATE);
  params.set('draw', String(draw));
  params.set('start', String(start));
  params.set('length', String(length));
  params.set('vit_Ano', ano);
  params.set('vit_CodigoEspecialidade', FILTROS_FIXOS.vit_CodigoEspecialidade);
  params.set('vit_CodigoTiposExames', FILTROS_FIXOS.vit_CodigoTiposExames);
  params.set('vit_codigoStatus', FILTROS_FIXOS.vit_codigoStatus);
  params.set('vit_CodigoUnidade', FILTROS_FIXOS.vit_CodigoUnidade);
  return Object.fromEntries(params);
}

async function pesquisar(context, { ano, draw, start, length }) {
  const resp = await context.request.post(`${BASE}/GenericHandler/controles/CmPesquisa.ashx`, {
    form: montarCorpoPesquisa({ ano, draw, start, length }),
  });
  if (!resp.ok()) {
    throw new Error(`PesquisarExame falhou (status ${resp.status()}) para o ano ${ano}`);
  }
  return resp.json();
}

/** Busca todos os laudos de um ano, usando os filtros fixos do projeto. */
export async function buscarLaudos(context, ano) {
  const primeira = await pesquisar(context, { ano, draw: 1, start: 0, length: 1 });
  const total = primeira.recordsFiltered ?? 0;
  if (total === 0) return [];
  if (total <= 1) return primeira.data;

  const completa = await pesquisar(context, { ano, draw: 2, start: 0, length: total });
  return completa.data;
}

/** Baixa o PDF de um laudo direto via HTTP, sem clicar em nada na UI. */
export async function baixarLaudoPdf(context, { vitCodigo, vitCodigoStatus }) {
  const paginaOperacao = `CmPesquisaDetalhesIframe.aspx?Vit_Codigo=${encodeURIComponent(vitCodigo)}`;

  const verificar = await context.request.post(`${BASE}/GenericHandler/VisualizarLaudo.ashx`, {
    form: {
      funcao: 'VerificarStatus',
      codigoLaudo: vitCodigo,
      tipoPesquisa: 'vit_codigo',
      paginaOperacao,
    },
  });
  const statusInfo = await verificar.json();
  if (statusInfo.erro) {
    throw new Error(`VerificarStatus recusou o laudo ${vitCodigo}: ${statusInfo.erro}`);
  }

  const pdfResp = await context.request.get(`${BASE}/GenericHandler/VisualizarLaudo.ashx`, {
    params: {
      funcao: 'FuncaoVisualizarLaudo',
      codigoLaudo: vitCodigo,
      tipoPesquisa: 'vit_codigo',
      paginaOperacao,
      Vit_codigoStatus: vitCodigoStatus,
    },
    headers: {
      referer: `${BASE}/${paginaOperacao}`,
    },
  });

  const contentType = pdfResp.headers()['content-type'] ?? '';
  const buffer = await pdfResp.body();
  const isPdf = contentType.includes('application/pdf') && buffer.subarray(0, 4).toString('latin1') === '%PDF';
  if (!isPdf) {
    throw new Error(`Resposta do laudo ${vitCodigo} não é um PDF válido (content-type: ${contentType})`);
  }

  const disposition = pdfResp.headers()['content-disposition'] ?? '';
  const match = disposition.match(/filename=([^;]+)/i);
  // O servidor manda o filename em UTF-8, mas cabeçalhos HTTP são lidos como Latin-1, então
  // acentos vêm corrompidos (ex.: "NECROSCÃ“PICO" em vez de "NECROSCÓPICO") — redecodifica.
  const filename = match ? Buffer.from(match[1].trim(), 'latin1').toString('utf8') : `${vitCodigo}.pdf`;

  return { buffer, filename };
}
