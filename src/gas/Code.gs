/**
 * ============================================================================
 * SISTEMA DE GESTÃO DE INVENTÁRIO E CONTROLE DE ESTOQUE | SAINT-GOBAIN
 * Arquivo: Code.gs
 * Descrição: Backend completo via google.script.run com controle de
 *            concorrência (LockService), autenticação SHA-256, inventários,
 *            contagens, inspeções mensais, movimentações e relatórios.
 * ============================================================================
 */

const SETORES_OFICIAIS = ['Qualidade', 'Produção', 'Almoxarifado', 'Manutenção'];
const TIMEZONE_BR = 'America/Sao_Paulo';

/**
 * Ponto de entrada do Web App.
 */
function doGet() {
  const template = HtmlService.createTemplateFromFile('Index');
  return template.evaluate()
    .setTitle('Saint-Gobain | Gestão de Inventário e Controle de Estoque')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0');
}

/**
 * Garante que todas as abas existem antes de qualquer operação.
 */
function obterPlanilha_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error('Planilha ativa não localizada.');
  }
  if (!ss.getSheetByName('PRODUTOS') || !ss.getSheetByName('INSPECOES')) {
    inicializarSistema();
  }
  return ss;
}

/**
 * Executa operação de escrita protegida contra alterações simultâneas.
 */
function executarComLock_(callback) {
  const lock = LockService.getScriptLock();
  try {
    const obteve = lock.tryLock(15000);
    if (!obteve) {
      throw new Error('O sistema está processando outra atualização simultânea. Tente novamente em instantes.');
    }
    return callback();
  } finally {
    try {
      lock.releaseLock();
    } catch (e) {
      // Ignora caso o lock já tenha expirado
    }
  }
}

function agoraFormatado_() {
  return Utilities.formatDate(new Date(), TIMEZONE_BR, 'dd/MM/yyyy HH:mm:ss');
}

function mesAtualISO_() {
  return Utilities.formatDate(new Date(), TIMEZONE_BR, 'yyyy-MM');
}

function gerarId_(prefixo) {
  return prefixo + '-' + Utilities.formatDate(new Date(), TIMEZONE_BR, 'yyyyMMddHHmmss') + '-' + Math.floor(100 + Math.random() * 900);
}

function hashSenha_(senha, salt) {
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

function lerTabela_(ss, nomeAba) {
  const sheet = ss.getSheetByName(nomeAba);
  if (!sheet) return [];
  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  if (lastRow <= 1 || lastCol === 0) return [];
  return sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
}

function registrarHistorico_(ss, usuario, setor, modulo, acao, referencia, detalhes) {
  const sheet = ss.getSheetByName('HISTORICO');
  if (!sheet) return;
  sheet.appendRow([
    gerarId_('HIS'),
    agoraFormatado_(),
    String(usuario || 'Sistema'),
    String(setor || '-'),
    String(modulo || '-'),
    String(acao || '-'),
    String(referencia || '-'),
    String(detalhes || '')
  ]);
}

function validarUsuarioAtivo_(ss, login) {
  if (!login) throw new Error('Sessão inválida. Faça login novamente.');
  const rows = lerTabela_(ss, 'USUARIOS');
  const loginNorm = String(login).trim().toLowerCase();
  for (let i = 0; i < rows.length; i++) {
    if (String(rows[i][2]).trim().toLowerCase() === loginNorm) {
      if (String(rows[i][8]).trim() !== 'Sim') {
        throw new Error('Usuário inativo. Contate o administrador.');
      }
      return {
        id: String(rows[i][0]),
        nome: String(rows[i][1]),
        login: String(rows[i][2]),
        email: String(rows[i][3]),
        setor: String(rows[i][4]),
        perfil: String(rows[i][5])
      };
    }
  }
  throw new Error('Usuário não encontrado na base.');
}

/* ============================================================================
 * 1. AUTENTICAÇÃO E GESTÃO DE USUÁRIOS
 * ============================================================================ */

function autenticarUsuario(login, senha) {
  if (!login || !senha) {
    throw new Error('Informe usuário e senha.');
  }
  const ss = obterPlanilha_();
  const sheet = ss.getSheetByName('USUARIOS');
  const rows = lerTabela_(ss, 'USUARIOS');
  const loginNorm = String(login).trim().toLowerCase();

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (String(r[2]).trim().toLowerCase() === loginNorm) {
      if (String(r[8]).trim() !== 'Sim') {
        throw new Error('Este usuário encontra-se desativado.');
      }
      const salt = String(r[6]);
      const hashEsperado = String(r[7]);
      const hashInformado = hashSenha_(String(senha), salt);

      if (hashInformado !== hashEsperado) {
        registrarHistorico_(ss, loginNorm, String(r[4]), 'Autenticação', 'Falha de Login', loginNorm, 'Tentativa com senha incorreta');
        throw new Error('Credenciais inválidas.');
      }

      const agora = agoraFormatado_();
      executarComLock_(function () {
        sheet.getRange(i + 2, 11).setValue(agora);
        registrarHistorico_(ss, String(r[2]), String(r[4]), 'Autenticação', 'Login Realizado', String(r[0]), 'Acesso ao sistema web');
      });

      return {
        sucesso: true,
        usuario: {
          id: String(r[0]),
          nome: String(r[1]),
          login: String(r[2]),
          email: String(r[3]),
          setor: String(r[4]),
          perfil: String(r[5]),
          ultimoAcesso: agora
        }
      };
    }
  }

  throw new Error('Usuário ou senha inválidos.');
}

