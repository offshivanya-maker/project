import { Link, useLocation } from 'react-router-dom';
import { Shield, Send } from 'lucide-react';

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2.5 group">
      <span className="relative flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-cyber-500/20 to-volt-600/10 border border-cyber-500/40 shadow-glow-sm group-hover:shadow-glow transition-shadow">
        <Shield className="h-5 w-5 text-cyber-400" strokeWidth={2.2} />
      </span>
      {!compact && (
        <span className="font-display text-xl font-bold tracking-[0.18em] text-white">
          XENO<span className="text-cyber-400">PIAS</span>
        </span>
      )}
    </Link>
  );
}

export function TelegramMark({ className = 'h-5 w-5' }: { className?: string }) {
  return <Send className={`${className} text-cyber-400`} />;
}
