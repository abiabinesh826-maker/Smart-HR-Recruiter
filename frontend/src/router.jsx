import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const RouterContext = createContext({
  location: { pathname: '/', search: '', hash: '' },
  navigate: () => {}
});

export function Router({ children }) {
  const [location, setLocation] = useState(() => ({
    pathname: window.location.pathname || '/',
    search: window.location.search || '',
    hash: window.location.hash || ''
  }));

  const updateLocation = useCallback(() => {
    setLocation({
      pathname: window.location.pathname || '/',
      search: window.location.search || '',
      hash: window.location.hash || ''
    });
  }, []);

  useEffect(() => {
    const handlePopState = () => updateLocation();
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [updateLocation]);

  const navigate = useCallback((to, options = {}) => {
    if (typeof to === 'number') {
      window.history.go(to);
      return;
    }
    const currentFull = window.location.pathname + window.location.search + window.location.hash;
    if (currentFull === to && !options.replace) return;

    if (options.replace) {
      window.history.replaceState(null, '', to);
    } else {
      window.history.pushState(null, '', to);
    }
    updateLocation();
  }, [updateLocation]);

  return (
    <RouterContext.Provider value={{ location, navigate }}>
      {children}
    </RouterContext.Provider>
  );
}

export function useNavigate() {
  const context = useContext(RouterContext);
  return context.navigate;
}

export function useLocation() {
  const context = useContext(RouterContext);
  return context.location;
}

export function Link({ to, children, className, onClick, ...props }) {
  const navigate = useNavigate();
  return (
    <a
      href={to}
      className={className}
      onClick={(e) => {
        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
          e.preventDefault();
          if (onClick) onClick(e);
          navigate(to);
        }
      }}
      {...props}
    >
      {children}
    </a>
  );
}

export function NavLink({ to, children, className = '', activeClassName = 'active', ...props }) {
  const { pathname } = useLocation();
  const isActive = pathname === to;

  return (
    <Link
      to={to}
      className={`${className}${isActive ? ` ${activeClassName}` : ''}`.trim()}
      aria-current={isActive ? 'page' : undefined}
      {...props}
    >
      {children}
    </Link>
  );
}

export default Router;