function cadastrarUsuario(payload, loginSolicitante) {
  if (!payload || !payload.nome || !payload.login || !payload.senha || !payload.setor) {
    throw new Error('Preencha nome, login, setor e senha.');
  }
  if (String(payload.senha).length < 6) {
    throw new Error('A senha deve possuir ao menos 6 caracteres.');
  }
  if (SETORES_OFICIAIS.indexOf(payload.setor) === -1) {
    throw new Error('Setor inválido.');
  }

  return executarComLock_(function () {
    const ss = obterPlanilha_();
    const sheet = ss.getSheetByName('USUARIOS');
    const rows = lerTabela_(ss, 'USUARIOS');
    const loginNovo = String(payload.login).trim().toLowerCase();

    for (let i = 0; i < rows.length; i++) {
      if (String(rows[i][2]).trim().toLowerCase() === loginNovo) {
        throw new Error('Já existe um usuário cadastrado com o login "' + payload.login + '".');
      }
    }

    const salt = Utilities.getUuid().replace(/-/g, '').substring(0, 16);
    const hash = hashSenha_(String(payload.senha), salt);
    const id = gerarId_('USR');
    const agora = agoraFormatado_();
    const perfil = payload.perfil || 'Operador';

    sheet.appendRow([
      id,
      String(payload.nome).trim(),
      loginNovo,
      String(payload.email || '').trim(),
      payload.setor,
      perfil,
      salt,
      hash,
      'Sim',
      agora,
      ''
    ]);

    const autor = loginSolicitante || loginNovo;
    registrarHistorico_(ss, autor, payload.setor, 'Usuários', 'Cadastro de Usuário', id, 'Novo usuário: ' + loginNovo + ' (' + perfil + ')');

    return { sucesso: true, id: id, mensagem: 'Usuário cadastrado com sucesso.' };
  });
}

function listarUsuarios(loginSolicitante) {
  const ss = obterPlanilha_();
  validarUsuarioAtivo_(ss, loginSolicitante);
  const rows = lerTabela_(ss, 'USUARIOS');
  return rows.map(function (r) {
    return {
      id: String(r[0]),
      nome: String(r[1]),
      login: String(r[2]),
      email: String(r[3]),
      setor: String(r[4]),
      perfil: String(r[5]),
      ativo: String(r[8]) === 'Sim',
      criadoEm: String(r[9]),
      ultimoAcesso: String(r[10])
    };
  });
}

function alternarStatusUsuario(idUsuario, ativo, loginSolicitante) {
  return executarComLock_(function () {
    const ss = obterPlanilha_();
    const solicitante = validarUsuarioAtivo_(ss, loginSolicitante);
    if (solicitante.perfil !== 'Administrador') {
      throw new Error('Apenas administradores podem alterar o status de usuários.');
    }
    const sheet = ss.getSheetByName('USUARIOS');
    const rows = lerTabela_(ss, 'USUARIOS');
    for (let i = 0; i < rows.length; i++) {
      if (String(rows[i][0]) === idUsuario) {
        if (String(rows[i][2]) === solicitante.login && !ativo) {
          throw new Error('Não é possível desativar o próprio usuário logado.');
        }
        sheet.getRange(i + 2, 9).setValue(ativo ? 'Sim' : 'Não');
        registrarHistorico_(ss, solicitante.login, solicitante.setor, 'Usuários', ativo ? 'Ativação' : 'Desativação', idUsuario, 'Usuário ' + rows[i][2]);
        return { sucesso: true };
      }
    }
    throw new Error('Usuário não encontrado.');
  });
}

function listarHistorico(loginSolicitante) {
  const ss = obterPlanilha_();
  validarUsuarioAtivo_(ss, loginSolicitante);
  const rows = lerTabela_(ss, 'HISTORICO');
  return rows.slice(-100).reverse().map(function (h) {
    return {
      id: String(h[0]),
      dataHora: String(h[1]),
      usuario: String(h[2]),
      setor: String(h[3]),
      modulo: String(h[4]),
      acao: String(h[5]),
      referencia: String(h[6]),
      detalhes: String(h[7])
    };
  });
}

/* ============================================================================
 * 2. DASHBOARD E INDICADORES
 * ============================================================================ */

