import { useEffect, useState } from 'react';
import { CloudOff, TriangleAlert } from 'lucide-react';
import { subscribeSyncErrors } from '../lib/userData';

/** Avisa quando o aparelho está sem internet ou quando a nuvem recusou uma gravação. */
export default function SyncBanner() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const update = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    const unsubscribe = subscribeSyncErrors(() => setHasError(true));
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
      unsubscribe();
    };
  }, []);

  if (hasError) {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-2 bg-red-600 px-5 py-2 text-sm text-white">
        <TriangleAlert className="h-4 w-4 shrink-0" />
        A nuvem recusou uma alteração e ela pode não ter sido salva.
        <button type="button" onClick={() => window.location.reload()} className="font-semibold underline">Recarregar e conferir</button>
      </div>
    );
  }

  if (!isOnline) {
    return (
      <div role="status" className="flex items-center gap-2 bg-amber-500 px-5 py-2 text-sm font-medium text-gray-900">
        <CloudOff className="h-4 w-4 shrink-0" />
        Sem internet. Pode continuar: as alterações serão enviadas quando a conexão voltar.
      </div>
    );
  }

  return null;
}
