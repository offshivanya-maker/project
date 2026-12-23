import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export function SectionHeading({
  kicker,
  title,
  description,
}: {
  kicker?: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      {kicker && (
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.25em] text-cyber-400">
          {kicker}
        </p>
      )}
      <h2 className="section-title mt-3">{title}</h2>
      {description && <p className="mt-4 text-base leading-relaxed text-ink-300">{description}</p>}
    </div>
  );
}

export function PageHero({
  kicker,
  title,
  description,
}: {
  kicker: string;
  title: string;
  description: string;
}) {
  return (
    <section className="relative overflow-hidden border-b border-ink-700/60 bg-ink-900 py-16 sm:py-20">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.15]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(34,211,238,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,0.4) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          maskImage: 'radial-gradient(ellipse at center, black 30%, transparent 75%)',
        }}
      />
      <div className="container-x relative">
        <div className="max-w-3xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.25em] text-cyber-400">
            {kicker}
          </p>
          <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
            {title}
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-ink-300">{description}</p>
        </div>
      </div>
    </section>
  );
}

export function FeatureCard({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
}) {
  return (
    <div className="card card-hover p-6">
      <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-cyber-500/30 bg-cyber-500/10">
        <Icon className="h-5 w-5 text-cyber-400" />
      </span>
      <h3 className="mt-4 font-display text-lg font-semibold text-white">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-ink-300">{description}</p>
    </div>
  );
}

export function CtaLink({ to, children, variant = 'primary' }: { to: string; children: ReactNode; variant?: 'primary' | 'secondary' }) {
  return (
    <Link
      to={to}
      className={`${variant === 'primary' ? 'btn-primary' : 'btn-secondary'} group`}
    >
      {children}
      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16">
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-ink-600 border-t-cyber-400" />
      {label && <p className="text-sm text-ink-300">{label}</p>}
    </div>
  );
}

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="card flex flex-col items-center justify-center gap-2 p-10 text-center">
      <p className="font-display text-lg font-semibold text-white">{title}</p>
      {description && <p className="max-w-md text-sm text-ink-300">{description}</p>}
    </div>
  );
}