function obterDadosDashboard(loginSolicitante) {
  const ss = obterPlanilha_();
  validarUsuarioAtivo_(ss, loginSolicitante);

  const produtos = lerTabela_(ss, 'PRODUTOS');
  const inventarios = lerTabela_(ss, 'INVENTARIOS');
  const contagens = lerTabela_(ss, 'CONTAGENS');
  const movimentacoes = lerTabela_(ss, 'MOVIMENTACOES');

  garantirInspecoesMes_(ss, mesAtualISO_());
  const inspecoes = lerTabela_(ss, 'INSPECOES');
  const mesAtual = mesAtualISO_();

  let totalDisponiveis = 0;
  let totalBloqueados = 0;
  const porSetor = { Qualidade: 0, Produção: 0, Almoxarifado: 0, Manutenção: 0 };

  produtos.forEach(function (p) {
    const status = String(p[11]);
    const setor = String(p[6]);
    if (status === 'Disponível') totalDisponiveis++;
    if (status === 'Bloqueado') totalBloqueados++;
    if (porSetor.hasOwnProperty(setor)) {
      porSetor[setor]++;
    }
  });

  let invAndamento = 0;
  let invConcluidos = 0;
  inventarios.forEach(function (inv) {
    if (String(inv[4]) === 'Em Andamento') invAndamento++;
    if (String(inv[4]) === 'Concluído') invConcluidos++;
  });

  let inspPendentes = 0;
  let inspRealizadas = 0;
  inspecoes.forEach(function (insp) {
    if (String(insp[1]) === mesAtual) {
      if (String(insp[3]) === 'Pendente') inspPendentes++;
      if (String(insp[3]) === 'Concluída') inspRealizadas++;
    }
  });

  let divergencias = 0;
  contagens.forEach(function (c) {
    if (Number(c[8]) !== 0) divergencias++;
  });

  const ultimasMovimentacoes = movimentacoes.slice(-10).reverse().map(function (m) {
    return {
      id: String(m[0]),
      tipo: String(m[1]),
      codigoInterno: String(m[3]),
      descricao: String(m[4]),
      quantidade: Number(m[5]),
      setorOrigem: String(m[6]),
      setorDestino: String(m[7]),
      responsavel: String(m[11]),
      dataHora: String(m[12])
    };
  });

  const resumoMovimentacoes = { Entrada: 0, Saída: 0, Transferência: 0, Ajuste: 0, Bloqueio: 0, Desbloqueio: 0 };
  movimentacoes.forEach(function (m) {
    const tipo = String(m[1]);
    if (resumoMovimentacoes.hasOwnProperty(tipo)) {
      resumoMovimentacoes[tipo]++;
    }
  });

  return {
    indicadores: {
      totalProdutos: produtos.length,
      totalDisponiveis: totalDisponiveis,
      totalBloqueados: totalBloqueados,
      inventariosAndamento: invAndamento,
      inventariosConcluidos: invConcluidos,
      inspecoesPendentes: inspPendentes,
      inspecoesRealizadas: inspRealizadas,
      divergenciasIdentificadas: divergencias
    },
    porSetor: porSetor,
    resumoMovimentacoes: resumoMovimentacoes,
    ultimasMovimentacoes: ultimasMovimentacoes,
    mesAtual: mesAtual
  };
}

/* ============================================================================
 * 3. CADASTRO DE PRODUTOS E LEITURA DE CÓDIGOS
 * ============================================================================ */

function listarProdutos(loginSolicitante) {
  const ss = obterPlanilha_();
  validarUsuarioAtivo_(ss, loginSolicitante);
  const rows = lerTabela_(ss, 'PRODUTOS');
  return rows.map(mapearProduto_);
}

function mapearProduto_(r) {
  return {
    id: String(r[0]),
    codigoInterno: String(r[1]),
    codigoEan: String(r[2]),
    qrCode: String(r[3]),
    descricao: String(r[4]),
    categoria: String(r[5]),
    setor: String(r[6]),
    localizacao: String(r[7]),
    quantidade: Number(r[8]),
    unidade: String(r[9]),
    foto: String(r[10]),
    status: String(r[11]),
    criadoEm: String(r[12]),
    atualizadoEm: String(r[13]),
    responsavel: String(r[14])
  };
}

function salvarProduto(produto, loginSolicitante) {
  if (!produto || !produto.codigoInterno || !produto.descricao || !produto.setor) {
    throw new Error('Código interno, descrição e setor responsável são obrigatórios.');
  }
  if (SETORES_OFICIAIS.indexOf(produto.setor) === -1) {
    throw new Error('Setor responsável inválido.');
  }
  if (Number(produto.quantidade) < 0 || isNaN(Number(produto.quantidade))) {
    throw new Error('Quantidade inválida.');
  }

  return executarComLock_(function () {
    const ss = obterPlanilha_();
    const usuario = validarUsuarioAtivo_(ss, loginSolicitante);
    const sheet = ss.getSheetByName('PRODUTOS');
    const rows = lerTabela_(ss, 'PRODUTOS');

    const codInt = String(produto.codigoInterno).trim().toUpperCase();
    const ean = String(produto.codigoEan || '').trim();
    const qr = String(produto.qrCode || ('QR-' + codInt)).trim();
    const agora = agoraFormatado_();

    // Prevenção de duplicidade de Código Interno ou EAN
    for (let i = 0; i < rows.length; i++) {
      const mesmoRegistro = produto.id && String(rows[i][0]) === produto.id;
      if (!mesmoRegistro) {
        if (String(rows[i][1]).trim().toUpperCase() === codInt) {
          throw new Error('Código interno "' + codInt + '" já cadastrado.');
        }
        if (ean && String(rows[i][2]).trim() === ean) {
          throw new Error('Código EAN "' + ean + '" já pertence a outro material.');
        }
      }
    }

    if (produto.id) {
      for (let i = 0; i < rows.length; i++) {
        if (String(rows[i][0]) === produto.id) {
          const linha = i + 2;
          const valores = [[
            produto.id,
            codInt,
            ean,
            qr,
            String(produto.descricao).trim(),
            String(produto.categoria || 'Geral').trim(),
            produto.setor,
            String(produto.localizacao || '').trim(),
            Number(produto.quantidade),
            String(produto.unidade || 'UN').trim().toUpperCase(),
            String(produto.foto || rows[i][10] || ''),
            produto.status || 'Disponível',
            rows[i][12],
            agora,
            usuario.login
          ]];
          sheet.getRange(linha, 1, 1, 15).setValues(valores);
          registrarHistorico_(ss, usuario.login, usuario.setor, 'Produtos', 'Atualização de Produto', codInt, String(produto.descricao));
          return { sucesso: true, id: produto.id, mensagem: 'Produto atualizado com sucesso.' };
        }
      }
      throw new Error('Produto não localizado para edição.');
    }

    const novoId = gerarId_('PRD');
    sheet.appendRow([
      novoId,
      codInt,
      ean,
      qr,
      String(produto.descricao).trim(),
      String(produto.categoria || 'Geral').trim(),
      produto.setor,
      String(produto.localizacao || '').trim(),
      Number(produto.quantidade || 0),
      String(produto.unidade || 'UN').trim().toUpperCase(),
      String(produto.foto || ''),
      produto.status || 'Disponível',
      agora,
      agora,
      usuario.login
    ]);

    registrarHistorico_(ss, usuario.login, usuario.setor, 'Produtos', 'Cadastro de Produto', codInt, String(produto.descricao));
    return { sucesso: true, id: novoId, mensagem: 'Produto cadastrado com sucesso.' };
  });
}

