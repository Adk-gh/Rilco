import type { ReactNode } from "react";

type PageShellProps = {
  /** Optional — the sticky header now carries the page title/description. */
  title?: string;
  subtitle?: string;
  children: ReactNode;
};

export default function PageShell({
  title,
  subtitle,
  children,
}: PageShellProps) {
  return (
    <section className="p-8">
      {(title || subtitle) && (
        <div className="mb-7 border-b border-zinc-200 pb-5">
          {title && (
            <h1 className="text-2xl font-bold text-zinc-900">{title}</h1>
          )}

          {subtitle && (
            <p className="mt-1 text-sm text-zinc-500">
              {subtitle}
            </p>
          )}
        </div>
      )}

      {children}
    </section>
  );
}