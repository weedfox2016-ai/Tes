import { useState, useCallback } from 'react';
import {
  LayoutDashboard,
  Package,
  ArrowLeftRight,
  ClipboardList,
  QrCode,
  ClipboardCheck,
  FileBarChart2,
  Users,
  Code2,
  FileSpreadsheet,
  LogOut,
  Menu,
  X
} from 'lucide-react';
import { AppView } from './types';
import { useInventoryStore } from './store/useInventoryStore';
import { AuthView } from './components/AuthView';
import { DashboardView } from './components/DashboardView';
import { ProductsView } from './components/ProductsView';
import { StockControlView } from './components/StockControlView';
import { InventoryView } from './components/InventoryView';
import { ScannerView } from './components/ScannerView';
import { InspectionsView } from './components/InspectionsView';
import { ReportsView } from './components/ReportsView';
import { UsersAuditView } from './components/UsersAuditView';
import { GoogleSheetsSyncView } from './components/GoogleSheetsSyncView';
import { GasProjectView } from './components/GasProjectView';

const NAV_ITEMS: Array<{ id: AppView; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'produtos', label: 'Cadastro de Produtos', icon: Package },
  { id: 'estoque', label: 'Controle de Estoque', icon: ArrowLeftRight },
  { id: 'inventario', label: 'Gestão de Inventário', icon: ClipboardList },
  { id: 'scanner', label: 'Leitura de Códigos', icon: QrCode },
  { id: 'inspecoes', label: 'Inspeção Mensal', icon: ClipboardCheck },
  { id: 'relatorios', label: 'Relatórios', icon: FileBarChart2 },
  { id: 'usuarios', label: 'Usuários e Auditoria', icon: Users },
  { id: 'google-sheets', label: 'Google Sheets', icon: FileSpreadsheet },
  { id: 'gas-export', label: 'Código Apps Script', icon: Code2 }
];

export default function App() {
  const store = useInventoryStore();
  const [view, setView] = useState<AppView>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const notify = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    window.setTimeout(() => setToast(null), 3500);
  }, []);

  if (!store.db) {
    return (
      <div className="min-h-screen bg-[#F4F6F9] flex items-center justify-center text-sm text-slate-500">
        Inicializando base de dados Saint-Gobain...
      </div>
    );
  }

  if (!store.usuarioLogado) {
    return (
      <>
        <AuthView
          onLogin={store.autenticar}
          onRegister={store.cadastrarUsuario}
          onNotify={notify}
        />
        {toast && (
          <div
            className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-md text-sm font-medium text-white shadow-lg ${
              toast.type === 'error' ? 'bg-red-600' : 'bg-emerald-700'
            }`}
          >
            {toast.msg}
          </div>
        )}
      </>
    );
  }

  const activeNav = NAV_ITEMS.find((item) => item.id === view) || NAV_ITEMS[0];

  const handleNavigate = (nextView: AppView) => {
    setView(nextView);
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex text-slate-900">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 no-print ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-md bg-[#0033A0] text-white flex items-center justify-center font-display font-bold text-sm shrink-0">
              SG
            </div>
            <div>
              <div className="font-display font-bold text-sm text-[#0033A0] leading-none">
                Saint-Gobain
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Inventário & Estoque
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="p-1 text-slate-500 lg:hidden"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-[13.5px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#EBF1FA] text-[#0033A0] font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 bg-slate-50/60 shrink-0">
          <div className="text-xs font-semibold text-slate-900 truncate">
            {store.usuarioLogado.nome}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 truncate">
            {store.usuarioLogado.setor} · {store.usuarioLogado.perfil}
          </div>
          <button
            type="button"
            onClick={store.sair}
            className="mt-3 w-full py-1.5 px-3 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-100 flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            Encerrar Sessão
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-4 shrink-0 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="p-2 text-slate-600 border border-slate-200 rounded-md lg:hidden"
              aria-label="Abrir menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">Saint-Gobain</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <h1 className="font-display font-bold text-slate-900 truncate">
                {activeNav.label}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleNavigate('google-sheets')}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0033A0] hover:bg-[#002370] rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Google Sheets
          </button>
        </header>

        <main className="flex-1 p-6 max-w-[1400px] w-full mx-auto">
          {view === 'dashboard' && (
            <DashboardView
              produtos={store.db.produtos}
              inventarios={store.db.inventarios}
              contagens={store.db.contagens}
              movimentacoes={store.db.movimentacoes}
              inspecoes={store.db.inspecoes}
            />
          )}

          {view === 'produtos' && (
            <ProductsView
              produtos={store.db.produtos}
              onSave={store.salvarProduto}
              onNotify={notify}
            />
          )}

          {view === 'estoque' && (
            <StockControlView
              produtos={store.db.produtos}
              movimentacoes={store.db.movimentacoes}
              onRegistrarMovimentacao={store.registrarMovimentacao}
              onNotify={notify}
            />
          )}

          {view === 'inventario' && (
            <InventoryView
              inventarios={store.db.inventarios}
              contagens={store.db.contagens}
              onCriarInventario={store.criarInventario}
              onRegistrarContagem={store.registrarContagem}
              onConcluirInventario={store.concluirInventario}
              onNotify={notify}
            />
          )}

          {view === 'scanner' && (
            <ScannerView
              produtos={store.db.produtos}
              onBuscarPorCodigo={store.buscarPorCodigo}
              onNotify={notify}
            />
          )}

          {view === 'inspecoes' && (
            <InspectionsView
              inspecoes={store.db.inspecoes}
              inspecoesItens={store.db.inspecoesItens}
              onGarantirMes={store.garantirInspecoesDoMes}
              onSalvarItem={store.salvarItemInspecao}
              onConcluirInspecao={store.concluirInspecao}
              onNotify={notify}
            />
          )}

          {view === 'relatorios' && (
            <ReportsView
              produtos={store.db.produtos}
              contagens={store.db.contagens}
              movimentacoes={store.db.movimentacoes}
              inspecoes={store.db.inspecoes}
              historico={store.db.historico}
            />
          )}

          {view === 'usuarios' && (
            <UsersAuditView
              usuarios={store.db.usuarios}
              historico={store.db.historico}
              onCadastrarUsuario={store.cadastrarUsuario}
              onAlternarStatus={store.alternarStatusUsuario}
              onNotify={notify}
            />
          )}

          {view === 'google-sheets' && (
            <GoogleSheetsSyncView
              db={store.db}
              onReplaceDatabase={store.replaceDatabase}
              onNotify={notify}
            />
          )}

          {view === 'gas-export' && <GasProjectView onNotify={notify} />}
        </main>
      </div>

      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-md text-sm font-medium text-white shadow-lg no-print ${
            toast.type === 'error' ? 'bg-red-600' : 'bg-emerald-700'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
