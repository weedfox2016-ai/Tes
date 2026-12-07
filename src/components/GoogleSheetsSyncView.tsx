import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import {
  FileSpreadsheet,
  UploadCloud,
  DownloadCloud,
  ExternalLink,
  Plus,
  Link2,
  LogOut,
  CheckCircle2,
  AlertTriangle,
  X
} from 'lucide-react';
import { DatabaseState } from '../types';
import {
  initGoogleAuth,
  googleSignIn,
  getAccessToken,
  googleLogout
} from '../services/googleAuth';
import {
  SHEETS_TABS,
  extractSpreadsheetId,
  createSaintGobainSpreadsheet,
  ensureSpreadsheetStructure,
  pushDatabaseToSheets,
  pullDatabaseFromSheets
} from '../services/googleSheets';

const LINKED_SHEET_KEY = 'sg_linked_spreadsheet_v1';

interface LinkedSheetMeta {
  spreadsheetId: string;
  title: string;
  url: string;
  lastSync?: string;
}

interface GoogleSheetsSyncViewProps {
  db: DatabaseState;
  onReplaceDatabase: (partial: Partial<DatabaseState>) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

type PendingConfirmAction =
  | { type: 'create' }
  | { type: 'link'; spreadsheetId: string }
  | { type: 'push' }
  | { type: 'pull' }
  | { type: 'unlink' }
  | null;

export const GoogleSheetsSyncView: React.FC<GoogleSheetsSyncViewProps> = ({
  db,
  onReplaceDatabase,
  onNotify
}) => {
  const [needsAuth, setNeedsAuth] = useState(true);
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sheetInput, setSheetInput] = useState('');
  const [linkedSheet, setLinkedSheet] = useState<LinkedSheetMeta | null>(() => {
    try {
      const raw = localStorage.getItem(LINKED_SHEET_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [confirmAction, setConfirmAction] = useState<PendingConfirmAction>(null);

  useEffect(() => {
    const unsub = initGoogleAuth(
      (user) => {
        setGoogleUser(user);
        setNeedsAuth(false);
      },
      () => {
        setGoogleUser(null);
        setNeedsAuth(true);
      }
    );
    return () => unsub();
  }, []);

  const saveLinkedSheet = (meta: LinkedSheetMeta | null) => {
    setLinkedSheet(meta);
    if (meta) {
      localStorage.setItem(LINKED_SHEET_KEY, JSON.stringify(meta));
    } else {
      localStorage.removeItem(LINKED_SHEET_KEY);
    }
  };

  const handleGoogleLogin = async () => {
    setIsLoggingIn(true);
    try {
      const res = await googleSignIn();
      setGoogleUser(res.user);
      setNeedsAuth(false);
      onNotify(`Conectado à conta Google (${res.user.email || 'usuário'}).`, 'success');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Não foi possível concluir o login com o Google.',
        'error'
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleGoogleSignOut = async () => {
    await googleLogout();
    setGoogleUser(null);
    setNeedsAuth(true);
    onNotify('Sessão Google desconectada.', 'success');
  };

  const handleRequestLink = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const spreadsheetId = extractSpreadsheetId(sheetInput);
      setConfirmAction({ type: 'link', spreadsheetId });
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Link inválido.', 'error');
    }
  };

  const executeConfirmedAction = async () => {
    if (!confirmAction) return;

    if (confirmAction.type === 'unlink') {
      saveLinkedSheet(null);
      setConfirmAction(null);
      onNotify('Planilha desvinculada do aplicativo.', 'success');
      return;
    }

    const token = getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      setConfirmAction(null);
      onNotify('Sua sessão Google expirou. Faça login com o Google novamente.', 'error');
      return;
    }

    setBusy(true);
    try {
      if (confirmAction.type === 'create') {
        const created = await createSaintGobainSpreadsheet(token);
        await pushDatabaseToSheets(token, created.spreadsheetId, db);
        const now = new Date().toLocaleString('pt-BR');
        saveLinkedSheet({
          spreadsheetId: created.spreadsheetId,
          title: created.title,
          url: created.url,
          lastSync: now
        });
        onNotify('Planilha Saint-Gobain criada e sincronizada com sucesso!', 'success');
      } else if (confirmAction.type === 'link') {
        const meta = await ensureSpreadsheetStructure(token, confirmAction.spreadsheetId);
        saveLinkedSheet({
          spreadsheetId: confirmAction.spreadsheetId,
          title: meta.title,
          url: meta.url
        });
        setSheetInput('');
        onNotify(
          meta.createdTabs.length > 0
            ? `Planilha "${meta.title}" vinculada. ${meta.createdTabs.length} aba(s) criada(s).`
            : `Planilha "${meta.title}" vinculada com sucesso.`,
          'success'
        );
      } else if (confirmAction.type === 'push' && linkedSheet) {
        await pushDatabaseToSheets(token, linkedSheet.spreadsheetId, db);
        const now = new Date().toLocaleString('pt-BR');
        saveLinkedSheet({ ...linkedSheet, lastSync: now });
        onNotify('Todos os registros foram enviados para o Google Sheets.', 'success');
      } else if (confirmAction.type === 'pull' && linkedSheet) {
        const imported = await pullDatabaseFromSheets(token, linkedSheet.spreadsheetId);
        onReplaceDatabase(imported);
        const now = new Date().toLocaleString('pt-BR');
        saveLinkedSheet({ ...linkedSheet, lastSync: now });
        onNotify('Dados importados do Google Sheets para o sistema.', 'success');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Falha na comunicação com o Google Sheets.';
      if (msg.includes('401') || msg.toLowerCase().includes('invalid authentication')) {
        setNeedsAuth(true);
      }
      onNotify(msg, 'error');
    } finally {
      setBusy(false);
      setConfirmAction(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Autenticação Google */}
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-md bg-[#EBF1FA] text-[#0033A0] flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base text-slate-900">
                Integração Direta com Google Sheets
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Sua planilha funciona como banco de dados completo: armazena e carrega usuários, produtos (com fotos), inventários, movimentações, inspeções mensais e histórico.
              </p>
            </div>
          </div>

          {needsAuth ? (
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isLoggingIn}
              className="gsi-material-button inline-flex items-center gap-3 px-4 py-2 bg-white border border-slate-300 rounded-md text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <div className="w-4 h-4 shrink-0">
                <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: 'block' }}>
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                </svg>
              </div>
              <span>{isLoggingIn ? 'Conectando...' : 'Sign in with Google'}</span>
            </button>
          ) : (
            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Conta Google Conectada
                </div>
                <div className="text-xs text-slate-500">{googleUser?.email || googleUser?.displayName}</div>
              </div>
              <button
                type="button"
                onClick={handleGoogleSignOut}
                className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                Desconectar
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Configuração / Status da Planilha */}
      {!needsAuth && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6 space-y-5">
            <h3 className="font-display font-semibold text-base text-slate-900">
              1. Selecionar ou Criar Planilha
            </h3>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-3">
              <div className="text-xs font-semibold text-slate-800">
                Opção A — Criar automaticamente no seu Google Drive
              </div>
              <p className="text-xs text-slate-500">
                Gera uma nova planilha formatada no azul Saint-Gobain com as 8 abas oficiais e envia os registros atuais.
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmAction({ type: 'create' })}
                className="px-4 py-2 bg-[#0033A0] hover:bg-[#002370] text-white text-xs font-semibold rounded-md inline-flex items-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <Plus className="w-4 h-4" />
                Criar Planilha Saint-Gobain Agora
              </button>
            </div>

            <form onSubmit={handleRequestLink} className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-3">
              <div className="text-xs font-semibold text-slate-800">
                Opção B — Conectar uma planilha existente
              </div>
              <p className="text-xs text-slate-500">
                Cole a URL da sua Planilha Google (ex: <span className="font-mono">https://docs.google.com/spreadsheets/d/...</span>).
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={sheetInput}
                  onChange={(e) => setSheetInput(e.target.value)}
                  placeholder="Cole a URL ou ID da Planilha Google..."
                  className="flex-1 px-3 py-2 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#0033A0]"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded-md inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  Vincular
                </button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6 space-y-5">
            <h3 className="font-display font-semibold text-base text-slate-900">
              2. Sincronização de Dados
            </h3>

            {!linkedSheet ? (
              <div className="py-12 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-md">
                Nenhuma planilha vinculada no momento. Crie uma nova ou cole o link ao lado.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-4 border border-slate-200 rounded-md space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-slate-900">{linkedSheet.title}</div>
                      <div className="text-xs font-mono text-slate-500 mt-0.5 break-all">
                        ID: {linkedSheet.spreadsheetId}
                      </div>
                    </div>
                    <a
                      href={linkedSheet.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 text-xs font-semibold text-[#0033A0] bg-[#EBF1FA] hover:bg-[#dce7f7] rounded-md inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Abrir Planilha
                    </a>
                  </div>
                  {linkedSheet.lastSync && (
                    <div className="text-xs text-slate-500">
                      Última sincronização: <span className="font-mono">{linkedSheet.lastSync}</span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmAction({ type: 'push' })}
                    className="py-2.5 px-4 bg-[#0033A0] hover:bg-[#002370] text-white text-xs font-semibold rounded-md inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-60"
                  >
                    <UploadCloud className="w-4 h-4" />
                    Enviar Dados para Planilha
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmAction({ type: 'pull' })}
                    className="py-2.5 px-4 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-md inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-60"
                  >
                    <DownloadCloud className="w-4 h-4" />
                    Importar da Planilha
                  </button>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setConfirmAction({ type: 'unlink' })}
                    className="text-xs text-red-600 hover:underline"
                  >
                    Desvincular esta planilha
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Estrutura das Abas */}
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <h3 className="font-display font-semibold text-sm text-slate-900 mb-3">
          Estrutura Sincronizada no Google Sheets (8 Abas)
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          {SHEETS_TABS.map((t) => (
            <div key={t.title} className="p-3 border border-slate-200 rounded-md bg-slate-50/70">
              <div className="font-mono font-semibold text-[#0033A0]">{t.title}</div>
              <div className="text-slate-500 mt-1">{t.headers.length} colunas formatadas</div>
            </div>
          ))}
        </div>
      </div>

      {/* Modal de Confirmação Obrigatório para Operações Mutáveis */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-lg w-full max-w-md p-6">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-200">
              <div className="flex items-center gap-2 text-amber-600">
                <AlertTriangle className="w-4 h-4" />
                <h3 className="font-display font-bold text-base text-slate-900">
                  Confirmar Alteração no Google Sheets
                </h3>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmAction(null)}
                className="p-1 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-sm text-slate-600 space-y-2 mb-6">
              {confirmAction.type === 'create' && (
                <p>
                  Deseja criar uma nova Planilha Google chamada <strong>Saint-Gobain | Gestão de Inventário e Controle de Estoque</strong> na sua conta e gravar as 8 abas com os {db.produtos.length} produto(s), {db.movimentacoes.length} movimentação(ões) e {db.inspecoes.length} inspeção(ões) atuais?
                </p>
              )}
              {confirmAction.type === 'link' && (
                <p>
                  Deseja vincular a planilha <span className="font-mono text-xs">{confirmAction.spreadsheetId}</span> e criar automaticamente quaisquer abas ausentes dentre as 8 abas do sistema?
                </p>
              )}
              {confirmAction.type === 'push' && linkedSheet && (
                <p>
                  Esta ação irá atualizar e substituir o conteúdo das 8 abas na planilha <strong>{linkedSheet.title}</strong> pelos registros atuais do sistema ({db.produtos.length} produtos, {db.inventarios.length} inventários, {db.movimentacoes.length} movimentações e {db.inspecoes.length} inspeções). Deseja continuar?
                </p>
              )}
              {confirmAction.type === 'pull' && linkedSheet && (
                <p>
                  Esta ação irá importar os registros da planilha <strong>{linkedSheet.title}</strong> e substituir os dados locais atuais do navegador pelos dados da planilha. Deseja continuar?
                </p>
              )}
              {confirmAction.type === 'unlink' && (
                <p>
                  Deseja desvincular a planilha <strong>{linkedSheet?.title}</strong> deste aplicativo? Os dados na sua Planilha Google não serão excluídos.
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={executeConfirmedAction}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0033A0] hover:bg-[#002370] rounded-md whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {busy ? 'Processando...' : 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
