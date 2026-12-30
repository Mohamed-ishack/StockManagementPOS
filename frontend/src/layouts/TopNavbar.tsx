import React from 'react';
import { Menu } from 'lucide-react';
import { Breadcrumb } from './Breadcrumb';
import { NotificationArea } from './NotificationArea';
import { UserMenu } from './UserMenu';

interface TopNavbarProps {
  onToggleSidebar: () => void;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({ onToggleSidebar }) => {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-16 px-4 md:px-6 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
      <div className="flex items-center space-x-3">
        <button
          onClick={onToggleSidebar}
          className="p-2 text-slate-500 rounded-xl hover:bg-slate-100 lg:hidden transition"
          aria-label="Toggle navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="hidden sm:block">
          <Breadcrumb />
        </div>
      </div>

      <div className="flex items-center space-x-2 md:space-x-4">
        <NotificationArea />
        <div className="h-6 w-px bg-slate-200" />
        <UserMenu />
      </div>
    </header>
  );
};
