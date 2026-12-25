import Image from 'next/image';

export default function Header({ name, onHome, onLogout }: { name: string; onHome?: () => void; onLogout: () => void }) {
  return (
    <header className="border-b border-white/10">
      <div className="max-w-[1184px] mx-auto px-4 sm:px-8 h-[72px] flex items-center justify-between gap-4">
        <button onClick={onHome} aria-label="Naar je shoots" className="min-h-[44px] flex items-center">
          <Image src="/logo.png" alt="Velaro" width={134} height={28} priority />
        </button>
        <div className="flex items-center gap-5 text-sm text-soft">
          <span className="hidden sm:block">{name}</span>
          <button onClick={onLogout} className="min-h-[44px] hover:text-white transition-colors">Uitloggen</button>
        </div>
      </div>
    </header>
  );
}
