import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

export const Breadcrumb: React.FC = () => {
  const location = useLocation();
  const pathnames = location.pathname.split('/').filter((x) => x);

  const getBreadcrumbLabel = (name: string): string => {
    return name.charAt(0).toUpperCase() + name.slice(1).replace('-', ' ');
  };

  return (
    <nav className="flex items-center space-x-2 text-sm text-slate-500" aria-label="Breadcrumb">
      <Link
        to="/dashboard"
        className="flex items-center hover:text-indigo-600 transition text-slate-400 hover:text-slate-600"
      >
        <Home className="w-4 h-4" />
      </Link>
      {pathnames.map((name, index) => {
        const routeTo = `/${pathnames.slice(0, index + 1).join('/')}`;
        const isLast = index === pathnames.length - 1;

        return (
          <React.Fragment key={routeTo}>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            {isLast ? (
              <span className="font-semibold text-slate-800">{getBreadcrumbLabel(name)}</span>
            ) : (
              <Link to={routeTo} className="hover:text-indigo-600 transition">
                {getBreadcrumbLabel(name)}
              </Link>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
};