function buscarProdutoPorCodigo(codigo, loginSolicitante) {
  const ss = obterPlanilha_();
  validarUsuarioAtivo_(ss, loginSolicitante);
  const termo = String(codigo || '').trim().toLowerCase();
  if (!termo) throw new Error('Informe um código para pesquisa.');

  const rows = lerTabela_(ss, 'PRODUTOS');
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (
      String(r[1]).trim().toLowerCase() === termo ||
      String(r[2]).trim().toLowerCase() === termo ||
      String(r[3]).trim().toLowerCase() === termo
    ) {
      return mapearProduto_(r);
    }
  }
  return null;
}

/* ============================================================================
 * 4. CONTROLE DE ESTOQUE E MOVIMENTAÇÕES
 * ============================================================================ */

function registrarMovimentacao(mov, loginSolicitante) {
  if (!mov || !mov.idProduto || !mov.tipo) {
    throw new Error('Produto e tipo de movimentação são obrigatórios.');
  }

  return executarComLock_(function () {
    const ss = obterPlanilha_();
    const usuario = validarUsuarioAtivo_(ss, loginSolicitante);
    const sheetProd = ss.getSheetByName('PRODUTOS');
    const sheetMov = ss.getSheetByName('MOVIMENTACOES');
    const rows = lerTabela_(ss, 'PRODUTOS');

    let idx = -1;
    for (let i = 0; i < rows.length; i++) {
      if (String(rows[i][0]) === mov.idProduto) {
        idx = i;
        break;
      }
    }
    if (idx === -1) throw new Error('Produto não encontrado.');

    const linha = idx + 2;
    const p = rows[idx];
    const qtdAtual = Number(p[8]);
    const setorAtual = String(p[6]);
    const statusAtual = String(p[11]);
    const qtdMov = Number(mov.quantidade || 0);

    let novaQtd = qtdAtual;
    let novoSetor = setorAtual;
    let novoStatus = statusAtual;
    let setorDestino = setorAtual;

    switch (mov.tipo) {
      case 'Entrada':
        if (qtdMov <= 0) throw new Error('Informe uma quantidade maior que zero para entrada.');
        novaQtd = qtdAtual + qtdMov;
        break;
      case 'Saída':
        if (statusAtual === 'Bloqueado') throw new Error('Material bloqueado não pode sofrer saída.');
        if (qtdMov <= 0 || qtdMov > qtdAtual) throw new Error('Quantidade inválida ou saldo insuficiente.');
        novaQtd = qtdAtual - qtdMov;
        break;
      case 'Transferência':
        if (!mov.setorDestino || SETORES_OFICIAIS.indexOf(mov.setorDestino) === -1) {
          throw new Error('Selecione o setor de destino válido.');
        }
        novoSetor = mov.setorDestino;
        setorDestino = mov.setorDestino;
        break;
      case 'Ajuste':
        if (qtdMov < 0 || isNaN(qtdMov)) throw new Error('Informe a nova quantidade válida para ajuste.');
        novaQtd = qtdMov;
        break;
      case 'Bloqueio':
        novoStatus = 'Bloqueado';
        break;
      case 'Desbloqueio':
        novoStatus = 'Disponível';
        break;
      default:
        throw new Error('Tipo de movimentação inválido.');
    }

    const agora = agoraFormatado_();
    sheetProd.getRange(linha, 7).setValue(novoSetor);
    sheetProd.getRange(linha, 9).setValue(novaQtd);
    sheetProd.getRange(linha, 12).setValue(novoStatus);
    sheetProd.getRange(linha, 14).setValue(agora);

    const idMov = gerarId_('MOV');
    sheetMov.appendRow([
      idMov,
      mov.tipo,
      String(p[0]),
      String(p[1]),
      String(p[4]),
      qtdMov,
      setorAtual,
      setorDestino,
      statusAtual,
      novoStatus,
      String(mov.motivo || '').trim(),
      usuario.login,
      agora
    ]);

    registrarHistorico_(
      ss,
      usuario.login,
      usuario.setor,
      'Estoque',
      mov.tipo,
      String(p[1]),
      'Qtd: ' + qtdAtual + ' -> ' + novaQtd + ' | Setor: ' + setorAtual + ' -> ' + novoSetor + ' | Status: ' + novoStatus
    );

    return { sucesso: true, id: idMov, novaQuantidade: novaQtd, novoStatus: novoStatus };
  });
}

