import React from 'react';
import {
  Produto,
  Inventario,
  ContagemItem,
  Movimentacao,
  InspecaoMensal,
  SETORES
} from '../types';
import { currentMonthISO } from '../store/useInventoryStore';

interface DashboardViewProps {
  produtos: Produto[];
  inventarios: Inventario[];
  contagens: ContagemItem[];
  movimentacoes: Movimentacao[];
  inspecoes: InspecaoMensal[];
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  produtos,
  inventarios,
  contagens,
  movimentacoes,
  inspecoes
}) => {
  const mesAtual = currentMonthISO();
  const disponiveis = produtos.filter((p) => p.status === 'Disponível').length;
  const bloqueados = produtos.filter((p) => p.status === 'Bloqueado').length;
  const invAndamento = inventarios.filter((i) => i.status === 'Em Andamento').length;
  const invConcluidos = inventarios.filter((i) => i.status === 'Concluído').length;
  const inspMes = inspecoes.filter((i) => i.mesAno === mesAtual);
  const inspPendentes = inspMes.filter((i) => i.status === 'Pendente').length;
  const inspRealizadas = inspMes.filter((i) => i.status === 'Concluída').length;
  const divergencias = contagens.filter((c) => c.qtdFisica !== null && c.divergencia !== 0).length;

  const kpis = [
    { label: 'Produtos Cadastrados', value: produtos.length, detail: 'Itens ativos no catálogo' },
    { label: 'Materiais Disponíveis', value: disponiveis, detail: 'Liberados para operação', tone: 'text-emerald-700' },
    { label: 'Materiais Bloqueados', value: bloqueados, detail: 'Em quarentena ou bloqueio', tone: bloqueados > 0 ? 'text-red-600' : 'text-slate-900' },
    { label: 'Inventários em Andamento', value: invAndamento, detail: 'Contagens abertas' },
    { label: 'Inventários Concluídos', value: invConcluidos, detail: 'Ciclos encerrados' },
    { label: `Inspeções Pendentes (${mesAtual})`, value: inspPendentes, detail: 'Setores aguardando vistoria', tone: inspPendentes > 0 ? 'text-amber-600' : 'text-emerald-700' },
    { label: 'Inspeções Realizadas', value: inspRealizadas, detail: 'Concluídas no mês atual', tone: 'text-emerald-700' },
    { label: 'Divergências Identificadas', value: divergencias, detail: 'Diferença físico × sistema', tone: divergencias > 0 ? 'text-red-600' : 'text-slate-900' }
  ];

  const porSetor = SETORES.map((setor) => ({
    setor,
    qtd: produtos.filter((p) => p.setor === setor).length,
    unidades: produtos.filter((p) => p.setor === setor).reduce((acc, p) => acc + p.quantidade, 0)
  }));
  const maxSetorQtd = Math.max(...porSetor.map((s) => s.qtd), 1);

  const tiposMov = ['Entrada', 'Saída', 'Transferência', 'Ajuste', 'Bloqueio', 'Desbloqueio'] as const;
  const movStats = tiposMov.map((tipo) => ({
    tipo,
    total: movimentacoes.filter((m) => m.tipo === tipo).length
  }));
  const maxMov = Math.max(...movStats.map((m) => m.total), 1);

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="text-xs font-medium text-slate-500">{kpi.label}</div>
            <div className={`text-3xl font-bold font-mono tabular-nums mt-2 ${kpi.tone || 'text-slate-900'}`}>
              {kpi.value}
            </div>
            <div className="text-xs text-slate-500 mt-1.5">{kpi.detail}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display font-semibold text-base text-slate-900">
              Materiais por Setor Responsável
            </h2>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {produtos.length} itens
            </span>
          </div>
          <div className="space-y-4">
            {porSetor.map((item) => {
              const pct = Math.round((item.qtd / maxSetorQtd) * 100);
              return (
                <div key={item.setor}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-medium text-slate-700">{item.setor}</span>
                    <span className="text-slate-500 font-mono tabular-nums">
                      {item.qtd} itens · {item.unidades} un.
                    </span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-[#0033A0] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display font-semibold text-base text-slate-900">
              Movimentações por Tipo de Operação
            </h2>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {movimentacoes.length} registros
            </span>
          </div>
          <div className="space-y-4">
            {movStats.map((item) => {
              const pct = Math.round((item.total / maxMov) * 100);
              return (
                <div key={item.tipo}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-medium text-slate-700">{item.tipo}</span>
                    <span className="text-slate-700 font-semibold font-mono tabular-nums">
                      {item.total}
                    </span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-slate-700 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Movements */}
      <div className="bg-white border border-slate-200 rounded-lg">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display font-semibold text-base text-slate-900">
            Histórico das Últimas Movimentações
          </h2>
          <span className="text-xs text-slate-500">Últimos 8 lançamentos</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2.5 px-4 font-semibold">Data / Hora</th>
                <th className="py-2.5 px-4 font-semibold">Tipo</th>
                <th className="py-2.5 px-4 font-semibold">Código</th>
                <th className="py-2.5 px-4 font-semibold">Material</th>
                <th className="py-2.5 px-4 font-semibold text-right">Qtd</th>
                <th className="py-2.5 px-4 font-semibold">Origem / Destino</th>
                <th className="py-2.5 px-4 font-semibold">Responsável</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {movimentacoes.slice(0, 8).map((m) => (
                <tr key={m.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
                    {m.dataHora}
                  </td>
                  <td className="py-2.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                    {m.tipo}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-xs text-[#0033A0] font-semibold whitespace-nowrap">
                    {m.codigoInterno}
                  </td>
                  <td className="py-2.5 px-4 text-slate-700 max-w-xs truncate">{m.descricao}</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                    {m.quantidade}
                  </td>
                  <td className="py-2.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                    {m.setorOrigem} → {m.setorDestino}
                  </td>
                  <td className="py-2.5 px-4 text-xs text-slate-700 whitespace-nowrap">
                    {m.responsavel}
                  </td>
                </tr>
              ))}
              {movimentacoes.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-sm text-slate-500">
                    Nenhuma movimentação registrada até o momento.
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
