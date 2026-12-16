import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import type { ModuleId } from '../types/app';
import LoadingScreen from '../components/LoadingScreen';
import LocalImportBanner from '../components/LocalImportBanner';
import SyncBanner from '../components/SyncBanner';
import Button from '../components/ui/Button';
import { openUserData } from '../lib/userData';
import Sidebar from '../components/layout/Sidebar';
import AppHeader from '../components/layout/AppHeader';
import HomePage from './modules/HomePage';
import {
  BackupPage, OrdensPage, ClientesPage, FuncionariosPage, EstoquePage, OrcamentosPage,
  VendasPage, FluxoCaixaPage, AcompanhamentoPage,
} from './modules';
import { FormulariosPage } from './modules';

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const [active, setActive] = useState<ModuleId>('dashboard');
  const [collapsed, setCollapsed] = useState(false);

  const userId = user?.id ?? '';
  const [dataState, setDataState] = useState<'loading' | 'ready' | 'error'>('loading');

  // As telas só abrem com os dados carregados: antes disso, uma O.S. nova receberia um número já usado.
  useEffect(() => {
    let isCurrent = true;
    openUserData(userId)
      .then(() => { if (isCurrent) setDataState('ready'); })
      .catch(() => { if (isCurrent) setDataState('error'); });
    return () => { isCurrent = false; };
  }, [userId]);

  const firstName = user?.fullName?.split(' ')[0] ?? 'Usuário';

  function renderPage() {
    switch (active) {
      case 'backup':       return <BackupPage />;
      case 'formularios':   return <FormulariosPage />;
      case 'ordens':         return <OrdensPage onNavigate={setActive} />;
      case 'clientes':       return <ClientesPage />;
      case 'funcionarios':   return <FuncionariosPage />;
      case 'estoque':        return <EstoquePage />;
      case 'orcamentos':     return <OrcamentosPage />;
      case 'vendas':         return <VendasPage />;
      case 'fluxo-caixa':    return <FluxoCaixaPage />;
      case 'acompanhamento': return <AcompanhamentoPage />;
      default:               return <HomePage onNavigate={setActive} userName={firstName} />;
    }
  }

  if (dataState === 'loading') return <LoadingScreen message="Carregando seus dados..." />;

  if (dataState === 'error') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-gray-50 p-6 text-center dark:bg-gray-950">
        <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">Não foi possível abrir seus dados</h1>
        <p className="max-w-md text-sm text-gray-600 dark:text-gray-300">A nuvem recusou o acesso. Nada foi apagado. Tente de novo; se continuar, verifique as regras do Firebase.</p>
        <div className="flex gap-2">
          <Button onClick={() => window.location.reload()}>Tentar de novo</Button>
          <Button variant="secondary" onClick={logout}>Sair</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-gray-950 transition-colors">
      {/* Sidebar */}
      <Sidebar
        active={active}
        onNavigate={setActive}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((v) => !v)}
      />

      {/* Main area */}
      <div className="flex flex-col flex-1 overflow-hidden">
        <AppHeader
          active={active}
          userName={firstName}
          onLogout={logout}
        />

        <SyncBanner />

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-6">
          <LocalImportBanner userId={userId} />
          {renderPage()}
        </main>
      </div>
    </div>
  );
}