function listarMovimentacoes(loginSolicitante) {
  const ss = obterPlanilha_();
  validarUsuarioAtivo_(ss, loginSolicitante);
  const rows = lerTabela_(ss, 'MOVIMENTACOES');
  return rows.slice().reverse().map(function (m) {
    return {
      id: String(m[0]),
      tipo: String(m[1]),
      idProduto: String(m[2]),
      codigoInterno: String(m[3]),
      descricao: String(m[4]),
      quantidade: Number(m[5]),
      setorOrigem: String(m[6]),
      setorDestino: String(m[7]),
      statusAnterior: String(m[8]),
      statusNovo: String(m[9]),
      motivo: String(m[10]),
      responsavel: String(m[11]),
      dataHora: String(m[12])
    };
  });
}

/* ============================================================================
 * 5. GESTÃO DE INVENTÁRIO E CONTAGENS
 * ============================================================================ */

function criarInventario(dados, loginSolicitante) {
  if (!dados || !dados.titulo || !dados.tipo) {
    throw new Error('Título e tipo do inventário são obrigatórios.');
  }
  if (dados.tipo === 'Setor' && SETORES_OFICIAIS.indexOf(dados.setor) === -1) {
    throw new Error('Selecione um setor válido para o inventário por setor.');
  }

  return executarComLock_(function () {
    const ss = obterPlanilha_();
    const usuario = validarUsuarioAtivo_(ss, loginSolicitante);
    const sheetInv = ss.getSheetByName('INVENTARIOS');
    const sheetCont = ss.getSheetByName('CONTAGENS');
    const produtos = lerTabela_(ss, 'PRODUTOS');

    const setorFiltro = dados.tipo === 'Geral' ? 'Todos' : dados.setor;
    const itensAlvo = produtos.filter(function (p) {
      return dados.tipo === 'Geral' || String(p[6]) === dados.setor;
    });

    if (itensAlvo.length === 0) {
      throw new Error('Não existem produtos cadastrados para o escopo selecionado.');
    }

    const idInv = gerarId_('INV');
    const agora = agoraFormatado_();

    sheetInv.appendRow([
      idInv,
      String(dados.titulo).trim(),
      dados.tipo,
      setorFiltro,
      'Em Andamento',
      usuario.login,
      agora,
      '',
      itensAlvo.length,
      0,
      String(dados.observacoes || '').trim()
    ]);

    const linhasContagem = itensAlvo.map(function (p) {
      return [
        gerarId_('CNT'),
        idInv,
        String(p[0]),
        String(p[1]),
        String(p[4]),
        String(p[6]),
        Number(p[8]),
        '',
        0,
        0,
        '',
        '',
        ''
      ];
    });

    sheetCont.getRange(sheetCont.getLastRow() + 1, 1, linhasContagem.length, 13).setValues(linhasContagem);

    registrarHistorico_(ss, usuario.login, usuario.setor, 'Inventário', 'Abertura de Inventário', idInv, dados.titulo + ' (' + setorFiltro + ')');
    return { sucesso: true, id: idInv, totalItens: itensAlvo.length };
  });
}

function listarInventarios(loginSolicitante) {
  const ss = obterPlanilha_();
  validarUsuarioAtivo_(ss, loginSolicitante);
  const rows = lerTabela_(ss, 'INVENTARIOS');
  return rows.slice().reverse().map(function (r) {
    return {
      id: String(r[0]),
      titulo: String(r[1]),
      tipo: String(r[2]),
      setor: String(r[3]),
      status: String(r[4]),
      responsavelAbertura: String(r[5]),
      dataAbertura: String(r[6]),
      dataConclusao: String(r[7]),
      totalItens: Number(r[8]),
      divergencias: Number(r[9]),
      observacoes: String(r[10])
    };
  });
}

function obterContagensInventario(idInventario, loginSolicitante) {
  const ss = obterPlanilha_();
  validarUsuarioAtivo_(ss, loginSolicitante);
  const rows = lerTabela_(ss, 'CONTAGENS');
  return rows.filter(function (r) {
    return String(r[1]) === idInventario;
  }).map(function (r) {
    return {
      id: String(r[0]),
      idInventario: String(r[1]),
      idProduto: String(r[2]),
      codigoInterno: String(r[3]),
      descricao: String(r[4]),
      setor: String(r[5]),
      qtdSistema: Number(r[6]),
      qtdFisica: r[7] === '' ? null : Number(r[7]),
      divergencia: Number(r[8]),
      recontagem: Number(r[9] || 0),
      responsavel: String(r[10]),
      dataHora: String(r[11]),
      observacao: String(r[12])
    };
  });
}

