import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface Props {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
  actions?: ReactNode;
}

export function EmptyState({ icon: Icon, title, children, actions }: Props) {
  return (
    <section className="mx-auto max-w-xl animate-rise px-5 py-20 text-center">
      <Icon className="mx-auto size-12 text-accent" aria-hidden />
      <h1 className="mt-5 text-3xl font-bold">{title}</h1>
      <div className="mt-3 text-muted">{children}</div>
      {actions && <div className="mt-8 flex flex-wrap justify-center gap-3">{actions}</div>}
    </section>
  );
}
