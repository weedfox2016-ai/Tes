import React, { useState } from 'react';
import { Lock, UserPlus, LogIn, ShieldCheck } from 'lucide-react';
import { Setor, SETORES } from '../types';

interface AuthViewProps {
  onLogin: (login: string, senha: string) => Promise<void>;
  onRegister: (dados: {
    nome: string;
    login: string;
    email: string;
    setor: Setor;
    perfil: 'Operador';
    senha: string;
  }) => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const AuthView: React.FC<AuthViewProps> = ({ onLogin, onRegister, onNotify }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [login, setLogin] = useState('admin');
  const [senha, setSenha] = useState('SaintGobain@2026');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [setor, setSetor] = useState<Setor>('Almoxarifado');
  const [loading, setLoading] = useState(false);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onLogin(login, senha);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao autenticar', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onRegister({ nome, login, email, setor, perfil: 'Operador', senha });
      onNotify('Usuário cadastrado com sucesso. Faça login para continuar.', 'success');
      setMode('login');
      setSenha('');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao cadastrar', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-lg p-8">
        <div className="flex items-center gap-3.5 pb-6 mb-6 border-b border-slate-200">
          <div className="w-11 h-11 rounded-lg bg-[#0033A0] text-white flex items-center justify-center font-display font-bold text-lg shrink-0">
            SG
          </div>
          <div>
            <h1 className="font-display font-bold text-lg text-[#0033A0] leading-tight">
              Saint-Gobain
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Gestão de Inventário e Controle de Estoque
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-md mb-6">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`py-2 px-3 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5 ${
              mode === 'login' ? 'bg-white text-[#0033A0] shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            Entrar
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`py-2 px-3 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5 ${
              mode === 'register' ? 'bg-white text-[#0033A0] shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            Novo Cadastro
          </button>
        </div>

        {mode === 'login' ? (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Usuário (Login)
              </label>
              <input
                type="text"
                value={login}
                onChange={(e) => setLogin(e.target.value)}
                required
                placeholder="Ex: admin"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-[#0033A0] focus:ring-2 focus:ring-[#0033A0]/15"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Senha
              </label>
              <input
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                required
                placeholder="Digite sua senha"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-[#0033A0] focus:ring-2 focus:ring-[#0033A0]/15"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-[#0033A0] hover:bg-[#002370] text-white text-sm font-semibold rounded-md transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <Lock className="w-4 h-4" />
              {loading ? 'Validando...' : 'Acessar Sistema'}
            </button>

            <div className="pt-4 mt-4 border-t border-slate-100 flex items-start gap-2 text-xs text-slate-500">
              <ShieldCheck className="w-4 h-4 text-[#0033A0] shrink-0 mt-0.5" />
              <span>
                Autenticação protegida com hash criptográfico SHA-256 e salt individual. Credencial inicial: <span className="font-mono text-slate-700">admin</span> / <span className="font-mono text-slate-700">SaintGobain@2026</span>
              </span>
            </div>
          </form>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nome Completo</label>
              <input
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-[#0033A0]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Login</label>
                <input
                  type="text"
                  value={login}
                  onChange={(e) => setLogin(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-[#0033A0]"
                />
              </div>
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
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">E-mail Corporativo</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-[#0033A0]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Senha (mín. 6 caracteres)</label>
              <input
                type="password"
                minLength={6}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-[#0033A0]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-[#0033A0] hover:bg-[#002370] text-white text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              {loading ? 'Cadastrando...' : 'Criar Conta'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