function registrarContagem(payload, loginSolicitante) {
  if (!payload || !payload.idContagem || payload.qtdFisica === '' || isNaN(Number(payload.qtdFisica))) {
    throw new Error('Informe uma quantidade física válida.');
  }

  return executarComLock_(function () {
    const ss = obterPlanilha_();
    const usuario = validarUsuarioAtivo_(ss, loginSolicitante);
    const sheetCont = ss.getSheetByName('CONTAGENS');
    const sheetInv = ss.getSheetByName('INVENTARIOS');
    const rowsCont = lerTabela_(ss, 'CONTAGENS');

    let linha = -1;
    let idInventario = '';
    let qtdSistema = 0;
    let recontagemAtual = 0;
    let jaContado = false;
    let codigoInterno = '';

    for (let i = 0; i < rowsCont.length; i++) {
      if (String(rowsCont[i][0]) === payload.idContagem) {
        linha = i + 2;
        idInventario = String(rowsCont[i][1]);
        codigoInterno = String(rowsCont[i][3]);
        qtdSistema = Number(rowsCont[i][6]);
        jaContado = rowsCont[i][7] !== '';
        recontagemAtual = Number(rowsCont[i][9] || 0);
        break;
      }
    }
    if (linha === -1) throw new Error('Registro de contagem não encontrado.');

    const qtdFisica = Number(payload.qtdFisica);
    const divergencia = qtdFisica - qtdSistema;
    const novaRecontagem = jaContado ? recontagemAtual + 1 : 0;
    const agora = agoraFormatado_();

    sheetCont.getRange(linha, 8, 1, 6).setValues([[
      qtdFisica,
      divergencia,
      novaRecontagem,
      usuario.login,
      agora,
      String(payload.observacao || '').trim()
    ]]);

    // Atualiza contador de divergências no cabeçalho do inventário
    const todasContagens = lerTabela_(ss, 'CONTAGENS').filter(function (c) {
      return String(c[1]) === idInventario;
    });
    const totalDiv = todasContagens.filter(function (c) {
      return c[7] !== '' && Number(c[8]) !== 0;
    }).length;

    const invRows = lerTabela_(ss, 'INVENTARIOS');
    for (let j = 0; j < invRows.length; j++) {
      if (String(invRows[j][0]) === idInventario) {
        sheetInv.getRange(j + 2, 10).setValue(totalDiv);
        break;
      }
    }

    registrarHistorico_(
      ss,
      usuario.login,
      usuario.setor,
      'Inventário',
      jaContado ? 'Recontagem' : 'Contagem',
      codigoInterno,
      'Inv: ' + idInventario + ' | Física: ' + qtdFisica + ' | Divergência: ' + divergencia
    );

    return { sucesso: true, divergencia: divergencia, recontagem: novaRecontagem };
  });
}

function concluirInventario(idInventario, aplicarAjusteLivre, loginSolicitante) {
  return executarComLock_(function () {
    const ss = obterPlanilha_();
    const usuario = validarUsuarioAtivo_(ss, loginSolicitante);
    const sheetInv = ss.getSheetByName('INVENTARIOS');
    const sheetProd = ss.getSheetByName('PRODUTOS');
    const sheetMov = ss.getSheetByName('MOVIMENTACOES');
    const invRows = lerTabela_(ss, 'INVENTARIOS');

    let linhaInv = -1;
    for (let i = 0; i < invRows.length; i++) {
      if (String(invRows[i][0]) === idInventario) {
        linhaInv = i + 2;
        if (String(invRows[i][4]) === 'Concluído') {
          throw new Error('Este inventário já foi concluído.');
        }
        break;
      }
    }
    if (linhaInv === -1) throw new Error('Inventário não encontrado.');

    const contagens = lerTabela_(ss, 'CONTAGENS').filter(function (c) {
      return String(c[1]) === idInventario;
    });

    const pendentes = contagens.filter(function (c) { return c[7] === ''; });
    if (pendentes.length > 0) {
      throw new Error('Existem ' + pendentes.length + ' itens ainda sem contagem registrada.');
    }

    const agora = agoraFormatado_();
    let totalDivergencias = 0;
    const prodRows = lerTabela_(ss, 'PRODUTOS');

    contagens.forEach(function (c) {
      const div = Number(c[8]);
      if (div !== 0) {
        totalDivergencias++;
        if (aplicarAjusteLivre) {
          for (let pIdx = 0; pIdx < prodRows.length; pIdx++) {
            if (String(prodRows[pIdx][0]) === String(c[2])) {
              const novaQtd = Number(c[7]);
              sheetProd.getRange(pIdx + 2, 9).setValue(novaQtd);
              sheetProd.getRange(pIdx + 2, 14).setValue(agora);
              sheetMov.appendRow([
                gerarId_('MOV'),
                'Ajuste',
                String(c[2]),
                String(c[3]),
                String(c[4]),
                novaQtd,
                String(c[5]),
                String(c[5]),
                String(prodRows[pIdx][11]),
                String(prodRows[pIdx][11]),
                'Ajuste automático via inventário ' + idInventario,
                usuario.login,
                agora
              ]);
              break;
            }
          }
        }
      }
    });

    sheetInv.getRange(linhaInv, 5).setValue('Concluído');
    sheetInv.getRange(linhaInv, 8).setValue(agora);
    sheetInv.getRange(linhaInv, 10).setValue(totalDivergencias);

    registrarHistorico_(
      ss,
      usuario.login,
      usuario.setor,
      'Inventário',
      'Conclusão de Inventário',
      idInventario,
      'Divergências: ' + totalDivergencias + (aplicarAjusteLivre ? ' (Ajustes aplicados ao estoque)' : '')
    );

    return { sucesso: true, divergencias: totalDivergencias };
  });
}

/* ============================================================================
 * 6. INSPEÇÃO MENSAL POR SETOR
 * ============================================================================ */

function garantirInspecoesMes_(ss, mesAno) {
  const sheetInsp = ss.getSheetByName('INSPECOES');
  const sheetItens = ss.getSheetByName('INSPECOES_ITENS');
  const existentes = lerTabela_(ss, 'INSPECOES');
  const produtos = lerTabela_(ss, 'PRODUTOS');

  SETORES_OFICIAIS.forEach(function (setor) {
    const jaExiste = existentes.some(function (r) {
      return String(r[1]) === mesAno && String(r[2]) === setor;
    });
    if (!jaExiste) {
      const idInsp = gerarId_('INSP');
      const itensSetor = produtos.filter(function (p) { return String(p[6]) === setor; });
      sheetInsp.appendRow([
        idInsp,
        mesAno,
        setor,
        'Pendente',
        '',
        '',
        itensSetor.length,
        0,
        ''
      ]);

      if (itensSetor.length > 0) {
        const linhasItens = itensSetor.map(function (p) {
          return [
            gerarId_('INSP-IT'),
            idInsp,
            mesAno,
            setor,
            String(p[0]),
            String(p[1]),
            String(p[4]),
            'Pendente',
            '',
            '',
            '',
            ''
          ];
        });
        sheetItens.getRange(sheetItens.getLastRow() + 1, 1, linhasItens.length, 12).setValues(linhasItens);
      }
    }
  });
}

