/**
 * router.js — lightweight hash-based client-side router
 * No external dependencies. Supports:
 *   navigate(path)  — push to history
 *   useRouter()     — hook for current view + navigation
 */
import { useState, useEffect, createContext, useContext } from 'react';

export const RouterContext = createContext(null);

function parsePath(hash) {
  const path = hash.replace(/^#/, '') || '/';
  return path;
}

export function RouterProvider({ children }) {
  const [path, setPath] = useState(() => parsePath(window.location.hash));

  useEffect(() => {
    const onHashChange = () => setPath(parsePath(window.location.hash));
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (to) => {
    window.location.hash = to;
  };

  return (
    <RouterContext.Provider value={{ path, navigate }}>
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter() {
  return useContext(RouterContext);
}

export function Link({ to, children, className, onClick, ...props }) {
  const { navigate } = useRouter();
  const handleClick = (e) => {
    e.preventDefault();
    navigate(to);
    onClick?.();
  };
  return (
    <a href={`#${to}`} onClick={handleClick} className={className} {...props}>
      {children}
    </a>
  );
}
