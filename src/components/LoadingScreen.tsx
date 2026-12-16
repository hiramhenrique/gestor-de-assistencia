export default function LoadingScreen({ message }: { message: string }) {
  return (
    <div role="status" className="flex min-h-screen flex-col items-center justify-center gap-3 bg-gray-50 text-sm text-gray-500 dark:bg-gray-950 dark:text-gray-400">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-violet-200 border-t-violet-600" />
      {message}
    </div>
  );
}
