import React, { useState, useEffect } from 'react';
import { ClipboardCheck, CheckCircle2, Clock, AlertTriangle, Camera, X } from 'lucide-react';
import { InspecaoMensal, InspecaoItem, CondicaoInspecao, SETORES } from '../types';
import { currentMonthISO } from '../store/useInventoryStore';

interface InspectionsViewProps {
  inspecoes: InspecaoMensal[];
  inspecoesItens: InspecaoItem[];
  onGarantirMes: (mesAno: string) => void;
  onSalvarItem: (idItem: string, condicao: CondicaoInspecao, observacao: string, foto: string) => void;
  onConcluirInspecao: (idInspecao: string, observacoesGerais: string) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const InspectionsView: React.FC<InspectionsViewProps> = ({
  inspecoes,
  inspecoesItens,
  onGarantirMes,
  onSalvarItem,
  onConcluirInspecao,
  onNotify
}) => {
  const [mesFiltro, setMesFiltro] = useState(currentMonthISO());
  const [selectedInspId, setSelectedInspId] = useState<string | null>(null);
  const [obsGeral, setObsGeral] = useState('');

  const [modalItem, setModalItem] = useState<InspecaoItem | null>(null);
  const [condicao, setCondicao] = useState<CondicaoInspecao>('Conforme');
  const [observacao, setObservacao] = useState('');
  const [foto, setFoto] = useState('');

  useEffect(() => {
    onGarantirMes(mesFiltro);
  }, [mesFiltro, onGarantirMes]);

  const inspecoesMes = SETORES.map((setor) =>
    inspecoes.find((i) => i.mesAno === mesFiltro && i.setor === setor)
  ).filter((i): i is InspecaoMensal => Boolean(i));

  const historicoAnterior = inspecoes.filter((i) => i.mesAno !== mesFiltro);
  const inspSelecionada = inspecoes.find((i) => i.id === selectedInspId) || null;
  const itensDaInspecao = inspSelecionada
    ? inspecoesItens.filter((it) => it.idInspecao === inspSelecionada.id)
    : [];

  const abrirModalItem = (item: InspecaoItem) => {
    setModalItem(item);
    setCondicao(item.condicao === 'Pendente' ? 'Conforme' : item.condicao);
    setObservacao(item.observacao);
    setFoto(item.foto);
  };

  const handleFoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const max = 320;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
        setFoto(canvas.toDataURL('image/jpeg', 0.65));
      };
      img.src = String(ev.target?.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleSalvarItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalItem) return;
    try {
      onSalvarItem(modalItem.id, condicao, observacao, foto);
      setModalItem(null);
      onNotify(`Inspeção do item ${modalItem.codigoInterno} registrada.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao salvar item.', 'error');
    }
  };

  const handleConcluir = () => {
    if (!inspSelecionada) return;
    try {
      onConcluirInspecao(inspSelecionada.id, obsGeral || 'Inspeção mensal validada pelo setor.');
      onNotify(`Inspeção mensal do setor ${inspSelecionada.setor} concluída.`, 'success');
      setObsGeral('');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Não foi possível concluir a inspeção.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-semibold text-base text-slate-900">
            Inspeção Mensal por Setor
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Responsabilidade compartilhada entre Qualidade, Produção, Almoxarifado e Manutenção (1 ciclo por mês).
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <label className="text-xs font-semibold text-slate-700">Mês de Referência:</label>
          <input
            type="month"
            value={mesFiltro}
            onChange={(e) => {
              setMesFiltro(e.target.value);
              setSelectedInspId(null);
            }}
            className="px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#0033A0]"
          />
        </div>
      </div>

      {/* 4 Cards dos Setores */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {inspecoesMes.map((insp) => {
          const isSelected = inspSelecionada?.id === insp.id;
          return (
            <div
              key={insp.id}
              className={`bg-white border rounded-lg p-5 transition-colors ${
                isSelected ? 'border-[#0033A0] ring-1 ring-[#0033A0]/20' : 'border-slate-200'
              }`}
            >
              <div className="text-xs font-medium text-slate-500">
                Setor {insp.setor} · {insp.mesAno}
              </div>
              <div className="mt-2">
                {insp.status === 'Concluída' ? (
                  <span className="inline-flex items-center gap-1.5 text-base font-bold text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                    Concluída
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-base font-bold text-amber-600">
                    <Clock className="w-4 h-4" />
                    Pendente
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-500 mt-2 font-mono tabular-nums">
                {insp.totalItens} itens · {insp.itensComProblema} com problema
              </div>
              {insp.responsavel && (
                <div className="text-xs text-slate-500 mt-1 truncate">
                  Resp: {insp.responsavel}
                </div>
              )}
              <button
                type="button"
                onClick={() => setSelectedInspId(insp.id)}
                className="mt-4 w-full py-2 px-3 text-xs font-semibold text-[#0033A0] bg-[#EBF1FA] hover:bg-[#dce7f7] rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                {isSelected ? 'Checklist Aberto' : 'Abrir Checklist'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Checklist do Setor Selecionado */}
      {inspSelecionada && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <ClipboardCheck className="w-4 h-4 text-[#0033A0]" />
              <div>
                <h3 className="font-display font-semibold text-base text-slate-900">
                  Checklist — Setor {inspSelecionada.setor} ({inspSelecionada.mesAno})
                </h3>
                <p className="text-xs text-slate-500">
                  Status: {inspSelecionada.status} · Qualquer membro autorizado do setor pode registrar a inspeção.
                </p>
              </div>
            </div>

            {inspSelecionada.status === 'Pendente' && (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={obsGeral}
                  onChange={(e) => setObsGeral(e.target.value)}
                  placeholder="Observação final da inspeção..."
                  className="px-3 py-1.5 text-xs border border-slate-200 rounded-md w-56 focus:outline-none focus:border-[#0033A0]"
                />
                <button
                  type="button"
                  onClick={handleConcluir}
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-[#0033A0] hover:bg-[#002370] rounded-md whitespace-nowrap shrink-0"
                >
                  Concluir Inspeção Mensal
                </button>
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2.5 px-4 font-semibold">Código</th>
                  <th className="py-2.5 px-4 font-semibold">Material / Equipamento</th>
                  <th className="py-2.5 px-4 font-semibold">Condição</th>
                  <th className="py-2.5 px-4 font-semibold">Observações</th>
                  <th className="py-2.5 px-4 font-semibold">Foto</th>
                  <th className="py-2.5 px-4 font-semibold">Responsável / Hora</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {itensDaInspecao.map((it) => (
                  <tr key={it.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-mono text-xs text-[#0033A0] font-semibold whitespace-nowrap">
                      {it.codigoInterno}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-slate-900">{it.descricao}</td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      {it.condicao === 'Conforme' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Conforme
                        </span>
                      )}
                      {it.condicao === 'Pendente' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600">
                          <Clock className="w-3.5 h-3.5" />
                          Pendente
                        </span>
                      )}
                      {(it.condicao === 'Com Problema' || it.condicao === 'Crítico') && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          {it.condicao}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-600 max-w-xs">
                      {it.observacao || '-'}
                    </td>
                    <td className="py-2.5 px-4">
                      {it.foto ? (
                        <img
                          src={it.foto}
                          alt="Evidência"
                          className="w-10 h-10 rounded object-cover border border-slate-200"
                        />
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {it.responsavel ? (
                        <>
                          <div className="font-medium text-slate-800">{it.responsavel}</div>
                          <div className="font-mono text-[11px] text-slate-400">{it.dataHora}</div>
                        </>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => abrirModalItem(it)}
                        className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded hover:bg-slate-50 whitespace-nowrap shrink-0"
                      >
                        Inspecionar
                      </button>
                    </td>
                  </tr>
                ))}
                {itensDaInspecao.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-sm text-slate-500">
                      Nenhum material cadastrado para o setor {inspSelecionada.setor}.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Histórico de Inspeções Anteriores */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="font-display font-semibold text-base text-slate-900">
            Histórico de Inspeções Anteriores
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2.5 px-4 font-semibold">Mês/Ano</th>
                <th className="py-2.5 px-4 font-semibold">Setor</th>
                <th className="py-2.5 px-4 font-semibold">Status</th>
                <th className="py-2.5 px-4 font-semibold">Responsável</th>
                <th className="py-2.5 px-4 font-semibold">Data/Hora</th>
                <th className="py-2.5 px-4 font-semibold text-right">Itens</th>
                <th className="py-2.5 px-4 font-semibold text-right">Com Problema</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {historicoAnterior.map((h) => (
                <tr key={h.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 font-mono text-xs font-semibold text-slate-900">{h.mesAno}</td>
                  <td className="py-2.5 px-4">{h.setor}</td>
                  <td className="py-2.5 px-4 text-xs font-semibold text-emerald-700">{h.status}</td>
                  <td className="py-2.5 px-4 text-xs text-slate-700">{h.responsavel || '-'}</td>
                  <td className="py-2.5 px-4 font-mono text-xs text-slate-500">{h.dataHora || '-'}</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">{h.totalItens}</td>
                  <td className={`py-2.5 px-4 text-right font-mono tabular-nums font-semibold ${h.itensComProblema > 0 ? 'text-red-600' : 'text-slate-700'}`}>
                    {h.itensComProblema}
                  </td>
                </tr>
              ))}
              {historicoAnterior.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-sm text-slate-500">
                    Nenhuma inspeção de meses anteriores registrada.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Inspeção de Item */}
      {modalItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-lg w-full max-w-md p-6">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200">
              <h3 className="font-display font-bold text-base text-slate-900">
                Inspecionar Material
              </h3>
              <button type="button" onClick={() => setModalItem(null)} className="p-1 text-slate-500">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSalvarItem} className="space-y-4">
              <div>
                <div className="font-mono text-xs text-[#0033A0] font-semibold">
                  {modalItem.codigoInterno}
                </div>
                <div className="text-sm font-semibold text-slate-900 mt-0.5">
                  {modalItem.descricao}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Condição do Item</label>
                <select
                  value={condicao}
                  onChange={(e) => setCondicao(e.target.value as CondicaoInspecao)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white focus:outline-none focus:border-[#0033A0]"
                >
                  <option value="Conforme">Conforme (Sem problemas)</option>
                  <option value="Com Problema">Com Problema (Requer atenção)</option>
                  <option value="Crítico">Crítico (Bloqueio / Manutenção imediata)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Observações</label>
                <textarea
                  rows={3}
                  value={observacao}
                  onChange={(e) => setObservacao(e.target.value)}
                  placeholder="Descreva a condição física, calibração ou não conformidade..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-[#0033A0]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  <span className="inline-flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5" />
                    Anexar Fotografia de Evidência
                  </span>
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFoto}
                  className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded file:border file:border-slate-200 file:bg-slate-50 file:text-xs file:font-semibold"
                />
                {foto && (
                  <img src={foto} alt="Prévia" className="mt-2 w-20 h-20 rounded object-cover border border-slate-200" />
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalItem(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-md"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-[#0033A0] hover:bg-[#002370] rounded-md"
                >
                  Salvar Avaliação
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
