import React, { useState } from 'react';
import { Plus, Search, Package, Edit3, CheckCircle2, Lock, X } from 'lucide-react';
import { Produto, Setor, SETORES, StatusProduto } from '../types';

interface ProductsViewProps {
  produtos: Produto[];
  onSave: (produto: Omit<Produto, 'id' | 'criadoEm' | 'atualizadoEm' | 'responsavel'> & { id?: string }) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const ProductsView: React.FC<ProductsViewProps> = ({ produtos, onSave, onNotify }) => {
  const [busca, setBusca] = useState('');
  const [filtroSetor, setFiltroSetor] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [editId, setEditId] = useState<string | undefined>(undefined);
  const [codigoInterno, setCodigoInterno] = useState('');
  const [codigoEan, setCodigoEan] = useState('');
  const [qrCode, setQrCode] = useState('');
  const [descricao, setDescricao] = useState('');
  const [categoria, setCategoria] = useState('Geral');
  const [setor, setSetor] = useState<Setor>('Almoxarifado');
  const [localizacao, setLocalizacao] = useState('');
  const [quantidade, setQuantidade] = useState('0');
  const [unidade, setUnidade] = useState('UN');
  const [status, setStatus] = useState<StatusProduto>('Disponível');
  const [foto, setFoto] = useState('');

  const filtrados = produtos.filter((p) => {
    const q = busca.trim().toLowerCase();
    const matchQ =
      !q ||
      p.codigoInterno.toLowerCase().includes(q) ||
      p.codigoEan.toLowerCase().includes(q) ||
      p.qrCode.toLowerCase().includes(q) ||
      p.descricao.toLowerCase().includes(q);
    const matchS = !filtroSetor || p.setor === filtroSetor;
    const matchSt = !filtroStatus || p.status === filtroStatus;
    return matchQ && matchS && matchSt;
  });

  const abrirNovo = () => {
    setEditId(undefined);
    setCodigoInterno('');
    setCodigoEan('');
    setQrCode('');
    setDescricao('');
    setCategoria('Geral');
    setSetor('Almoxarifado');
    setLocalizacao('');
    setQuantidade('0');
    setUnidade('UN');
    setStatus('Disponível');
    setFoto('');
    setModalOpen(true);
  };

  const abrirEdicao = (p: Produto) => {
    setEditId(p.id);
    setCodigoInterno(p.codigoInterno);
    setCodigoEan(p.codigoEan);
    setQrCode(p.qrCode);
    setDescricao(p.descricao);
    setCategoria(p.categoria);
    setSetor(p.setor);
    setLocalizacao(p.localizacao);
    setQuantidade(String(p.quantidade));
    setUnidade(p.unidade);
    setStatus(p.status);
    setFoto(p.foto);
    setModalOpen(true);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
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
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        setFoto(canvas.toDataURL('image/jpeg', 0.65));
      };
      img.src = String(ev.target?.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      onSave({
        id: editId,
        codigoInterno,
        codigoEan,
        qrCode,
        descricao,
        categoria,
        setor,
        localizacao,
        quantidade: Number(quantidade),
        unidade: unidade.toUpperCase() || 'UN',
        foto,
        status
      });
      setModalOpen(false);
      onNotify(editId ? 'Produto atualizado com sucesso.' : 'Produto cadastrado com sucesso.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao salvar produto.', 'error');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar código, EAN ou descrição..."
              className="pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-md w-64 focus:outline-none focus:border-[#0033A0]"
            />
          </div>
          <select
            value={filtroSetor}
            onChange={(e) => setFiltroSetor(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#0033A0]"
          >
            <option value="">Todos os Setores</option>
            {SETORES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            value={filtroStatus}
            onChange={(e) => setFiltroStatus(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#0033A0]"
          >
            <option value="">Todos os Status</option>
            <option value="Disponível">Disponível</option>
            <option value="Bloqueado">Bloqueado</option>
          </select>
        </div>

        <button
          type="button"
          onClick={abrirNovo}
          className="px-4 py-2 bg-[#0033A0] hover:bg-[#002370] text-white text-sm font-semibold rounded-md transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Cadastrar Produto
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <th className="py-3 px-4 font-semibold">Foto</th>
                <th className="py-3 px-4 font-semibold">Código / EAN</th>
                <th className="py-3 px-4 font-semibold">Descrição / Categoria</th>
                <th className="py-3 px-4 font-semibold">Setor</th>
                <th className="py-3 px-4 font-semibold">Localização</th>
                <th className="py-3 px-4 font-semibold text-right">Quantidade</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtrados.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4">
                    {p.foto ? (
                      <img
                        src={p.foto}
                        alt={p.descricao}
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 rounded object-cover border border-slate-200 bg-slate-100"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded border border-slate-200 bg-slate-100 flex items-center justify-center text-slate-400">
                        <Package className="w-5 h-5" />
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap">
                    <div className="font-mono font-semibold text-[#0033A0] text-xs">{p.codigoInterno}</div>
                    <div className="font-mono text-xs text-slate-500 mt-0.5">
                      {p.codigoEan || 'Sem EAN'} · {p.qrCode}
                    </div>
                  </td>
                  <td className="py-2.5 px-4">
                    <div className="font-medium text-slate-900">{p.descricao}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{p.categoria}</div>
                  </td>
                  <td className="py-2.5 px-4 text-slate-700 whitespace-nowrap">{p.setor}</td>
                  <td className="py-2.5 px-4 text-xs text-slate-600 whitespace-nowrap">{p.localizacao || '-'}</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                    {p.quantidade} {p.unidade}
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap">
                    {p.status === 'Disponível' ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Disponível
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600">
                        <Lock className="w-3.5 h-3.5" />
                        Bloqueado
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => abrirEdicao(p)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Editar
                    </button>
                  </td>
                </tr>
              ))}
              {filtrados.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-sm text-slate-500">
                    Nenhum material corresponde aos filtros aplicados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-200">
              <h3 className="font-display font-bold text-base text-slate-900">
                {editId ? 'Editar Material' : 'Cadastrar Novo Material'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Código Interno *</label>
                  <input
                    required
                    value={codigoInterno}
                    onChange={(e) => setCodigoInterno(e.target.value)}
                    placeholder="Ex: SG-ISO-1042"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-[#0033A0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Código de Barras EAN</label>
                  <input
                    value={codigoEan}
                    onChange={(e) => setCodigoEan(e.target.value)}
                    placeholder="Ex: 7891234500112"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-[#0033A0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">QR Code</label>
                  <input
                    value={qrCode}
                    onChange={(e) => setQrCode(e.target.value)}
                    placeholder="Automático se vazio"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-[#0033A0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Categoria</label>
                  <input
                    value={categoria}
                    onChange={(e) => setCategoria(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-[#0033A0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Setor Responsável *</label>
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
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Localização Física</label>
                  <input
                    value={localizacao}
                    onChange={(e) => setLocalizacao(e.target.value)}
                    placeholder="Ex: Rua A - Prateleira 02"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-[#0033A0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Quantidade *</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    required
                    value={quantidade}
                    onChange={(e) => setQuantidade(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-[#0033A0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Unidade de Medida</label>
                  <input
                    value={unidade}
                    onChange={(e) => setUnidade(e.target.value)}
                    placeholder="UN, KG, PC, RL"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-[#0033A0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as StatusProduto)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white focus:outline-none focus:border-[#0033A0]"
                  >
                    <option value="Disponível">Disponível</option>
                    <option value="Bloqueado">Bloqueado</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Fotografia do Produto</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded file:border file:border-slate-200 file:bg-slate-50 file:text-xs file:font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Descrição Completa do Material *</label>
                <input
                  required
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-[#0033A0]"
                />
              </div>

              {foto && (
                <div className="flex items-center gap-3 pt-1">
                  <img src={foto} alt="Prévia" className="w-16 h-16 rounded object-cover border border-slate-200" />
                  <button
                    type="button"
                    onClick={() => setFoto('')}
                    className="text-xs text-red-600 hover:underline"
                  >
                    Remover fotografia
                  </button>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-semibold text-white bg-[#0033A0] hover:bg-[#002370] rounded-md whitespace-nowrap shrink-0"
                >
                  Salvar Material
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
