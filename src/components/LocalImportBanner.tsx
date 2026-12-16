import { useState } from 'react';
import { CloudUpload } from 'lucide-react';
import { describeSource, findLocalSources, importSource, markLocalSourceImported } from '../lib/localImport';
import Button from './ui/Button';

/** Oferece levar para a nuvem os dados que as versões antigas guardavam neste navegador. */
export default function LocalImportBanner({ userId }: { userId: string }) {
  const [sources, setSources] = useState(findLocalSources);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleImport = async (sourceId: string) => {
    const source = sources.find((item) => item.id === sourceId);
    if (!source) return;

    setBusyId(sourceId);
    setError('');
    try {
      await importSource(userId, source, 'juntar');
      markLocalSourceImported(sourceId);
      setSources((current) => current.filter((item) => item.id !== sourceId));
      setMessage(`Dados enviados para a nuvem: ${describeSource(source)}.`);
    } catch (importError) {
      console.error('Erro ao enviar dados locais:', importError);
      setError('Não foi possível confirmar o envio. Seus dados continuam neste computador; tente de novo.');
    } finally {
      setBusyId(null);
    }
  };

  if (sources.length === 0 && !message) return null;

  return (
    <div className="mb-5 space-y-3 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900 dark:border-blue-900/40 dark:bg-blue-900/20 dark:text-blue-100">
      {message && <p role="status" className="font-medium">{message}</p>}
      {sources.length > 0 && (
        <div className="flex items-start gap-2">
          <CloudUpload className="mt-0.5 h-5 w-5 shrink-0" />
          <p>
            <span className="font-semibold">Encontramos dados salvos só neste computador.</span>{' '}
            Envie para a nuvem para ver em qualquer aparelho. Eles serão somados aos dados da sua conta.
          </p>
        </div>
      )}
      {sources.map((source) => (
        <div key={source.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-white p-3 dark:border-blue-900/40 dark:bg-gray-900">
          <div>
            <p className="font-semibold">{source.label}{source.email && ` (${source.email})`}</p>
            <p className="text-xs">{describeSource(source)}</p>
          </div>
          <Button onClick={() => handleImport(source.id)} loading={busyId === source.id} disabled={busyId !== null}>
            Enviar para a nuvem
          </Button>
        </div>
      ))}
      {error && <p role="alert" className="text-red-700 dark:text-red-300">{error}</p>}
      {sources.length === 0 && (
        <button type="button" onClick={() => setMessage('')} className="text-xs font-semibold underline">Fechar aviso</button>
      )}
    </div>
  );
}
