import { useRef, useState, type ChangeEvent } from 'react';
import { ArchiveRestore, Download, Upload } from 'lucide-react';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { useAuth } from '../../contexts/AuthContext';
import { describeSource, exportBackup, importSource, parseBackup, type ImportSource } from '../../lib/localImport';

function downloadJson(json: string) {
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `backup-assistencia-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export default function BackupPage() {
  const { user } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sources, setSources] = useState<ImportSource[]>([]);
  const [selectedId, setSelectedId] = useState('');

  const selected = sources.find((source) => source.id === selectedId);

  const handleExport = async () => {
    if (!user) return;
    setError('');
    setMessage('');
    try {
      downloadJson(await exportBackup(user.id));
      setMessage('Backup exportado. Guarde o arquivo em local seguro: ele contém dados dos seus clientes.');
    } catch (exportError) {
      console.error('Erro ao exportar backup:', exportError);
      setError('Não foi possível exportar o backup.');
    }
  };

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;

    setError('');
    setMessage('');
    try {
      const found = parseBackup(await file.text());
      setSources(found);
      setSelectedId((found.find((source) => source.email && source.email === user?.email) ?? found[0]).id);
    } catch (readError) {
      setError(readError instanceof Error ? readError.message : 'Não foi possível ler o backup.');
    } finally {
      input.value = '';
    }
  };

  const handleRestore = async (mode: 'juntar' | 'substituir') => {
    if (!user || !selected) return;
    setBusy(true);
    try {
      await importSource(user.id, selected, mode);
      setMessage(`Backup restaurado na nuvem: ${describeSource(selected)}.`);
    } catch (restoreError) {
      console.error('Erro ao restaurar backup:', restoreError);
      setError('Não foi possível confirmar a restauração. Verifique a internet e tente de novo.');
    } finally {
      setBusy(false);
      setSources([]);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm dark:border-blue-900/40 dark:bg-gray-900">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
            <ArchiveRestore className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-600 dark:text-blue-400">Segurança de Dados</p>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">Backup</h2>
          </div>
        </div>
        <p className="mt-4 text-sm text-gray-600 dark:text-gray-300">
          Seus dados ficam na nuvem e aparecem em qualquer aparelho com a sua conta. O backup é uma cópia extra em arquivo.
          Backups das versões antigas também podem ser restaurados aqui.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <Button onClick={handleExport}><Download className="h-4 w-4" /> Exportar backup</Button>
        <Button variant="secondary" onClick={() => inputRef.current?.click()}><Upload className="h-4 w-4" /> Restaurar backup</Button>
      </div>

      <input ref={inputRef} type="file" accept="application/json,.json" onChange={handleFile} className="hidden" />

      {message && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-900/20 dark:text-emerald-300">{message}</div>
      )}
      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-300">{error}</div>
      )}

      {selected && (
        <Modal title="Restaurar backup" onClose={() => { if (!busy) setSources([]); }} size="sm">
          <div className="space-y-4 text-sm text-gray-600 dark:text-gray-300">
            {sources.length > 1 && (
              <label className="block">
                <span className="mb-1 block font-medium">Conta dentro do backup</span>
                <select value={selectedId} onChange={(event) => setSelectedId(event.target.value)} className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-800">
                  {sources.map((source) => <option key={source.id} value={source.id}>{source.label} {source.email && `(${source.email})`}</option>)}
                </select>
              </label>
            )}
            <p>O arquivo tem: <span className="font-semibold">{describeSource(selected)}</span>.</p>
            <p><span className="font-semibold">Juntar</span> mantém o que já está na conta. <span className="font-semibold">Substituir</span> apaga os registros atuais que não estão no arquivo.</p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => handleRestore('juntar')} loading={busy}>Juntar</Button>
              <Button variant="outline" disabled={busy} onClick={() => handleRestore('substituir')} className="text-red-500">Substituir tudo</Button>
              <Button variant="secondary" disabled={busy} onClick={() => setSources([])}>Cancelar</Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
