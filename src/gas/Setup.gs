/**
 * ============================================================================
 * SISTEMA DE GESTÃO DE INVENTÁRIO E CONTROLE DE ESTOQUE | SAINT-GOBAIN
 * Arquivo: Setup.gs
 * Descrição: Criação, formatação e inicialização automática das planilhas.
 * ============================================================================
 */

const SG_COR_PRIMARIA = '#0033A0';
const SG_COR_TEXTO_HEADER = '#FFFFFF';
const SG_COR_LINHA_ZEBRA = '#F4F7FB';
const SG_COR_BORDA = '#CBD5E1';

const ABAS_CONFIG = {
  PRODUTOS: {
    nome: 'PRODUTOS',
    colunas: [
      'ID',
      'Código Interno',
      'Código EAN',
      'QR Code',
      'Descrição',
      'Categoria',
      'Setor Responsável',
      'Localização',
      'Quantidade',
      'Unidade',
      'Foto',
      'Status',
      'Criado Em',
      'Atualizado Em',
      'Responsável Cadastro'
    ],
    larguras: [110, 130, 140, 140, 260, 140, 150, 140, 100, 90, 140, 120, 155, 155, 160]
  },
  INVENTARIOS: {
    nome: 'INVENTARIOS',
    colunas: [
      'ID',
      'Título',
      'Tipo',
      'Setor',
      'Status',
      'Responsável Abertura',
      'Data Abertura',
      'Data Conclusão',
      'Total Itens',
      'Divergências',
      'Observações'
    ],
    larguras: [120, 240, 110, 140, 130, 170, 155, 155, 100, 110, 260]
  },
  CONTAGENS: {
    nome: 'CONTAGENS',
    colunas: [
      'ID',
      'ID Inventário',
      'ID Produto',
      'Código Interno',
      'Descrição',
      'Setor',
      'Qtd Sistema',
      'Qtd Física',
      'Divergência',
      'Recontagem',
      'Responsável Contagem',
      'Data/Hora',
      'Observação'
    ],
    larguras: [120, 120, 110, 130, 240, 130, 105, 105, 105, 105, 170, 155, 220]
  },
  MOVIMENTACOES: {
    nome: 'MOVIMENTACOES',
    colunas: [
      'ID',
      'Tipo',
      'ID Produto',
      'Código Interno',
      'Descrição',
      'Quantidade',
      'Setor Origem',
      'Setor Destino',
      'Status Anterior',
      'Status Novo',
      'Motivo',
      'Responsável',
      'Data/Hora'
    ],
    larguras: [120, 130, 110, 130, 240, 105, 140, 140, 120, 120, 240, 160, 155]
  },
  USUARIOS: {
    nome: 'USUARIOS',
    colunas: [
      'ID',
      'Nome Completo',
      'Login',
      'E-mail',
      'Setor',
      'Perfil',
      'Salt',
      'Senha Hash',
      'Ativo',
      'Criado Em',
      'Último Acesso'
    ],
    larguras: [110, 210, 130, 220, 140, 130, 140, 240, 80, 155, 155]
  },
  HISTORICO: {
    nome: 'HISTORICO',
    colunas: [
      'ID',
      'Data/Hora',
      'Usuário',
      'Setor',
      'Módulo',
      'Ação',
      'Referência',
      'Detalhes'
    ],
    larguras: [120, 155, 160, 130, 140, 160, 150, 320]
  },
  INSPECOES: {
    nome: 'INSPECOES',
    colunas: [
      'ID',
      'Mês/Ano',
      'Setor',
      'Status',
      'Responsável',
      'Data/Hora',
      'Total Itens',
      'Itens Com Problema',
      'Observações Gerais'
    ],
    larguras: [120, 100, 150, 130, 170, 155, 105, 140, 280]
  },
  INSPECOES_ITENS: {
    nome: 'INSPECOES_ITENS',
    colunas: [
      'ID',
      'ID Inspeção',
      'Mês/Ano',
      'Setor',
      'ID Produto',
      'Código Interno',
      'Descrição',
      'Condição',
      'Observação',
      'Foto',
      'Responsável',
      'Data/Hora'
    ],
    larguras: [120, 120, 100, 140, 110, 130, 240, 130, 240, 150, 160, 155]
  }
};

/**
 * Executa a criação completa e formatação de todas as abas do banco de dados,
 * além de criar o usuário administrador padrão caso não exista.
 */
function inicializarSistema() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error('Nenhuma planilha ativa encontrada. Abra a partir de uma Planilha Google.');
  }

  Object.keys(ABAS_CONFIG).forEach(function (chave) {
    const cfg = ABAS_CONFIG[chave];
    configurarAba_(ss, cfg.nome, cfg.colunas, cfg.larguras);
  });

  // Remove aba padrão "Página1" / "Sheet1" se estiver vazia e houver outras abas
  ['Página1', 'Sheet1'].forEach(function (nomePadrao) {
    const abaPadrao = ss.getSheetByName(nomePadrao);
    if (abaPadrao && ss.getSheets().length > 1 && abaPadrao.getLastRow() === 0) {
      ss.deleteSheet(abaPadrao);
    }
  });

  // Garante usuário administrador inicial
  garantirUsuarioAdminInicial_(ss);

  // Garante catálogo inicial de demonstração se PRODUTOS estiver vazio
  garantirProdutosIniciais_(ss);

  registrarHistoricoSistema_(
    ss,
    'Sistema',
    'Administração',
    'Setup',
    'Inicialização',
    'BANCO_SHEETS',
    'Estrutura de planilhas verificada e formatada com sucesso.'
  );

  return {
    sucesso: true,
    mensagem: 'Sistema Saint-Gobain inicializado com sucesso! Todas as abas foram criadas e formatadas.'
  };
}

