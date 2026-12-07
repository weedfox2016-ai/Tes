import { DatabaseState, Setor, StatusProduto, PerfilUsuario, TipoMovimentacao, CondicaoInspecao } from '../types';

export const SHEETS_TABS: Array<{ title: string; headers: string[] }> = [
  {
    title: 'PRODUTOS',
    headers: [
      'ID', 'Código Interno', 'Código EAN', 'QR Code', 'Descrição', 'Categoria',
      'Setor Responsável', 'Localização', 'Quantidade', 'Unidade', 'Foto',
      'Status', 'Criado Em', 'Atualizado Em', 'Responsável Cadastro'
    ]
  },
  {
    title: 'INVENTARIOS',
    headers: [
      'ID', 'Título', 'Tipo', 'Setor', 'Status', 'Responsável Abertura',
      'Data Abertura', 'Data Conclusão', 'Total Itens', 'Divergências', 'Observações'
    ]
  },
  {
    title: 'CONTAGENS',
    headers: [
      'ID', 'ID Inventário', 'ID Produto', 'Código Interno', 'Descrição', 'Setor',
      'Qtd Sistema', 'Qtd Física', 'Divergência', 'Recontagem',
      'Responsável Contagem', 'Data/Hora', 'Observação'
    ]
  },
  {
    title: 'MOVIMENTACOES',
    headers: [
      'ID', 'Tipo', 'ID Produto', 'Código Interno', 'Descrição', 'Quantidade',
      'Setor Origem', 'Setor Destino', 'Status Anterior', 'Status Novo',
      'Motivo', 'Responsável', 'Data/Hora'
    ]
  },
  {
    title: 'USUARIOS',
    headers: [
      'ID', 'Nome Completo', 'Login', 'E-mail', 'Setor', 'Perfil',
      'Salt', 'Senha Hash', 'Ativo', 'Criado Em', 'Último Acesso'
    ]
  },
  {
    title: 'HISTORICO',
    headers: [
      'ID', 'Data/Hora', 'Usuário', 'Setor', 'Módulo', 'Ação', 'Referência', 'Detalhes'
    ]
  },
  {
    title: 'INSPECOES',
    headers: [
      'ID', 'Mês/Ano', 'Setor', 'Status', 'Responsável', 'Data/Hora',
      'Total Itens', 'Itens Com Problema', 'Observações Gerais'
    ]
  },
  {
    title: 'INSPECOES_ITENS',
    headers: [
      'ID', 'ID Inspeção', 'Mês/Ano', 'Setor', 'ID Produto', 'Código Interno',
      'Descrição', 'Condição', 'Observação', 'Foto', 'Responsável', 'Data/Hora'
    ]
  }
];

export function extractSpreadsheetId(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match) return match[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) return trimmed;
  throw new Error('Informe um link completo da planilha (ex: https://docs.google.com/spreadsheets/d/...) ou um ID válido.');
}

async function sheetsFetch(url: string, accessToken: string, options: RequestInit = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || `Erro na API do Google Sheets (${res.status})`;
    throw new Error(msg);
  }
  return data;
}

