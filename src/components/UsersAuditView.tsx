import React, { useState } from 'react';
import { UserPlus, Shield, X } from 'lucide-react';
import { Usuario, RegistroHistorico, Setor, SETORES, PerfilUsuario } from '../types';

interface UsersAuditViewProps {
  usuarios: Usuario[];
  historico: RegistroHistorico[];
  onCadastrarUsuario: (dados: {
    nome: string;
    login: string;
    email: string;
    setor: Setor;
    perfil: PerfilUsuario;
    senha: string;
  }) => Promise<void>;
  onAlternarStatus: (idUsuario: string, ativo: boolean) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const UsersAuditView: React.FC<UsersAuditViewProps> = ({
  usuarios,
  historico,
  onCadastrarUsuario,
  onAlternarStatus,
  onNotify
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [nome, setNome] = useState('');
  const [login, setLogin] = useState('');
  const [email, setEmail] = useState('');
  const [setor, setSetor] = useState<Setor>('Almoxarifado');
  const [perfil, setPerfil] = useState<PerfilUsuario>('Operador');
  const [senha, setSenha] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await onCadastrarUsuario({ nome, login, email, setor, perfil, senha });
      setModalOpen(false);
      setNome('');
      setLogin('');
      setEmail('');
      setSenha('');
      onNotify('Usuário cadastrado com proteção SHA-256.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao cadastrar usuário.', 'error');
    }
  };

  const handleToggle = (u: Usuario) => {
    try {
      onAlternarStatus(u.id, !u.ativo);
      onNotify(`Usuário ${u.login} ${!u.ativo ? 'ativado' : 'desativado'}.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao alterar status.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-semibold text-base text-slate-900">
            Usuários e Controle de Acesso
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Gestão de credenciais com hash SHA-256 e identificação setorial.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="px-4 py-2 bg-[#0033A0] hover:bg-[#002370] text-white text-sm font-semibold rounded-md flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          Novo Usuário
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2.5 px-4 font-semibold">Nome</th>
                <th className="py-2.5 px-4 font-semibold">Login</th>
                <th className="py-2.5 px-4 font-semibold">Setor</th>
                <th className="py-2.5 px-4 font-semibold">Perfil</th>
                <th className="py-2.5 px-4 font-semibold">Status</th>
                <th className="py-2.5 px-4 font-semibold">Último Acesso</th>
                <th className="py-2.5 px-4 font-semibold text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {usuarios.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4">
                    <div className="font-medium text-slate-900">{u.nome}</div>
                    <div className="text-xs text-slate-500">{u.email || '-'}</div>
                  </td>
                  <td className="py-2.5 px-4 font-mono text-xs text-[#0033A0] font-semibold">{u.login}</td>
                  <td className="py-2.5 px-4 text-slate-700">{u.setor}</td>
                  <td className="py-2.5 px-4 text-xs text-slate-700">{u.perfil}</td>
                  <td className="py-2.5 px-4">
                    <span className={`text-xs font-semibold ${u.ativo ? 'text-emerald-700' : 'text-red-600'}`}>
                      {u.ativo ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 font-mono text-xs text-slate-500">{u.ultimoAcesso || '-'}</td>
                  <td className="py-2.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleToggle(u)}
                      className="px-3 py-1 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      {u.ativo ? 'Desativar' : 'Ativar'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Histórico de Operações */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
          <Shield className="w-4 h-4 text-[#0033A0]" />
          <h3 className="font-display font-semibold text-base text-slate-900">
            Registro de Atividades e Histórico de Operações
          </h3>
        </div>
        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 sticky top-0">
                <th className="py-2.5 px-4 font-semibold">Data/Hora</th>
                <th className="py-2.5 px-4 font-semibold">Usuário</th>
                <th className="py-2.5 px-4 font-semibold">Setor</th>
                <th className="py-2.5 px-4 font-semibold">Módulo</th>
                <th className="py-2.5 px-4 font-semibold">Ação</th>
                <th className="py-2.5 px-4 font-semibold">Referência</th>
                <th className="py-2.5 px-4 font-semibold">Detalhes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {historico.map((h) => (
                <tr key={h.id} className="hover:bg-slate-50/70">
                  <td className="py-2 px-4 font-mono text-xs text-slate-500 whitespace-nowrap">{h.dataHora}</td>
                  <td className="py-2 px-4 font-semibold text-xs text-slate-900 whitespace-nowrap">{h.usuario}</td>
                  <td className="py-2 px-4 text-xs text-slate-600 whitespace-nowrap">{h.setor}</td>
                  <td className="py-2 px-4 text-xs text-slate-700 whitespace-nowrap">{h.modulo}</td>
                  <td className="py-2 px-4 text-xs font-medium text-slate-900 whitespace-nowrap">{h.acao}</td>
                  <td className="py-2 px-4 font-mono text-xs text-[#0033A0] whitespace-nowrap">{h.referencia}</td>
                  <td className="py-2 px-4 text-xs text-slate-600">{h.detalhes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-lg w-full max-w-md p-6">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200">
              <h3 className="font-display font-bold text-base text-slate-900">Cadastrar Novo Usuário</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-500">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nome Completo *</label>
                <input
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Login *</label>
                  <input
                    required
                    value={login}
                    onChange={(e) => setLogin(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Setor</label>
                  <select
                    value={setor}
                    onChange={(e) => setSetor(e.target.value as Setor)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white"
                  >
                    {SETORES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">E-mail</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Perfil</label>
                  <select
                    value={perfil}
                    onChange={(e) => setPerfil(e.target.value as PerfilUsuario)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white"
                  >
                    <option value="Operador">Operador</option>
                    <option value="Gestor">Gestor</option>
                    <option value="Administrador">Administrador</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Senha *</label>
                  <input
                    type="password"
                    minLength={6}
                    required
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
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
                  Cadastrar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