/**
 * Cria ou atualiza o cabeçalho e formatação de uma aba específica.
 */
function configurarAba_(ss, nomeAba, colunas, larguras) {
  let sheet = ss.getSheetByName(nomeAba);
  if (!sheet) {
    sheet = ss.insertSheet(nomeAba);
  }

  const totalCols = colunas.length;
  const headerRange = sheet.getRange(1, 1, 1, totalCols);
  const currentHeaders = headerRange.getValues()[0];
  const precisaCabecalho = currentHeaders.every(function (v) { return String(v).trim() === ''; });

  if (precisaCabecalho) {
    headerRange.setValues([colunas]);
  }

  // Formatação institucional Saint-Gobain
  headerRange
    .setBackground(SG_COR_PRIMARIA)
    .setFontColor(SG_COR_TEXTO_HEADER)
    .setFontWeight('bold')
    .setFontFamily('Arial')
    .setFontSize(10)
    .setVerticalAlignment('middle')
    .setHorizontalAlignment('left');

  sheet.setFrozenRows(1);
  sheet.setRowHeight(1, 32);

  for (let i = 0; i < totalCols; i++) {
    const largura = (larguras && larguras[i]) ? larguras[i] : 140;
    sheet.setColumnWidth(i + 1, largura);
  }

  // Aplica borda sutil no cabeçalho
  headerRange.setBorder(true, true, true, true, true, true, SG_COR_BORDA, SpreadsheetApp.BorderStyle.SOLID);

  return sheet;
}

/**
 * Cria o usuário administrador inicial (admin / SaintGobain@2026) se a aba USUARIOS estiver vazia.
 */
function garantirUsuarioAdminInicial_(ss) {
  const sheet = ss.getSheetByName(ABAS_CONFIG.USUARIOS.nome);
  if (!sheet || sheet.getLastRow() > 1) return;

  const salt = Utilities.getUuid().replace(/-/g, '').substring(0, 16);
  const senhaHash = gerarHashSenhaSetup_('SaintGobain@2026', salt);
  const agora = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm:ss');

  sheet.appendRow([
    'USR-0001',
    'Administrador Industrial',
    'admin',
    'admin@saint-gobain.local',
    'Almoxarifado',
    'Administrador',
    salt,
    senhaHash,
    'Sim',
    agora,
    ''
  ]);
}

/**
 * Popula alguns materiais industriais de exemplo caso a aba PRODUTOS esteja vazia.
 */
function garantirProdutosIniciais_(ss) {
  const sheet = ss.getSheetByName(ABAS_CONFIG.PRODUTOS.nome);
  if (!sheet || sheet.getLastRow() > 1) return;

  const agora = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm:ss');
  const itens = [
    ['PRD-0001', 'SG-ISO-1042', '7891234500112', 'QR-SG-ISO-1042', 'Lã de Vidro Isover Wallfelt 50mm (Rolo 15m²)', 'Isolamento Térmico', 'Almoxarifado', 'Rua A - Prateleira 02', 48, 'RL', '', 'Disponível', agora, agora, 'admin'],
    ['PRD-0002', 'SG-PLA-2088', '7891234500228', 'QR-SG-PLA-2088', 'Placa de Gesso Acartonado Placo ST 12,5mm', 'Drywall', 'Produção', 'Doca B - Pilha 05', 120, 'UN', '', 'Disponível', agora, agora, 'admin'],
    ['PRD-0003', 'SG-NOR-3310', '7891234500334', 'QR-SG-NOR-3310', 'Disco de Corte Abrasivo Norton 7" BNA12', 'Abrasivos', 'Manutenção', 'Gaveteiro M-04', 85, 'PC', '', 'Disponível', agora, agora, 'admin'],
    ['PRD-0004', 'SG-QUA-4105', '7891234500440', 'QR-SG-QUA-4105', 'Manômetro Industrial Inox 0-16 Bar Calibrado', 'Instrumentação', 'Qualidade', 'Laboratório Q-01', 6, 'UN', '', 'Bloqueado', agora, agora, 'admin']
  ];

  sheet.getRange(2, 1, itens.length, itens[0].length).setValues(itens);
}

/**
 * Hash SHA-256 com salt para uso exclusivo na inicialização.
 */
function gerarHashSenhaSetup_(senha, salt) {
  const bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    salt + ':' + senha,
    Utilities.Charset.UTF_8
  );
  return bytes.map(function (b) {
    const v = (b < 0 ? b + 256 : b).toString(16);
    return v.length === 1 ? '0' + v : v;
  }).join('');
}

/**
 * Grava registro na aba HISTORICO durante a inicialização.
 */
function registrarHistoricoSistema_(ss, usuario, setor, modulo, acao, referencia, detalhes) {
  const sheet = ss.getSheetByName(ABAS_CONFIG.HISTORICO.nome);
  if (!sheet) return;
  const agora = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm:ss');
  sheet.appendRow([
    'HIS-' + Date.now(),
    agora,
    usuario,
    setor,
    modulo,
    acao,
    referencia,
    detalhes
  ]);
}
