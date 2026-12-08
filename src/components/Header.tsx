import type { ReactNode } from 'react';

export function Header({ title, back, right }: { title: string; back?: string; right?: ReactNode }) {
  return (
    <header className="app-header">
      {back ? (
        <a className="icon-btn" href={back} aria-label="Back">
          ←
        </a>
      ) : (
        <span className="icon-spacer" />
      )}
      <h1>{title}</h1>
      {right ?? <span className="icon-spacer" />}
    </header>
  );
}