function obterPainelInspecoes(mesAno, loginSolicitante) {
  const mes = mesAno || mesAtualISO_();
  return executarComLock_(function () {
    const ss = obterPlanilha_();
    validarUsuarioAtivo_(ss, loginSolicitante);
    garantirInspecoesMes_(ss, mes);

    const rows = lerTabela_(ss, 'INSPECOES');
    const doMes = [];
    const historico = [];

    rows.forEach(function (r) {
      const obj = {
        id: String(r[0]),
        mesAno: String(r[1]),
        setor: String(r[2]),
        status: String(r[3]),
        responsavel: String(r[4]),
        dataHora: String(r[5]),
        totalItens: Number(r[6]),
        itensComProblema: Number(r[7]),
        observacoes: String(r[8])
      };
      if (obj.mesAno === mes) {
        doMes.push(obj);
      } else {
        historico.push(obj);
      }
    });

    return {
      mesReferencia: mes,
      inspecoesMes: doMes,
      historicoAnteriores: historico.reverse()
    };
  });
}

function obterItensInspecao(idInspecao, loginSolicitante) {
  const ss = obterPlanilha_();
  validarUsuarioAtivo_(ss, loginSolicitante);
  const rows = lerTabela_(ss, 'INSPECOES_ITENS');
  return rows.filter(function (r) {
    return String(r[1]) === idInspecao;
  }).map(function (r) {
    return {
      id: String(r[0]),
      idInspecao: String(r[1]),
      mesAno: String(r[2]),
      setor: String(r[3]),
      idProduto: String(r[4]),
      codigoInterno: String(r[5]),
      descricao: String(r[6]),
      condicao: String(r[7]),
      observacao: String(r[8]),
      foto: String(r[9]),
      responsavel: String(r[10]),
      dataHora: String(r[11])
    };
  });
}

function salvarItemInspecao(item, loginSolicitante) {
  if (!item || !item.id || !item.condicao) {
    throw new Error('Item e condição da inspeção são obrigatórios.');
  }

  return executarComLock_(function () {
    const ss = obterPlanilha_();
    const usuario = validarUsuarioAtivo_(ss, loginSolicitante);
    const sheetItens = ss.getSheetByName('INSPECOES_ITENS');
    const sheetInsp = ss.getSheetByName('INSPECOES');
    const rows = lerTabela_(ss, 'INSPECOES_ITENS');

    let linha = -1;
    let idInspecao = '';
    let codigoInterno = '';
    for (let i = 0; i < rows.length; i++) {
      if (String(rows[i][0]) === item.id) {
        linha = i + 2;
        idInspecao = String(rows[i][1]);
        codigoInterno = String(rows[i][5]);
        break;
      }
    }
    if (linha === -1) throw new Error('Item da inspeção não localizado.');

    const agora = agoraFormatado_();
    sheetItens.getRange(linha, 8, 1, 5).setValues([[
      item.condicao,
      String(item.observacao || '').trim(),
      String(item.foto || rows[linha - 2][9] || ''),
      usuario.login,
      agora
    ]]);

    // Recalcula quantidade de itens com problema na inspeção
    const itensDaInsp = lerTabela_(ss, 'INSPECOES_ITENS').filter(function (r) {
      return String(r[1]) === idInspecao;
    });
    const problemas = itensDaInsp.filter(function (r) {
      return String(r[7]) === 'Com Problema' || String(r[7]) === 'Crítico';
    }).length;

    const inspRows = lerTabela_(ss, 'INSPECOES');
    for (let j = 0; j < inspRows.length; j++) {
      if (String(inspRows[j][0]) === idInspecao) {
        sheetInsp.getRange(j + 2, 8).setValue(problemas);
        break;
      }
    }

    registrarHistorico_(
      ss,
      usuario.login,
      usuario.setor,
      'Inspeção Mensal',
      'Avaliação de Item',
      codigoInterno,
      'Inspeção ' + idInspecao + ' | Condição: ' + item.condicao
    );

    return { sucesso: true, itensComProblema: problemas };
  });
}

function concluirInspecao(idInspecao, observacoesGerais, loginSolicitante) {
  return executarComLock_(function () {
    const ss = obterPlanilha_();
    const usuario = validarUsuarioAtivo_(ss, loginSolicitante);
    const sheetInsp = ss.getSheetByName('INSPECOES');
    const inspRows = lerTabela_(ss, 'INSPECOES');

    let linha = -1;
    let setor = '';
    let mesAno = '';
    for (let i = 0; i < inspRows.length; i++) {
      if (String(inspRows[i][0]) === idInspecao) {
        linha = i + 2;
        mesAno = String(inspRows[i][1]);
        setor = String(inspRows[i][2]);
        break;
      }
    }
    if (linha === -1) throw new Error('Inspeção não localizada.');

    const itens = lerTabela_(ss, 'INSPECOES_ITENS').filter(function (r) {
      return String(r[1]) === idInspecao;
    });
    const pendentes = itens.filter(function (r) { return String(r[7]) === 'Pendente'; });
    if (pendentes.length > 0) {
      throw new Error('Ainda há ' + pendentes.length + ' itens pendentes de inspeção neste setor.');
    }

    const problemas = itens.filter(function (r) {
      return String(r[7]) === 'Com Problema' || String(r[7]) === 'Crítico';
    }).length;

    const agora = agoraFormatado_();
    sheetInsp.getRange(linha, 4, 1, 6).setValues([[
      'Concluída',
      usuario.login,
      agora,
      itens.length,
      problemas,
      String(observacoesGerais || '').trim()
    ]]);

    registrarHistorico_(
      ss,
      usuario.login,
      usuario.setor,
      'Inspeção Mensal',
      'Conclusão Mensal',
      idInspecao,
      'Setor: ' + setor + ' (' + mesAno + ') | Problemas: ' + problemas
    );

    return { sucesso: true, setor: setor, problemas: problemas };
  });
}

