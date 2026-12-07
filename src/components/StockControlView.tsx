import React, { useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { Produto, Movimentacao, Setor, SETORES, TipoMovimentacao } from '../types';

interface StockControlViewProps {
  produtos: Produto[];
  movimentacoes: Movimentacao[];
  onRegistrarMovimentacao: (dados: {
    idProduto: string;
    tipo: TipoMovimentacao;
    quantidade: number;
    setorDestino?: Setor;
    motivo: string;
  }) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const StockControlView: React.FC<StockControlViewProps> = ({
  produtos,
  movimentacoes,
  onRegistrarMovimentacao,
  onNotify
}) => {
  const [idProduto, setIdProduto] = useState(produtos[0]?.id || '');
  const [tipo, setTipo] = useState<TipoMovimentacao>('Entrada');
  const [quantidade, setQuantidade] = useState('1');
  const [setorDestino, setSetorDestino] = useState<Setor>('Produção');
  const [motivo, setMotivo] = useState('');

  const selectedId = idProduto || produtos[0]?.id || '';
  const precisaQtd = tipo === 'Entrada' || tipo === 'Saída' || tipo === 'Ajuste';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      onRegistrarMovimentacao({
        idProduto: selectedId,
        tipo,
        quantidade: Number(quantidade || 0),
        setorDestino: tipo === 'Transferência' ? setorDestino : undefined,
        motivo
      });
      setMotivo('');
      onNotify(`Operação de ${tipo} registrada com sucesso.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao movimentar estoque.', 'error');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 h-fit">
        <div className="flex items-center gap-2.5 pb-4 mb-5 border-b border-slate-200">
          <ArrowLeftRight className="w-4 h-4 text-[#0033A0]" />
          <h2 className="font-display font-semibold text-base text-slate-900">
            Lançamento de Movimentação
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Material</label>
            <select
              value={selectedId}
              onChange={(e) => setIdProduto(e.target.value)}
              required
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white focus:outline-none focus:border-[#0033A0]"
            >
              {produtos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.codigoInterno} — {p.descricao} ({p.quantidade} {p.unidade} · {p.status})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Tipo de Operação</label>
            <select
              value={tipo}
              onChange={(e) => setTipo(e.target.value as TipoMovimentacao)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white focus:outline-none focus:border-[#0033A0]"
            >
              <option value="Entrada">Entrada de Material</option>
              <option value="Saída">Saída de Material</option>
              <option value="Transferência">Transferência entre Setores</option>
              <option value="Ajuste">Ajuste Livre de Quantidade</option>
              <option value="Bloqueio">Bloqueio de Material</option>
              <option value="Desbloqueio">Desbloqueio de Material</option>
            </select>
          </div>

          {precisaQtd && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {tipo === 'Ajuste' ? 'Nova Quantidade Total em Estoque' : 'Quantidade'}
              </label>
              <input
                type="number"
                min={tipo === 'Ajuste' ? 0 : 0.01}
                step="any"
                required
                value={quantidade}
                onChange={(e) => setQuantidade(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-[#0033A0]"
              />
            </div>
          )}

          {tipo === 'Transferência' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Setor de Destino</label>
              <select
                value={setorDestino}
                onChange={(e) => setSetorDestino(e.target.value as Setor)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white focus:outline-none focus:border-[#0033A0]"
              >
                {SETORES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Motivo / Documento de Referência</label>
            <input
              type="text"
              required
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Ex: Ordem de serviço OS-442 ou nota fiscal"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-[#0033A0]"
            />
          </div>

          <button
            type="submit"
            disabled={produtos.length === 0}
            className="w-full py-2.5 px-4 bg-[#0033A0] hover:bg-[#002370] text-white text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            Confirmar Movimentação
          </button>
        </form>
      </div>

      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display font-semibold text-base text-slate-900">
            Histórico de Movimentações
          </h2>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {movimentacoes.length} lançamentos
          </span>
        </div>
        <div className="overflow-x-auto max-h-[560px] overflow-y-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 sticky top-0">
                <th className="py-2.5 px-4 font-semibold">Data/Hora</th>
                <th className="py-2.5 px-4 font-semibold">Tipo</th>
                <th className="py-2.5 px-4 font-semibold">Código</th>
                <th className="py-2.5 px-4 font-semibold text-right">Qtd</th>
                <th className="py-2.5 px-4 font-semibold">Setor</th>
                <th className="py-2.5 px-4 font-semibold">Motivo / Resp.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {movimentacoes.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                    {m.dataHora}
                  </td>
                  <td className="py-2.5 px-4 font-semibold text-slate-900 whitespace-nowrap">{m.tipo}</td>
                  <td className="py-2.5 px-4 font-mono text-xs text-[#0033A0] font-semibold whitespace-nowrap">
                    {m.codigoInterno}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">{m.quantidade}</td>
                  <td className="py-2.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                    {m.setorOrigem} → {m.setorDestino}
                  </td>
                  <td className="py-2.5 px-4 text-xs text-slate-600">
                    <div>{m.motivo}</div>
                    <div className="text-slate-400 mt-0.5">{m.responsavel}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
