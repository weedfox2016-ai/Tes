import React, { useState, useMemo } from 'react';
import { FileSpreadsheet, Printer } from 'lucide-react';
import {
  Produto,
  ContagemItem,
  Movimentacao,
  InspecaoMensal,
  RegistroHistorico,
  Setor,
  SETORES
} from '../types';

type ReportType =
  | 'inventario_geral'
  | 'inventario_setor'
  | 'divergencias'
  | 'movimentacoes'
  | 'inspecoes_mensais'
  | 'bloqueados'
  | 'disponiveis'
  | 'historico_responsaveis';

interface ReportsViewProps {
  produtos: Produto[];
  contagens: ContagemItem[];
  movimentacoes: Movimentacao[];
  inspecoes: InspecaoMensal[];
  historico: RegistroHistorico[];
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  produtos,
  contagens,
  movimentacoes,
  inspecoes,
  historico
}) => {
  const [tipo, setTipo] = useState<ReportType>('inventario_geral');
  const [setor, setSetor] = useState<Setor>('Almoxarifado');

  const relatorio = useMemo(() => {
    if (tipo === 'inventario_geral' || tipo === 'inventario_setor') {
      const lista = tipo === 'inventario_geral' ? produtos : produtos.filter((p) => p.setor === setor);
      return {
        titulo:
          tipo === 'inventario_geral'
            ? 'Relatório de Inventário Geral'
            : `Relatório de Inventário — Setor ${setor}`,
        colunas: ['Código Interno', 'EAN', 'Descrição', 'Categoria', 'Setor', 'Localização', 'Quantidade', 'Unidade', 'Status'],
        linhas: lista.map((p) => [
          p.codigoInterno,
          p.codigoEan || '-',
          p.descricao,
          p.categoria,
          p.setor,
          p.localizacao || '-',
          p.quantidade,
          p.unidade,
          p.status
        ])
      };
    }

    if (tipo === 'divergencias') {
      const divs = contagens.filter((c) => c.qtdFisica !== null && c.divergencia !== 0);
      return {
        titulo: 'Relatório de Divergências de Inventário',
        colunas: ['ID Inventário', 'Código', 'Descrição', 'Setor', 'Qtd Sistema', 'Qtd Física', 'Divergência', 'Recontagens', 'Responsável', 'Data/Hora'],
        linhas: divs.map((c) => [
          c.idInventario,
          c.codigoInterno,
          c.descricao,
          c.setor,
          c.qtdSistema,
          c.qtdFisica ?? 0,
          c.divergencia,
          c.recontagem,
          c.responsavel,
          c.dataHora
        ])
      };
    }

    if (tipo === 'movimentacoes') {
      return {
        titulo: 'Relatório de Movimentações de Estoque',
        colunas: ['Data/Hora', 'Tipo', 'Código', 'Descrição', 'Quantidade', 'Origem', 'Destino', 'Status Novo', 'Motivo', 'Responsável'],
        linhas: movimentacoes.map((m) => [
          m.dataHora,
          m.tipo,
          m.codigoInterno,
          m.descricao,
          m.quantidade,
          m.setorOrigem,
          m.setorDestino,
          m.statusNovo,
          m.motivo,
          m.responsavel
        ])
      };
    }

    if (tipo === 'inspecoes_mensais') {
      return {
        titulo: 'Relatório de Inspeções Mensais por Setor',
        colunas: ['Mês/Ano', 'Setor', 'Status', 'Responsável', 'Data/Hora', 'Total Itens', 'Com Problema', 'Observações'],
        linhas: inspecoes.map((i) => [
          i.mesAno,
          i.setor,
          i.status,
          i.responsavel || '-',
          i.dataHora || '-',
          i.totalItens,
          i.itensComProblema,
          i.observacoes || '-'
        ])
      };
    }

    if (tipo === 'bloqueados' || tipo === 'disponiveis') {
      const statusAlvo = tipo === 'bloqueados' ? 'Bloqueado' : 'Disponível';
      const lista = produtos.filter((p) => p.status === statusAlvo);
      return {
        titulo: tipo === 'bloqueados' ? 'Relatório de Materiais Bloqueados' : 'Relatório de Materiais Disponíveis',
        colunas: ['Código Interno', 'EAN', 'Descrição', 'Setor', 'Localização', 'Quantidade', 'Unidade', 'Atualizado Em', 'Responsável'],
        linhas: lista.map((p) => [
          p.codigoInterno,
          p.codigoEan || '-',
          p.descricao,
          p.setor,
          p.localizacao || '-',
          p.quantidade,
          p.unidade,
          p.atualizadoEm,
          p.responsavel
        ])
      };
    }

    return {
      titulo: 'Relatório de Histórico de Responsáveis e Operações',
      colunas: ['Data/Hora', 'Usuário', 'Setor', 'Módulo', 'Ação', 'Referência', 'Detalhes'],
      linhas: historico.map((h) => [
        h.dataHora,
        h.usuario,
        h.setor,
        h.modulo,
        h.acao,
        h.referencia,
        h.detalhes
      ])
    };
  }, [tipo, setor, produtos, contagens, movimentacoes, inspecoes, historico]);

  const exportarExcel = () => {
    const html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
        <head><meta charset="UTF-8"></head>
        <body>
          <h3>Saint-Gobain — ${relatorio.titulo}</h3>
          <table border="1">
            <thead>
              <tr>${relatorio.colunas.map((c) => `<th style="background:#0033A0;color:#ffffff;">${c}</th>`).join('')}</tr>
            </thead>
            <tbody>
              ${relatorio.linhas
                .map((row) => `<tr>${row.map((cell) => `<td>${String(cell).replace(/</g, '&lt;')}</td>`).join('')}</tr>`)
                .join('')}
            </tbody>
          </table>
        </body>
      </html>
    `;
    const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SaintGobain_${tipo}.xls`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={tipo}
            onChange={(e) => setTipo(e.target.value as ReportType)}
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#0033A0]"
          >
            <option value="inventario_geral">Inventário Geral</option>
            <option value="inventario_setor">Inventário por Setor</option>
            <option value="divergencias">Divergências</option>
            <option value="movimentacoes">Movimentações</option>
            <option value="inspecoes_mensais">Inspeções Mensais</option>
            <option value="bloqueados">Materiais Bloqueados</option>
            <option value="disponiveis">Materiais Disponíveis</option>
            <option value="historico_responsaveis">Histórico de Responsáveis</option>
          </select>

          {tipo === 'inventario_setor' && (
            <select
              value={setor}
              onChange={(e) => setSetor(e.target.value as Setor)}
              className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#0033A0]"
            >
              {SETORES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportarExcel}
            className="px-3.5 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
            Exportar Excel
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 text-sm font-semibold text-white bg-[#0033A0] hover:bg-[#002370] rounded-md flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" />
            Exportar PDF
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-base text-slate-900">{relatorio.titulo}</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Saint-Gobain · {relatorio.linhas.length} registro(s) listado(s)
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                {relatorio.colunas.map((col) => (
                  <th key={col} className="py-2.5 px-4 font-semibold whitespace-nowrap">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {relatorio.linhas.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-slate-50/70">
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="py-2.5 px-4 text-xs text-slate-700">
                      {String(cell)}
                    </td>
                  ))}
                </tr>
              ))}
              {relatorio.linhas.length === 0 && (
                <tr>
                  <td colSpan={relatorio.colunas.length} className="py-10 text-center text-sm text-slate-500">
                    Nenhum registro encontrado para este relatório.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
