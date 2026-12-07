import { useState, useEffect, useCallback } from 'react';
import {
  Usuario,
  Produto,
  Inventario,
  ContagemItem,
  Movimentacao,
  InspecaoMensal,
  InspecaoItem,
  RegistroHistorico,
  Setor,
  SETORES,
  TipoMovimentacao,
  CondicaoInspecao,
  PerfilUsuario,
  DatabaseState
} from '../types';

const STORAGE_KEY = 'sg_inventario_db_v1';

export async function sha256Salted(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

function nowFormatted(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function currentMonthISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function genId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
}

async function createSeedDatabase(): Promise<DatabaseState> {
  const agora = nowFormatted();
  const mesAtual = currentMonthISO();
  const adminSalt = 'sg9a8b7c6d5e4f3a';
  const adminHash = await sha256Salted('SaintGobain@2026', adminSalt);
  const opSalt = 'sg1f2e3d4c5b6a79';
  const opHash = await sha256Salted('Qualidade@2026', opSalt);

  const usuarios: Usuario[] = [
    {
      id: 'USR-0001',
      nome: 'Carlos Eduardo Mendes',
      login: 'admin',
      email: 'carlos.mendes@saint-gobain.local',
      setor: 'Almoxarifado',
      perfil: 'Administrador',
      salt: adminSalt,
      senhaHash: adminHash,
      ativo: true,
      criadoEm: agora,
      ultimoAcesso: agora
    },
    {
      id: 'USR-0002',
      nome: 'Mariana Oliveira Silva',
      login: 'mariana.qualidade',
      email: 'mariana.silva@saint-gobain.local',
      setor: 'Qualidade',
      perfil: 'Gestor',
      salt: opSalt,
      senhaHash: opHash,
      ativo: true,
      criadoEm: agora,
      ultimoAcesso: ''
    }
  ];

  const produtos: Produto[] = [
    {
      id: 'PRD-0001',
      codigoInterno: 'SG-ISO-1042',
      codigoEan: '7891234500112',
      qrCode: 'QR-SG-ISO-1042',
      descricao: 'Lã de Vidro Isover Wallfelt 50mm (Rolo 15m²)',
      categoria: 'Isolamento Térmico',
      setor: 'Almoxarifado',
      localizacao: 'Rua A - Prateleira 02',
      quantidade: 48,
      unidade: 'RL',
      foto: '/src/assets/images/prod_glass_wool_1796627095770.jpg',
      status: 'Disponível',
      criadoEm: agora,
      atualizadoEm: agora,
      responsavel: 'admin'
    },
    {
      id: 'PRD-0002',
      codigoInterno: 'SG-PLA-2088',
      codigoEan: '7891234500228',
      qrCode: 'QR-SG-PLA-2088',
      descricao: 'Placa de Gesso Acartonado Placo ST 12,5mm',
      categoria: 'Drywall',
      setor: 'Produção',
      localizacao: 'Doca B - Pilha 05',
      quantidade: 120,
      unidade: 'UN',
      foto: '/src/assets/images/prod_gypsum_board_1796627095427.jpg',
      status: 'Disponível',
      criadoEm: agora,
      atualizadoEm: agora,
      responsavel: 'admin'
    },
    {
      id: 'PRD-0003',
      codigoInterno: 'SG-NOR-3310',
      codigoEan: '7891234500334',
      qrCode: 'QR-SG-NOR-3310',
      descricao: 'Disco de Corte Abrasivo Norton 7" BNA12 Inox',
      categoria: 'Abrasivos',
      setor: 'Manutenção',
      localizacao: 'Gaveteiro M-04',
      quantidade: 85,
      unidade: 'PC',
      foto: '/src/assets/images/prod_abrasive_disc_1796627096113.jpg',
      status: 'Disponível',
      criadoEm: agora,
      atualizadoEm: agora,
      responsavel: 'admin'
    },
    {
      id: 'PRD-0004',
      codigoInterno: 'SG-QUA-4105',
      codigoEan: '7891234500440',
      qrCode: 'QR-SG-QUA-4105',
      descricao: 'Manômetro Industrial Inox 0-16 Bar Flange DN25',
      categoria: 'Instrumentação',
      setor: 'Qualidade',
      localizacao: 'Laboratório Q-01',
      quantidade: 6,
      unidade: 'UN',
      foto: '/src/assets/images/prod_industrial_valve_1796627096814.jpg',
      status: 'Bloqueado',
      criadoEm: agora,
      atualizadoEm: agora,
      responsavel: 'mariana.qualidade'
    },
    {
      id: 'PRD-0005',
      codigoInterno: 'SG-QUA-4210',
      codigoEan: '7891234500556',
      qrCode: 'QR-SG-QUA-4210',
      descricao: 'Paquímetro Digital Mitutoyo 200mm Certificado RBC',
      categoria: 'Metrologia',
      setor: 'Qualidade',
      localizacao: 'Armário Metrologia Q-03',
      quantidade: 12,
      unidade: 'UN',
      foto: '',
      status: 'Disponível',
      criadoEm: agora,
      atualizadoEm: agora,
      responsavel: 'mariana.qualidade'
    },
    {
      id: 'PRD-0006',
      codigoInterno: 'SG-ALM-5090',
      codigoEan: '7891234500662',
      qrCode: 'QR-SG-ALM-5090',
      descricao: 'Argamassa Colante Quartzolit AC-III Cinza 20kg',
      categoria: 'Argamassas',
      setor: 'Almoxarifado',
      localizacao: 'Rua C - Palete 11',
      quantidade: 240,
      unidade: 'SC',
      foto: '',
      status: 'Disponível',
      criadoEm: agora,
      atualizadoEm: agora,
      responsavel: 'admin'
    }
  ];

  const inventarios: Inventario[] = [
    {
      id: 'INV-2026-01',
      titulo: 'Inventário Cíclico — Almoxarifado Central',
      tipo: 'Setor',
      setor: 'Almoxarifado',
      status: 'Em Andamento',
      responsavelAbertura: 'admin',
      dataAbertura: agora,
      dataConclusao: '',
      totalItens: 2,
      divergencias: 1,
      observacoes: 'Conferência programada de isolamento e argamassas.'
    }
  ];

  const contagens: ContagemItem[] = [
    {
      id: 'CNT-0001',
      idInventario: 'INV-2026-01',
      idProduto: 'PRD-0001',
      codigoInterno: 'SG-ISO-1042',
      descricao: 'Lã de Vidro Isover Wallfelt 50mm (Rolo 15m²)',
      setor: 'Almoxarifado',
      qtdSistema: 48,
      qtdFisica: 46,
      divergencia: -2,
      recontagem: 0,
      responsavel: 'admin',
      dataHora: agora,
      observacao: 'Dois rolos com embalagem avariada segregados.'
    },
    {
      id: 'CNT-0002',
      idInventario: 'INV-2026-01',
      idProduto: 'PRD-0006',
      codigoInterno: 'SG-ALM-5090',
      descricao: 'Argamassa Colante Quartzolit AC-III Cinza 20kg',
      setor: 'Almoxarifado',
      qtdSistema: 240,
      qtdFisica: null,
      divergencia: 0,
      recontagem: 0,
      responsavel: '',
      dataHora: '',
      observacao: ''
    }
  ];

  const movimentacoes: Movimentacao[] = [
    {
      id: 'MOV-0001',
      tipo: 'Entrada',
      idProduto: 'PRD-0002',
      codigoInterno: 'SG-PLA-2088',
      descricao: 'Placa de Gesso Acartonado Placo ST 12,5mm',
      quantidade: 120,
      setorOrigem: 'Produção',
      setorDestino: 'Produção',
      statusAnterior: 'Disponível',
      statusNovo: 'Disponível',
      motivo: 'Recebimento de lote de produção linha 2',
      responsavel: 'admin',
      dataHora: agora
    },
    {
      id: 'MOV-0002',
      tipo: 'Bloqueio',
      idProduto: 'PRD-0004',
      codigoInterno: 'SG-QUA-4105',
      descricao: 'Manômetro Industrial Inox 0-16 Bar Flange DN25',
      quantidade: 6,
      setorOrigem: 'Qualidade',
      setorDestino: 'Qualidade',
      statusAnterior: 'Disponível',
      statusNovo: 'Bloqueado',
      motivo: 'Aguardando certificado de calibração anual',
      responsavel: 'mariana.qualidade',
      dataHora: agora
    }
  ];

  const inspecoes: InspecaoMensal[] = [];
  const inspecoesItens: InspecaoItem[] = [];

  SETORES.forEach((setor, idx) => {
    const itensSetor = produtos.filter((p) => p.setor === setor);
    const idInsp = `INSP-${mesAtual}-${idx + 1}`;
    const concluida = setor === 'Qualidade';
    inspecoes.push({
      id: idInsp,
      mesAno: mesAtual,
      setor,
      status: concluida ? 'Concluída' : 'Pendente',
      responsavel: concluida ? 'mariana.qualidade' : '',
      dataHora: concluida ? agora : '',
      totalItens: itensSetor.length,
      itensComProblema: concluida ? 1 : 0,
      observacoes: concluida ? 'Manômetro SG-QUA-4105 mantido em quarentena até recalibração.' : ''
    });

    itensSetor.forEach((p, pIdx) => {
      const comProblema = concluida && p.codigoInterno === 'SG-QUA-4105';
      inspecoesItens.push({
        id: `INSP-IT-${idx + 1}-${pIdx + 1}`,
        idInspecao: idInsp,
        mesAno: mesAtual,
        setor,
        idProduto: p.id,
        codigoInterno: p.codigoInterno,
        descricao: p.descricao,
        condicao: concluida ? (comProblema ? 'Com Problema' : 'Conforme') : 'Pendente',
        observacao: comProblema ? 'Vencimento do selo de calibração.' : '',
        foto: '',
        responsavel: concluida ? 'mariana.qualidade' : '',
        dataHora: concluida ? agora : ''
      });
    });
  });

  // Histórico de mês anterior para demonstração
  const dPrev = new Date();
  dPrev.setMonth(dPrev.getMonth() - 1);
  const mesAnterior = `${dPrev.getFullYear()}-${String(dPrev.getMonth() + 1).padStart(2, '0')}`;
  SETORES.forEach((setor, idx) => {
    inspecoes.push({
      id: `INSP-${mesAnterior}-${idx + 1}`,
      mesAno: mesAnterior,
      setor,
      status: 'Concluída',
      responsavel: 'admin',
      dataHora: `25/${mesAnterior.slice(5)}/${mesAnterior.slice(0, 4)} 16:40:00`,
      totalItens: produtos.filter((p) => p.setor === setor).length,
      itensComProblema: 0,
      observacoes: 'Inspeção mensal concluída sem não conformidades.'
    });
  });

  const historico: RegistroHistorico[] = [
    {
      id: 'HIS-0001',
      dataHora: agora,
      usuario: 'admin',
      setor: 'Almoxarifado',
      modulo: 'Setup',
      acao: 'Inicialização',
      referencia: 'BASE_INICIAL',
      detalhes: 'Catálogo Saint-Gobain e setores configurados.'
    },
    {
      id: 'HIS-0002',
      dataHora: agora,
      usuario: 'mariana.qualidade',
      setor: 'Qualidade',
      modulo: 'Inspeção Mensal',
      acao: 'Conclusão Mensal',
      referencia: `INSP-${mesAtual}-1`,
      detalhes: 'Inspeção de Qualidade finalizada com 1 item com problema.'
    }
  ];

  return {
    usuarios,
    produtos,
    inventarios,
    contagens,
    movimentacoes,
    inspecoes,
    inspecoesItens,
    historico
  };
}

export function useInventoryStore() {
  const [db, setDb] = useState<DatabaseState | null>(null);
  const [usuarioLogado, setUsuarioLogado] = useState<Omit<Usuario, 'salt' | 'senhaHash'> | null>(null);

  useEffect(() => {
    async function init() {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        try {
          setDb(JSON.parse(raw));
          return;
        } catch {
          // Recria se corrompido
        }
      }
      const seeded = await createSeedDatabase();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      setDb(seeded);
    }
    init();
  }, []);

  const persist = useCallback((updater: (prev: DatabaseState) => DatabaseState) => {
    setDb((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const autenticar = async (login: string, senha: string) => {
    if (!db) throw new Error('Base de dados carregando.');
    const norm = login.trim().toLowerCase();
    const user = db.usuarios.find((u) => u.login.toLowerCase() === norm);
    if (!user) throw new Error('Usuário ou senha inválidos.');
    if (!user.ativo) throw new Error('Usuário desativado. Contate o administrador.');

    const hash = await sha256Salted(senha, user.salt);
    if (hash !== user.senhaHash) {
      throw new Error('Credenciais inválidas.');
    }

    const agora = nowFormatted();
    persist((prev) => ({
      ...prev,
      usuarios: prev.usuarios.map((u) => (u.id === user.id ? { ...u, ultimoAcesso: agora } : u)),
      historico: [
        {
          id: genId('HIS'),
          dataHora: agora,
          usuario: user.login,
          setor: user.setor,
          modulo: 'Autenticação',
          acao: 'Login Realizado',
          referencia: user.id,
          detalhes: 'Acesso autenticado com sucesso'
        },
        ...prev.historico
      ]
    }));

    const { salt: _s, senhaHash: _h, ...publicUser } = user;
    setUsuarioLogado({ ...publicUser, ultimoAcesso: agora });
  };

  const cadastrarUsuario = async (dados: {
    nome: string;
    login: string;
    email: string;
    setor: Setor;
    perfil: PerfilUsuario;
    senha: string;
  }) => {
    if (!db) throw new Error('Sistema não inicializado.');
    const loginNorm = dados.login.trim().toLowerCase();
    if (!loginNorm || !dados.nome.trim() || dados.senha.length < 6) {
      throw new Error('Preencha todos os campos obrigatórios (senha mín. 6 caracteres).');
    }
    if (db.usuarios.some((u) => u.login.toLowerCase() === loginNorm)) {
      throw new Error(`Já existe um usuário com o login "${loginNorm}".`);
    }

    const salt = Array.from(crypto.getRandomValues(new Uint8Array(8)))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    const senhaHash = await sha256Salted(dados.senha, salt);
    const agora = nowFormatted();
    const novo: Usuario = {
      id: genId('USR'),
      nome: dados.nome.trim(),
      login: loginNorm,
      email: dados.email.trim(),
      setor: dados.setor,
      perfil: dados.perfil,
      salt,
      senhaHash,
      ativo: true,
      criadoEm: agora,
      ultimoAcesso: ''
    };

    persist((prev) => ({
      ...prev,
      usuarios: [...prev.usuarios, novo],
      historico: [
        {
          id: genId('HIS'),
          dataHora: agora,
          usuario: usuarioLogado ? usuarioLogado.login : loginNorm,
          setor: dados.setor,
          modulo: 'Usuários',
          acao: 'Cadastro de Usuário',
          referencia: novo.id,
          detalhes: `Novo usuário ${loginNorm} (${dados.perfil})`
        },
        ...prev.historico
      ]
    }));
  };

  const alternarStatusUsuario = (idUsuario: string, ativo: boolean) => {
    if (!usuarioLogado) return;
    if (usuarioLogado.id === idUsuario && !ativo) {
      throw new Error('Não é possível desativar o próprio usuário logado.');
    }
    const agora = nowFormatted();
    persist((prev) => ({
      ...prev,
      usuarios: prev.usuarios.map((u) => (u.id === idUsuario ? { ...u, ativo } : u)),
      historico: [
        {
          id: genId('HIS'),
          dataHora: agora,
          usuario: usuarioLogado.login,
          setor: usuarioLogado.setor,
          modulo: 'Usuários',
          acao: ativo ? 'Ativação' : 'Desativação',
          referencia: idUsuario,
          detalhes: `Status alterado para ${ativo ? 'Ativo' : 'Inativo'}`
        },
        ...prev.historico
      ]
    }));
  };

  const salvarProduto = (produto: Omit<Produto, 'id' | 'criadoEm' | 'atualizadoEm' | 'responsavel'> & { id?: string }) => {
    if (!db || !usuarioLogado) throw new Error('Sessão inválida.');
    const codInt = produto.codigoInterno.trim().toUpperCase();
    const ean = produto.codigoEan.trim();
    const qr = (produto.qrCode || `QR-${codInt}`).trim();

    if (!codInt || !produto.descricao.trim()) {
      throw new Error('Código interno e descrição são obrigatórios.');
    }

    const dupCod = db.produtos.find((p) => p.codigoInterno.toUpperCase() === codInt && p.id !== produto.id);
    if (dupCod) throw new Error(`Código interno "${codInt}" já cadastrado.`);

    if (ean) {
      const dupEan = db.produtos.find((p) => p.codigoEan === ean && p.id !== produto.id);
      if (dupEan) throw new Error(`Código EAN "${ean}" já cadastrado em outro item.`);
    }

    const agora = nowFormatted();
    if (produto.id) {
      persist((prev) => ({
        ...prev,
        produtos: prev.produtos.map((p) =>
          p.id === produto.id
            ? {
                ...p,
                ...produto,
                codigoInterno: codInt,
                codigoEan: ean,
                qrCode: qr,
                atualizadoEm: agora,
                responsavel: usuarioLogado.login
              }
            : p
        ),
        historico: [
          {
            id: genId('HIS'),
            dataHora: agora,
            usuario: usuarioLogado.login,
            setor: usuarioLogado.setor,
            modulo: 'Produtos',
            acao: 'Atualização de Produto',
            referencia: codInt,
            detalhes: produto.descricao
          },
          ...prev.historico
        ]
      }));
    } else {
      const novo: Produto = {
        ...produto,
        id: genId('PRD'),
        codigoInterno: codInt,
        codigoEan: ean,
        qrCode: qr,
        criadoEm: agora,
        atualizadoEm: agora,
        responsavel: usuarioLogado.login
      };
      persist((prev) => ({
        ...prev,
        produtos: [novo, ...prev.produtos],
        historico: [
          {
            id: genId('HIS'),
            dataHora: agora,
            usuario: usuarioLogado.login,
            setor: usuarioLogado.setor,
            modulo: 'Produtos',
            acao: 'Cadastro de Produto',
            referencia: codInt,
            detalhes: produto.descricao
          },
          ...prev.historico
        ]
      }));
    }
  };

  const registrarMovimentacao = (dados: {
    idProduto: string;
    tipo: TipoMovimentacao;
    quantidade: number;
    setorDestino?: Setor;
    motivo: string;
  }) => {
    if (!db || !usuarioLogado) throw new Error('Sessão inválida.');
    const prod = db.produtos.find((p) => p.id === dados.idProduto);
    if (!prod) throw new Error('Material não encontrado.');

    let novaQtd = prod.quantidade;
    let novoSetor = prod.setor;
    let novoStatus = prod.status;

    if (dados.tipo === 'Entrada') {
      if (dados.quantidade <= 0) throw new Error('Informe quantidade maior que zero.');
      novaQtd += dados.quantidade;
    } else if (dados.tipo === 'Saída') {
      if (prod.status === 'Bloqueado') throw new Error('Material bloqueado não pode sofrer saída.');
      if (dados.quantidade <= 0 || dados.quantidade > prod.quantidade) {
        throw new Error('Quantidade inválida ou saldo insuficiente.');
      }
      novaQtd -= dados.quantidade;
    } else if (dados.tipo === 'Transferência') {
      if (!dados.setorDestino) throw new Error('Selecione o setor de destino.');
      novoSetor = dados.setorDestino;
    } else if (dados.tipo === 'Ajuste') {
      if (dados.quantidade < 0) throw new Error('Quantidade inválida.');
      novaQtd = dados.quantidade;
    } else if (dados.tipo === 'Bloqueio') {
      novoStatus = 'Bloqueado';
    } else if (dados.tipo === 'Desbloqueio') {
      novoStatus = 'Disponível';
    }

    const agora = nowFormatted();
    const mov: Movimentacao = {
      id: genId('MOV'),
      tipo: dados.tipo,
      idProduto: prod.id,
      codigoInterno: prod.codigoInterno,
      descricao: prod.descricao,
      quantidade: dados.quantidade,
      setorOrigem: prod.setor,
      setorDestino: novoSetor,
      statusAnterior: prod.status,
      statusNovo: novoStatus,
      motivo: dados.motivo.trim(),
      responsavel: usuarioLogado.login,
      dataHora: agora
    };

    persist((prev) => ({
      ...prev,
      produtos: prev.produtos.map((p) =>
        p.id === prod.id
          ? { ...p, quantidade: novaQtd, setor: novoSetor, status: novoStatus, atualizadoEm: agora }
          : p
      ),
      movimentacoes: [mov, ...prev.movimentacoes],
      historico: [
        {
          id: genId('HIS'),
          dataHora: agora,
          usuario: usuarioLogado.login,
          setor: usuarioLogado.setor,
          modulo: 'Estoque',
          acao: dados.tipo,
          referencia: prod.codigoInterno,
          detalhes: `Qtd: ${prod.quantidade} → ${novaQtd} · Setor: ${novoSetor} · Status: ${novoStatus}`
        },
        ...prev.historico
      ]
    }));
  };

  const criarInventario = (dados: { titulo: string; tipo: 'Geral' | 'Setor'; setor?: Setor; observacoes: string }) => {
    if (!db || !usuarioLogado) throw new Error('Sessão inválida.');
    const itensAlvo = db.produtos.filter((p) => dados.tipo === 'Geral' || p.setor === dados.setor);
    if (itensAlvo.length === 0) throw new Error('Nenhum produto encontrado para o escopo selecionado.');

    const agora = nowFormatted();
    const idInv = genId('INV');
    const novoInv: Inventario = {
      id: idInv,
      titulo: dados.titulo.trim(),
      tipo: dados.tipo,
      setor: dados.tipo === 'Geral' ? 'Todos' : (dados.setor || 'Todos'),
      status: 'Em Andamento',
      responsavelAbertura: usuarioLogado.login,
      dataAbertura: agora,
      dataConclusao: '',
      totalItens: itensAlvo.length,
      divergencias: 0,
      observacoes: dados.observacoes.trim()
    };

    const novasContagens: ContagemItem[] = itensAlvo.map((p) => ({
      id: genId('CNT'),
      idInventario: idInv,
      idProduto: p.id,
      codigoInterno: p.codigoInterno,
      descricao: p.descricao,
      setor: p.setor,
      qtdSistema: p.quantidade,
      qtdFisica: null,
      divergencia: 0,
      recontagem: 0,
      responsavel: '',
      dataHora: '',
      observacao: ''
    }));

    persist((prev) => ({
      ...prev,
      inventarios: [novoInv, ...prev.inventarios],
      contagens: [...prev.contagens, ...novasContagens],
      historico: [
        {
          id: genId('HIS'),
          dataHora: agora,
          usuario: usuarioLogado.login,
          setor: usuarioLogado.setor,
          modulo: 'Inventário',
          acao: 'Abertura de Inventário',
          referencia: idInv,
          detalhes: `${novoInv.titulo} (${novoInv.setor})`
        },
        ...prev.historico
      ]
    }));

    return idInv;
  };

  const registrarContagem = (idContagem: string, qtdFisica: number, observacao: string) => {
    if (!db || !usuarioLogado) throw new Error('Sessão inválida.');
    const alvo = db.contagens.find((c) => c.id === idContagem);
    if (!alvo) throw new Error('Item de contagem não localizado.');

    const agora = nowFormatted();
    const divergencia = qtdFisica - alvo.qtdSistema;
    const jaContado = alvo.qtdFisica !== null;
    const novaRecontagem = jaContado ? alvo.recontagem + 1 : 0;

    persist((prev) => {
      const contagensAtualizadas = prev.contagens.map((c) =>
        c.id === idContagem
          ? {
              ...c,
              qtdFisica,
              divergencia,
              recontagem: novaRecontagem,
              responsavel: usuarioLogado.login,
              dataHora: agora,
              observacao: observacao.trim()
            }
          : c
      );

      const totalDiv = contagensAtualizadas.filter(
        (c) => c.idInventario === alvo.idInventario && c.qtdFisica !== null && c.divergencia !== 0
      ).length;

      return {
        ...prev,
        contagens: contagensAtualizadas,
        inventarios: prev.inventarios.map((inv) =>
          inv.id === alvo.idInventario ? { ...inv, divergencias: totalDiv } : inv
        ),
        historico: [
          {
            id: genId('HIS'),
            dataHora: agora,
            usuario: usuarioLogado.login,
            setor: usuarioLogado.setor,
            modulo: 'Inventário',
            acao: jaContado ? 'Recontagem' : 'Contagem',
            referencia: alvo.codigoInterno,
            detalhes: `Física: ${qtdFisica} · Sistema: ${alvo.qtdSistema} · Divergência: ${divergencia}`
          },
          ...prev.historico
        ]
      };
    });
  };

  const concluirInventario = (idInventario: string, aplicarAjusteLivre: boolean) => {
    if (!db || !usuarioLogado) throw new Error('Sessão inválida.');
    const contagensInv = db.contagens.filter((c) => c.idInventario === idInventario);
    const pendentes = contagensInv.filter((c) => c.qtdFisica === null);
    if (pendentes.length > 0) {
      throw new Error(`Existem ${pendentes.length} itens sem contagem registrada.`);
    }

    const agora = nowFormatted();
    const totalDiv = contagensInv.filter((c) => c.divergencia !== 0).length;

    persist((prev) => {
      let produtosAtualizados = [...prev.produtos];
      const novasMovs: Movimentacao[] = [];

      if (aplicarAjusteLivre) {
        contagensInv.forEach((c) => {
          if (c.divergencia !== 0 && c.qtdFisica !== null) {
            const pIdx = produtosAtualizados.findIndex((p) => p.id === c.idProduto);
            if (pIdx !== -1) {
              const p = produtosAtualizados[pIdx];
              produtosAtualizados[pIdx] = { ...p, quantidade: c.qtdFisica, atualizadoEm: agora };
              novasMovs.push({
                id: genId('MOV'),
                tipo: 'Ajuste',
                idProduto: p.id,
                codigoInterno: p.codigoInterno,
                descricao: p.descricao,
                quantidade: c.qtdFisica,
                setorOrigem: p.setor,
                setorDestino: p.setor,
                statusAnterior: p.status,
                statusNovo: p.status,
                motivo: `Ajuste livre via inventário ${idInventario}`,
                responsavel: usuarioLogado.login,
                dataHora: agora
              });
            }
          }
        });
      }

      return {
        ...prev,
        produtos: produtosAtualizados,
        movimentacoes: [...novasMovs, ...prev.movimentacoes],
        inventarios: prev.inventarios.map((inv) =>
          inv.id === idInventario
            ? { ...inv, status: 'Concluído', dataConclusao: agora, divergencias: totalDiv }
            : inv
        ),
        historico: [
          {
            id: genId('HIS'),
            dataHora: agora,
            usuario: usuarioLogado.login,
            setor: usuarioLogado.setor,
            modulo: 'Inventário',
            acao: 'Conclusão de Inventário',
            referencia: idInventario,
            detalhes: `Divergências: ${totalDiv}${aplicarAjusteLivre ? ' (Ajustes aplicados)' : ''}`
          },
          ...prev.historico
        ]
      };
    });
  };

  const garantirInspecoesDoMes = useCallback(
    (mesAno: string) => {
      if (!db) return;
      const faltantes = SETORES.filter(
        (setor) => !db.inspecoes.some((i) => i.mesAno === mesAno && i.setor === setor)
      );
      if (faltantes.length === 0) return;

      persist((prev) => {
        const novasInsp: InspecaoMensal[] = [];
        const novosItens: InspecaoItem[] = [];

        faltantes.forEach((setor) => {
          const idInsp = genId('INSP');
          const itensSetor = prev.produtos.filter((p) => p.setor === setor);
          novasInsp.push({
            id: idInsp,
            mesAno,
            setor,
            status: 'Pendente',
            responsavel: '',
            dataHora: '',
            totalItens: itensSetor.length,
            itensComProblema: 0,
            observacoes: ''
          });
          itensSetor.forEach((p) => {
            novosItens.push({
              id: genId('INSP-IT'),
              idInspecao: idInsp,
              mesAno,
              setor,
              idProduto: p.id,
              codigoInterno: p.codigoInterno,
              descricao: p.descricao,
              condicao: 'Pendente',
              observacao: '',
              foto: '',
              responsavel: '',
              dataHora: ''
            });
          });
        });

        return {
          ...prev,
          inspecoes: [...novasInsp, ...prev.inspecoes],
          inspecoesItens: [...prev.inspecoesItens, ...novosItens]
        };
      });
    },
    [db, persist]
  );

  const salvarItemInspecao = (idItem: string, condicao: CondicaoInspecao, observacao: string, foto: string) => {
    if (!db || !usuarioLogado) throw new Error('Sessão inválida.');
    const item = db.inspecoesItens.find((it) => it.id === idItem);
    if (!item) throw new Error('Item de inspeção não localizado.');
    const agora = nowFormatted();

    persist((prev) => {
      const itensAtualizados = prev.inspecoesItens.map((it) =>
        it.id === idItem
          ? {
              ...it,
              condicao,
              observacao: observacao.trim(),
              foto: foto || it.foto,
              responsavel: usuarioLogado.login,
              dataHora: agora
            }
          : it
      );

      const problemas = itensAtualizados.filter(
        (it) => it.idInspecao === item.idInspecao && (it.condicao === 'Com Problema' || it.condicao === 'Crítico')
      ).length;

      return {
        ...prev,
        inspecoesItens: itensAtualizados,
        inspecoes: prev.inspecoes.map((insp) =>
          insp.id === item.idInspecao ? { ...insp, itensComProblema: problemas } : insp
        ),
        historico: [
          {
            id: genId('HIS'),
            dataHora: agora,
            usuario: usuarioLogado.login,
            setor: usuarioLogado.setor,
            modulo: 'Inspeção Mensal',
            acao: 'Avaliação de Item',
            referencia: item.codigoInterno,
            detalhes: `Setor ${item.setor} (${item.mesAno}) · Condição: ${condicao}`
          },
          ...prev.historico
        ]
      };
    });
  };

  const concluirInspecao = (idInspecao: string, observacoesGerais: string) => {
    if (!db || !usuarioLogado) throw new Error('Sessão inválida.');
    const insp = db.inspecoes.find((i) => i.id === idInspecao);
    if (!insp) throw new Error('Inspeção não localizada.');

    const itens = db.inspecoesItens.filter((it) => it.idInspecao === idInspecao);
    const pendentes = itens.filter((it) => it.condicao === 'Pendente');
    if (pendentes.length > 0) {
      throw new Error(`Ainda há ${pendentes.length} itens pendentes de avaliação.`);
    }

    const problemas = itens.filter((it) => it.condicao === 'Com Problema' || it.condicao === 'Crítico').length;
    const agora = nowFormatted();

    persist((prev) => ({
      ...prev,
      inspecoes: prev.inspecoes.map((i) =>
        i.id === idInspecao
          ? {
              ...i,
              status: 'Concluída',
              responsavel: usuarioLogado.login,
              dataHora: agora,
              totalItens: itens.length,
              itensComProblema: problemas,
              observacoes: observacoesGerais.trim()
            }
          : i
      ),
      historico: [
        {
          id: genId('HIS'),
          dataHora: agora,
          usuario: usuarioLogado.login,
          setor: usuarioLogado.setor,
          modulo: 'Inspeção Mensal',
          acao: 'Conclusão Mensal',
          referencia: idInspecao,
          detalhes: `Setor ${insp.setor} (${insp.mesAno}) concluído com ${problemas} problema(s)`
        },
        ...prev.historico
      ]
    }));
  };

  const buscarPorCodigo = (codigo: string): Produto | null => {
    if (!db) return null;
    const t = codigo.trim().toLowerCase();
    if (!t) return null;
    return (
      db.produtos.find(
        (p) =>
          p.codigoInterno.toLowerCase() === t ||
          p.codigoEan.toLowerCase() === t ||
          p.qrCode.toLowerCase() === t
      ) || null
    );
  };

  const sair = () => setUsuarioLogado(null);

  const replaceDatabase = useCallback(
    (partial: Partial<DatabaseState>) => {
      persist((prev) => ({
        ...prev,
        ...partial
      }));
    },
    [persist]
  );

  return {
    db,
    usuarioLogado,
    autenticar,
    cadastrarUsuario,
    alternarStatusUsuario,
    salvarProduto,
    registrarMovimentacao,
    criarInventario,
    registrarContagem,
    concluirInventario,
    garantirInspecoesDoMes,
    salvarItemInspecao,
    concluirInspecao,
    buscarPorCodigo,
    replaceDatabase,
    sair
  };
}