export async function createSaintGobainSpreadsheet(
  accessToken: string,
  title = 'Saint-Gobain | Gestão de Inventário e Controle de Estoque'
): Promise<{ spreadsheetId: string; title: string; url: string }> {
  const body = {
    properties: {
      title,
      locale: 'pt_BR'
    },
    sheets: SHEETS_TABS.map((tab) => ({
      properties: {
        title: tab.title,
        gridProperties: { frozenRowCount: 1 }
      }
    }))
  };

  const created = await sheetsFetch('https://sheets.googleapis.com/v4/spreadsheets', accessToken, {
    method: 'POST',
    body: JSON.stringify(body)
  });

  const spreadsheetId = created.spreadsheetId as string;
  const sheetsMeta = (created.sheets || []) as Array<{ properties: { sheetId: number; title: string } }>;
  await formatSaintGobainHeaders(accessToken, spreadsheetId, sheetsMeta);

  return {
    spreadsheetId,
    title: created.properties?.title || title,
    url: created.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`
  };
}

export async function ensureSpreadsheetStructure(
  accessToken: string,
  spreadsheetId: string
): Promise<{ title: string; existingTabs: string[]; createdTabs: string[]; url: string }> {
  const meta = await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=properties.title,spreadsheetUrl,sheets.properties(sheetId,title)`,
    accessToken
  );

  const existingSheets = (meta.sheets || []) as Array<{ properties: { sheetId: number; title: string } }>;
  const existingTitles = existingSheets.map((s) => s.properties.title);
  const missingTabs = SHEETS_TABS.filter((t) => !existingTitles.includes(t.title));

  if (missingTabs.length > 0) {
    await sheetsFetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`, accessToken, {
      method: 'POST',
      body: JSON.stringify({
        requests: missingTabs.map((t) => ({
          addSheet: {
            properties: {
              title: t.title,
              gridProperties: { frozenRowCount: 1 }
            }
          }
        }))
      })
    });

    const refreshed = await sheetsFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties(sheetId,title)`,
      accessToken
    );
    await formatSaintGobainHeaders(
      accessToken,
      spreadsheetId,
      (refreshed.sheets || []) as Array<{ properties: { sheetId: number; title: string } }>
    );
  }

  return {
    title: meta.properties?.title || 'Planilha Saint-Gobain',
    existingTabs: existingTitles,
    createdTabs: missingTabs.map((t) => t.title),
    url: meta.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`
  };
}

async function formatSaintGobainHeaders(
  accessToken: string,
  spreadsheetId: string,
  sheetsMeta: Array<{ properties: { sheetId: number; title: string } }>
) {
  const requests: unknown[] = [];

  SHEETS_TABS.forEach((tab) => {
    const found = sheetsMeta.find((s) => s.properties.title === tab.title);
    if (!found) return;
    requests.push({
      repeatCell: {
        range: {
          sheetId: found.properties.sheetId,
          startRowIndex: 0,
          endRowIndex: 1,
          startColumnIndex: 0,
          endColumnIndex: tab.headers.length
        },
        cell: {
          userEnteredFormat: {
            backgroundColor: { red: 0, green: 0.2, blue: 0.627 }, // #0033A0
            textFormat: {
              foregroundColor: { red: 1, green: 1, blue: 1 },
              bold: true,
              fontSize: 10
            },
            verticalAlignment: 'MIDDLE'
          }
        },
        fields: 'userEnteredFormat(backgroundColor,textFormat,verticalAlignment)'
      }
    });
  });

  if (requests.length > 0) {
    await sheetsFetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`, accessToken, {
      method: 'POST',
      body: JSON.stringify({ requests })
    });
  }
}

