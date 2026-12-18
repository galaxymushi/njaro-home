export default function Loader({ full = false, label = 'Inapakia...' }: { full?: boolean; label?: string }) {
  return (
    <div className={full ? 'min-h-screen flex items-center justify-center bg-[var(--bg)]' : 'flex items-center justify-center py-16'}>
      <div className="flex flex-col items-center gap-3">
        <div className="relative w-12 h-12">
          <div className="absolute inset-0 rounded-full border-4 border-blue-500/20"></div>
          <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-blue-400 animate-spin"></div>
        </div>
        <p className="text-sm text-[var(--text-dim)] font-medium">{label}</p>
      </div>
    </div>
  );
}