/* ============================================================================
 * 7. RELATÓRIOS E HISTÓRICO
 * ============================================================================ */

function gerarRelatorio(tipo, filtros, loginSolicitante) {
  const ss = obterPlanilha_();
  validarUsuarioAtivo_(ss, loginSolicitante);
  const f = filtros || {};

  if (tipo === 'inventario_geral' || tipo === 'inventario_setor') {
    let prods = lerTabela_(ss, 'PRODUTOS').map(mapearProduto_);
    if (tipo === 'inventario_setor' && f.setor) {
      prods = prods.filter(function (p) { return p.setor === f.setor; });
    }
    return {
      titulo: tipo === 'inventario_geral' ? 'Relatório de Inventário Geral' : 'Relatório de Inventário — Setor ' + (f.setor || 'Todos'),
      colunas: ['Código Interno', 'EAN', 'Descrição', 'Categoria', 'Setor', 'Localização', 'Quantidade', 'Unidade', 'Status'],
      linhas: prods.map(function (p) {
        return [p.codigoInterno, p.codigoEan, p.descricao, p.categoria, p.setor, p.localizacao, p.quantidade, p.unidade, p.status];
      })
    };
  }

  if (tipo === 'divergencias') {
    const conts = lerTabela_(ss, 'CONTAGENS').filter(function (c) {
      return c[7] !== '' && Number(c[8]) !== 0;
    });
    return {
      titulo: 'Relatório de Divergências de Inventário',
      colunas: ['ID Inventário', 'Código', 'Descrição', 'Setor', 'Qtd Sistema', 'Qtd Física', 'Divergência', 'Recontagens', 'Responsável', 'Data/Hora'],
      linhas: conts.map(function (c) {
        return [String(c[1]), String(c[3]), String(c[4]), String(c[5]), Number(c[6]), Number(c[7]), Number(c[8]), Number(c[9]), String(c[10]), String(c[11])];
      })
    };
  }

  if (tipo === 'movimentacoes') {
    const movs = lerTabela_(ss, 'MOVIMENTACOES').slice().reverse();
    return {
      titulo: 'Relatório de Movimentações de Estoque',
      colunas: ['Data/Hora', 'Tipo', 'Código', 'Descrição', 'Quantidade', 'Origem', 'Destino', 'Status Novo', 'Motivo', 'Responsável'],
      linhas: movs.map(function (m) {
        return [String(m[12]), String(m[1]), String(m[3]), String(m[4]), Number(m[5]), String(m[6]), String(m[7]), String(m[9]), String(m[10]), String(m[11])];
      })
    };
  }

  if (tipo === 'inspecoes_mensais') {
    const insps = lerTabela_(ss, 'INSPECOES').slice().reverse();
    return {
      titulo: 'Relatório de Inspeções Mensais por Setor',
      colunas: ['Mês/Ano', 'Setor', 'Status', 'Responsável', 'Data/Hora', 'Total Itens', 'Com Problema', 'Observações'],
      linhas: insps.map(function (i) {
        return [String(i[1]), String(i[2]), String(i[3]), String(i[4]), String(i[5]), Number(i[6]), Number(i[7]), String(i[8])];
      })
    };
  }

  if (tipo === 'bloqueados' || tipo === 'disponiveis') {
    const alvoStatus = tipo === 'bloqueados' ? 'Bloqueado' : 'Disponível';
    const prods = lerTabela_(ss, 'PRODUTOS').map(mapearProduto_).filter(function (p) {
      return p.status === alvoStatus;
    });
    return {
      titulo: tipo === 'bloqueados' ? 'Relatório de Materiais Bloqueados' : 'Relatório de Materiais Disponíveis',
      colunas: ['Código Interno', 'EAN', 'Descrição', 'Setor', 'Localização', 'Quantidade', 'Unidade', 'Atualizado Em', 'Responsável'],
      linhas: prods.map(function (p) {
        return [p.codigoInterno, p.codigoEan, p.descricao, p.setor, p.localizacao, p.quantidade, p.unidade, p.atualizadoEm, p.responsavel];
      })
    };
  }

  if (tipo === 'historico_responsaveis') {
    const hist = lerTabela_(ss, 'HISTORICO').slice().reverse();
    return {
      titulo: 'Relatório de Histórico de Responsáveis e Operações',
      colunas: ['Data/Hora', 'Usuário', 'Setor', 'Módulo', 'Ação', 'Referência', 'Detalhes'],
      linhas: hist.map(function (h) {
        return [String(h[1]), String(h[2]), String(h[3]), String(h[4]), String(h[5]), String(h[6]), String(h[7])];
      })
    };
  }

  throw new Error('Tipo de relatório não reconhecido.');
}
