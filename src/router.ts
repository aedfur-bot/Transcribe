import { useEffect, useState } from 'react';

export type Route =
  | { name: 'home' }
  | { name: 'new' }
  | { name: 'edit'; id: string }
  | { name: 'checklist'; id: string; focus?: string }
  | { name: 'summary'; id: string }
  | { name: 'diagram'; id: string };

/** Parse a hash like "#/inspection/abc/summary". Hash routing keeps the app working offline from any path. */
export function parseHash(hash: string): Route {
  const [path, query = ''] = hash.replace(/^#/, '').split('?');
  const parts = path.split('/').filter(Boolean);
  const params = new URLSearchParams(query);
  if (parts[0] === 'new') return { name: 'new' };
  if (parts[0] === 'inspection' && parts[1]) {
    const id = decodeURIComponent(parts[1]);
    if (parts[2] === 'summary') return { name: 'summary', id };
    if (parts[2] === 'edit') return { name: 'edit', id };
    if (parts[2] === 'diagram') return { name: 'diagram', id };
    return { name: 'checklist', id, focus: params.get('item') ?? undefined };
  }
  return { name: 'home' };
}

export function href(r: Route): string {
  switch (r.name) {
    case 'home':
      return '#/';
    case 'new':
      return '#/new';
    case 'edit':
      return `#/inspection/${encodeURIComponent(r.id)}/edit`;
    case 'summary':
      return `#/inspection/${encodeURIComponent(r.id)}/summary`;
    case 'diagram':
      return `#/inspection/${encodeURIComponent(r.id)}/diagram`;
    case 'checklist':
      return `#/inspection/${encodeURIComponent(r.id)}${r.focus ? `?item=${encodeURIComponent(r.focus)}` : ''}`;
  }
}

export function navigate(r: Route, replace = false): void {
  const h = href(r);
  if (replace) window.location.replace(h);
  else window.location.hash = h;
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const on = () => {
      setRoute(parseHash(window.location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}