export async function pushDatabaseToSheets(
  accessToken: string,
  spreadsheetId: string,
  db: DatabaseState
): Promise<void> {
  await ensureSpreadsheetStructure(accessToken, spreadsheetId);

  const safeFoto = (foto: string) => (foto.length > 48000 ? '' : foto);

  const tabData: Record<string, (string | number)[][]> = {
    PRODUTOS: [
      SHEETS_TABS[0].headers,
      ...db.produtos.map((p) => [
        p.id, p.codigoInterno, p.codigoEan, p.qrCode, p.descricao, p.categoria,
        p.setor, p.localizacao, p.quantidade, p.unidade,
        safeFoto(p.foto),
        p.status, p.criadoEm, p.atualizadoEm, p.responsavel
      ])
    ],
    INVENTARIOS: [
      SHEETS_TABS[1].headers,
      ...db.inventarios.map((i) => [
        i.id, i.titulo, i.tipo, i.setor, i.status, i.responsavelAbertura,
        i.dataAbertura, i.dataConclusao, i.totalItens, i.divergencias, i.observacoes
      ])
    ],
    CONTAGENS: [
      SHEETS_TABS[2].headers,
      ...db.contagens.map((c) => [
        c.id, c.idInventario, c.idProduto, c.codigoInterno, c.descricao, c.setor,
        c.qtdSistema, c.qtdFisica === null ? '' : c.qtdFisica, c.divergencia,
        c.recontagem, c.responsavel, c.dataHora, c.observacao
      ])
    ],
    MOVIMENTACOES: [
      SHEETS_TABS[3].headers,
      ...db.movimentacoes.map((m) => [
        m.id, m.tipo, m.idProduto, m.codigoInterno, m.descricao, m.quantidade,
        m.setorOrigem, m.setorDestino, m.statusAnterior, m.statusNovo,
        m.motivo, m.responsavel, m.dataHora
      ])
    ],
    USUARIOS: [
      SHEETS_TABS[4].headers,
      ...db.usuarios.map((u) => [
        u.id, u.nome, u.login, u.email, u.setor, u.perfil,
        u.salt, u.senhaHash, u.ativo ? 'Sim' : 'Não', u.criadoEm, u.ultimoAcesso
      ])
    ],
    HISTORICO: [
      SHEETS_TABS[5].headers,
      ...db.historico.map((h) => [
        h.id, h.dataHora, h.usuario, h.setor, h.modulo, h.acao, h.referencia, h.detalhes
      ])
    ],
    INSPECOES: [
      SHEETS_TABS[6].headers,
      ...db.inspecoes.map((insp) => [
        insp.id, insp.mesAno, insp.setor, insp.status, insp.responsavel,
        insp.dataHora, insp.totalItens, insp.itensComProblema, insp.observacoes
      ])
    ],
    INSPECOES_ITENS: [
      SHEETS_TABS[7].headers,
      ...db.inspecoesItens.map((it) => [
        it.id, it.idInspecao, it.mesAno, it.setor, it.idProduto, it.codigoInterno,
        it.descricao, it.condicao, it.observacao,
        safeFoto(it.foto),
        it.responsavel, it.dataHora
      ])
    ]
  };

  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchClear`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        ranges: SHEETS_TABS.map((t) => `${t.title}!A:Z`)
      })
    }
  );

  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: Object.entries(tabData).map(([title, values]) => ({
          range: `${title}!A1`,
          values
        }))
      })
    }
  );
}

export async function pullDatabaseFromSheets(
  accessToken: string,
  spreadsheetId: string
): Promise<Partial<DatabaseState>> {
  const meta = await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties.title`,
    accessToken
  );
  const existingTitles = ((meta.sheets || []) as Array<{ properties: { title: string } }>).map(
    (s) => s.properties.title
  );

  const tabsToRead = SHEETS_TABS.map((t) => t.title).filter((t) => existingTitles.includes(t));
  if (tabsToRead.length === 0) {
    throw new Error('Nenhuma aba do sistema Saint-Gobain foi encontrada nesta planilha.');
  }

  const rangesQuery = tabsToRead.map((t) => `ranges=${encodeURIComponent(`${t}!A2:Z`)}`).join('&');
  const res = await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet?${rangesQuery}`,
    accessToken
  );

  const valueRanges = (res.valueRanges || []) as Array<{ range: string; values?: string[][] }>;
  const byTab: Record<string, string[][]> = {};
  valueRanges.forEach((vr, idx) => {
    byTab[tabsToRead[idx]] = vr.values || [];
  });

  const result: Partial<DatabaseState> = {};

  if (byTab.PRODUTOS && byTab.PRODUTOS.length > 0) {
    result.produtos = byTab.PRODUTOS.filter((r) => r[0]).map((r) => ({
      id: String(r[0]),
      codigoInterno: String(r[1] || ''),
      codigoEan: String(r[2] || ''),
      qrCode: String(r[3] || ''),
      descricao: String(r[4] || ''),
      categoria: String(r[5] || 'Geral'),
      setor: (r[6] as Setor) || 'Almoxarifado',
      localizacao: String(r[7] || ''),
      quantidade: Number(r[8] || 0),
      unidade: String(r[9] || 'UN'),
      foto: String(r[10] || ''),
      status: (r[11] as StatusProduto) || 'Disponível',
      criadoEm: String(r[12] || ''),
      atualizadoEm: String(r[13] || ''),
      responsavel: String(r[14] || '')
    }));
  }

  if (byTab.INVENTARIOS && byTab.INVENTARIOS.length > 0) {
    result.inventarios = byTab.INVENTARIOS.filter((r) => r[0]).map((r) => ({
      id: String(r[0]),
      titulo: String(r[1] || ''),
      tipo: r[2] === 'Setor' ? 'Setor' : 'Geral',
      setor: String(r[3] || 'Todos'),
      status: r[4] === 'Concluído' ? 'Concluído' : 'Em Andamento',
      responsavelAbertura: String(r[5] || ''),
      dataAbertura: String(r[6] || ''),
      dataConclusao: String(r[7] || ''),
      totalItens: Number(r[8] || 0),
      divergencias: Number(r[9] || 0),
      observacoes: String(r[10] || '')
    }));
  }

  if (byTab.CONTAGENS && byTab.CONTAGENS.length > 0) {
    result.contagens = byTab.CONTAGENS.filter((r) => r[0]).map((r) => ({
      id: String(r[0]),
      idInventario: String(r[1] || ''),
      idProduto: String(r[2] || ''),
      codigoInterno: String(r[3] || ''),
      descricao: String(r[4] || ''),
      setor: (r[5] as Setor) || 'Almoxarifado',
      qtdSistema: Number(r[6] || 0),
      qtdFisica: r[7] === undefined || r[7] === '' ? null : Number(r[7]),
      divergencia: Number(r[8] || 0),
      recontagem: Number(r[9] || 0),
      responsavel: String(r[10] || ''),
      dataHora: String(r[11] || ''),
      observacao: String(r[12] || '')
    }));
  }

  if (byTab.MOVIMENTACOES && byTab.MOVIMENTACOES.length > 0) {
    result.movimentacoes = byTab.MOVIMENTACOES.filter((r) => r[0]).map((r) => ({
      id: String(r[0]),
      tipo: (r[1] as TipoMovimentacao) || 'Entrada',
      idProduto: String(r[2] || ''),
      codigoInterno: String(r[3] || ''),
      descricao: String(r[4] || ''),
      quantidade: Number(r[5] || 0),
      setorOrigem: (r[6] as Setor) || 'Almoxarifado',
      setorDestino: (r[7] as Setor) || 'Almoxarifado',
      statusAnterior: (r[8] as StatusProduto) || 'Disponível',
      statusNovo: (r[9] as StatusProduto) || 'Disponível',
      motivo: String(r[10] || ''),
      responsavel: String(r[11] || ''),
      dataHora: String(r[12] || '')
    }));
  }

  if (byTab.USUARIOS && byTab.USUARIOS.length > 0) {
    result.usuarios = byTab.USUARIOS.filter((r) => r[0]).map((r) => ({
      id: String(r[0]),
      nome: String(r[1] || ''),
      login: String(r[2] || ''),
      email: String(r[3] || ''),
      setor: (r[4] as Setor) || 'Almoxarifado',
      perfil: (r[5] as PerfilUsuario) || 'Operador',
      salt: String(r[6] || ''),
      senhaHash: String(r[7] || ''),
      ativo: String(r[8]) === 'Sim',
      criadoEm: String(r[9] || ''),
      ultimoAcesso: String(r[10] || '')
    }));
  }

  if (byTab.HISTORICO && byTab.HISTORICO.length > 0) {
    result.historico = byTab.HISTORICO.filter((r) => r[0]).map((r) => ({
      id: String(r[0]),
      dataHora: String(r[1] || ''),
      usuario: String(r[2] || ''),
      setor: String(r[3] || ''),
      modulo: String(r[4] || ''),
      acao: String(r[5] || ''),
      referencia: String(r[6] || ''),
      detalhes: String(r[7] || '')
    }));
  }

  if (byTab.INSPECOES && byTab.INSPECOES.length > 0) {
    result.inspecoes = byTab.INSPECOES.filter((r) => r[0]).map((r) => ({
      id: String(r[0]),
      mesAno: String(r[1] || ''),
      setor: (r[2] as Setor) || 'Almoxarifado',
      status: r[3] === 'Concluída' ? 'Concluída' : 'Pendente',
      responsavel: String(r[4] || ''),
      dataHora: String(r[5] || ''),
      totalItens: Number(r[6] || 0),
      itensComProblema: Number(r[7] || 0),
      observacoes: String(r[8] || '')
    }));
  }

  if (byTab.INSPECOES_ITENS && byTab.INSPECOES_ITENS.length > 0) {
    result.inspecoesItens = byTab.INSPECOES_ITENS.filter((r) => r[0]).map((r) => ({
      id: String(r[0]),
      idInspecao: String(r[1] || ''),
      mesAno: String(r[2] || ''),
      setor: (r[3] as Setor) || 'Almoxarifado',
      idProduto: String(r[4] || ''),
      codigoInterno: String(r[5] || ''),
      descricao: String(r[6] || ''),
      condicao: (r[7] as CondicaoInspecao) || 'Pendente',
      observacao: String(r[8] || ''),
      foto: String(r[9] || ''),
      responsavel: String(r[10] || ''),
      dataHora: String(r[11] || '')
    }));
  }

  return result;
}
