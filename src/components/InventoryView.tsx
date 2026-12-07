import React, { useState } from 'react';
import { ClipboardList, Plus, CheckCircle2, Clock, X } from 'lucide-react';
import { Inventario, ContagemItem, Setor, SETORES } from '../types';

interface InventoryViewProps {
  inventarios: Inventario[];
  contagens: ContagemItem[];
  onCriarInventario: (dados: { titulo: string; tipo: 'Geral' | 'Setor'; setor?: Setor; observacoes: string }) => string;
  onRegistrarContagem: (idContagem: string, qtdFisica: number, observacao: string) => void;
  onConcluirInventario: (idInventario: string, aplicarAjusteLivre: boolean) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  inventarios,
  contagens,
  onCriarInventario,
  onRegistrarContagem,
  onConcluirInventario,
  onNotify
}) => {
  const [selectedInvId, setSelectedInvId] = useState<string>(inventarios[0]?.id || '');
  const [modalOpen, setModalOpen] = useState(false);
  const [titulo, setTitulo] = useState('');
  const [tipo, setTipo] = useState<'Geral' | 'Setor'>('Geral');
  const [setor, setSetor] = useState<Setor>('Almoxarifado');
  const [observacoes, setObservacoes] = useState('');
  const [inputsQtd, setInputsQtd] = useState<Record<string, string>>({});
  const [inputsObs, setInputsObs] = useState<Record<string, string>>({});

  const invAtivo = inventarios.find((i) => i.id === selectedInvId) || inventarios[0];
  const itensContagem = invAtivo ? contagens.filter((c) => c.idInventario === invAtivo.id) : [];

  const handleCriar = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const id = onCriarInventario({ titulo, tipo, setor: tipo === 'Setor' ? setor : undefined, observacoes });
      setSelectedInvId(id);
      setModalOpen(false);
      setTitulo('');
      setObservacoes('');
      onNotify('Inventário aberto com sucesso.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao abrir inventário.', 'error');
    }
  };

  const handleContar = (c: ContagemItem) => {
    const raw = inputsQtd[c.id] ?? (c.qtdFisica !== null ? String(c.qtdFisica) : '');
    if (raw === '' || isNaN(Number(raw))) {
      onNotify('Informe uma quantidade física numérica válida.', 'error');
      return;
    }
    try {
      const obs = inputsObs[c.id] ?? c.observacao;
      onRegistrarContagem(c.id, Number(raw), obs);
      onNotify(`Contagem de ${c.codigoInterno} registrada.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao registrar contagem.', 'error');
    }
  };

  const handleConcluir = (aplicarAjuste: boolean) => {
    if (!invAtivo) return;
    try {
      onConcluirInventario(invAtivo.id, aplicarAjuste);
      onNotify(
        aplicarAjuste
          ? 'Inventário concluído e ajustes livres aplicados ao estoque.'
          : 'Inventário concluído para auditoria.',
        'success'
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Não foi possível concluir o inventário.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-semibold text-base text-slate-900">
            Inventários Gerais e por Setor
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Abertura de ciclos de contagem, recontagem, análise de divergências e ajuste livre de saldo.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="px-4 py-2 bg-[#0033A0] hover:bg-[#002370] text-white text-sm font-semibold rounded-md transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Novo Inventário
        </button>
      </div>

      {/* Lista de inventários */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <th className="py-3 px-4 font-semibold">ID</th>
                <th className="py-3 px-4 font-semibold">Título</th>
                <th className="py-3 px-4 font-semibold">Escopo</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Itens</th>
                <th className="py-3 px-4 font-semibold text-right">Divergências</th>
                <th className="py-3 px-4 font-semibold">Abertura</th>
                <th className="py-3 px-4 font-semibold text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {inventarios.map((inv) => (
                <tr
                  key={inv.id}
                  className={invAtivo?.id === inv.id ? 'bg-[#EBF1FA]/50' : 'hover:bg-slate-50/70'}
                >
                  <td className="py-2.5 px-4 font-mono text-xs text-[#0033A0] font-semibold whitespace-nowrap">
                    {inv.id}
                  </td>
                  <td className="py-2.5 px-4 font-medium text-slate-900">{inv.titulo}</td>
                  <td className="py-2.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                    {inv.tipo} · {inv.setor}
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap">
                    {inv.status === 'Concluído' ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Concluído
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600">
                        <Clock className="w-3.5 h-3.5" />
                        Em Andamento
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">{inv.totalItens}</td>
                  <td className={`py-2.5 px-4 text-right font-mono tabular-nums font-semibold ${inv.divergencias > 0 ? 'text-red-600' : 'text-slate-700'}`}>
                    {inv.divergencias}
                  </td>
                  <td className="py-2.5 px-4 text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                    {inv.dataAbertura}
                  </td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setSelectedInvId(inv.id)}
                      className="px-3 py-1.5 text-xs font-semibold text-[#0033A0] bg-white border border-slate-200 rounded hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      {invAtivo?.id === inv.id ? 'Selecionado' : 'Abrir Contagem'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Painel de Contagem do Inventário Selecionado */}
      {invAtivo && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <ClipboardList className="w-4 h-4 text-[#0033A0]" />
              <div>
                <h3 className="font-display font-semibold text-base text-slate-900">
                  {invAtivo.titulo}
                </h3>
                <p className="text-xs text-slate-500">
                  {invAtivo.id} · Aberto por {invAtivo.responsavelAbertura} · Status: {invAtivo.status}
                </p>
              </div>
            </div>

            {invAtivo.status === 'Em Andamento' && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleConcluir(false)}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  Concluir sem Alterar Saldo
                </button>
                <button
                  type="button"
                  onClick={() => handleConcluir(true)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0033A0] hover:bg-[#002370] rounded-md whitespace-nowrap shrink-0"
                >
                  Concluir e Aplicar Ajustes Livres
                </button>
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2.5 px-4 font-semibold">Código</th>
                  <th className="py-2.5 px-4 font-semibold">Material</th>
                  <th className="py-2.5 px-4 font-semibold">Setor</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Qtd Sistema</th>
                  <th className="py-2.5 px-4 font-semibold">Qtd Física</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Divergência</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Recontagens</th>
                  <th className="py-2.5 px-4 font-semibold">Responsável / Hora</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {itensContagem.map((c) => {
                  const val = inputsQtd[c.id] ?? (c.qtdFisica !== null ? String(c.qtdFisica) : '');
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 font-mono text-xs text-[#0033A0] font-semibold whitespace-nowrap">
                        {c.codigoInterno}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-slate-900">{c.descricao}</div>
                        {invAtivo.status === 'Em Andamento' ? (
                          <input
                            type="text"
                            placeholder="Observação da contagem..."
                            value={inputsObs[c.id] ?? c.observacao}
                            onChange={(e) => setInputsObs({ ...inputsObs, [c.id]: e.target.value })}
                            className="mt-1 w-full max-w-xs px-2 py-1 text-xs border border-slate-200 rounded focus:outline-none focus:border-[#0033A0]"
                          />
                        ) : (
                          c.observacao && <div className="text-xs text-slate-500 mt-0.5">{c.observacao}</div>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-600 whitespace-nowrap">{c.setor}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">{c.qtdSistema}</td>
                      <td className="py-2.5 px-4">
                        <input
                          type="number"
                          min="0"
                          step="any"
                          disabled={invAtivo.status === 'Concluído'}
                          value={val}
                          onChange={(e) => setInputsQtd({ ...inputsQtd, [c.id]: e.target.value })}
                          className="w-24 px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-200 rounded focus:outline-none focus:border-[#0033A0] disabled:bg-slate-100"
                        />
                      </td>
                      <td className={`py-2.5 px-4 text-right font-mono tabular-nums font-semibold ${c.divergencia !== 0 ? 'text-red-600' : 'text-emerald-700'}`}>
                        {c.qtdFisica === null ? '-' : (c.divergencia > 0 ? `+${c.divergencia}` : c.divergencia)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600">
                        {c.recontagem}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {c.responsavel ? (
                          <>
                            <div className="font-medium text-slate-800">{c.responsavel}</div>
                            <div className="font-mono text-[11px] text-slate-400">{c.dataHora}</div>
                          </>
                        ) : (
                          'Pendente'
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        {invAtivo.status === 'Em Andamento' && (
                          <button
                            type="button"
                            onClick={() => handleContar(c)}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0033A0] hover:bg-[#002370] rounded whitespace-nowrap shrink-0"
                          >
                            {c.qtdFisica === null ? 'Registrar' : 'Recontar'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-lg w-full max-w-md p-6">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-200">
              <h3 className="font-display font-bold text-base text-slate-900">Abrir Novo Inventário</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-500">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCriar} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Título do Inventário *</label>
                <input
                  required
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  placeholder="Ex: Inventário Geral Trimestral"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-[#0033A0]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Abrangência</label>
                <select
                  value={tipo}
                  onChange={(e) => setTipo(e.target.value as 'Geral' | 'Setor')}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white focus:outline-none focus:border-[#0033A0]"
                >
                  <option value="Geral">Inventário Geral (Todos os Setores)</option>
                  <option value="Setor">Inventário por Setor</option>
                </select>
              </div>
              {tipo === 'Setor' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Setor</label>
                  <select
                    value={setor}
                    onChange={(e) => setSetor(e.target.value as Setor)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white focus:outline-none focus:border-[#0033A0]"
                  >
                    {SETORES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Observações</label>
                <textarea
                  rows={2}
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-[#0033A0]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-md"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-[#0033A0] hover:bg-[#002370] rounded-md"
                >
                  Iniciar Inventário
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
