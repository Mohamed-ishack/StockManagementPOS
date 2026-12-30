import React, { useState, useRef, useEffect } from 'react';
import { Bell, AlertTriangle, CheckCircle, Info } from 'lucide-react';

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success';
  time: string;
}

export const NotificationArea: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications] = useState<NotificationItem[]>([
    {
      id: '1',
      title: 'Low Stock Alert',
      message: 'Product inventory is below threshold for 3 items',
      type: 'warning',
      time: '10m ago',
    },
    {
      id: '2',
      title: 'Payment Received',
      message: 'Payment received for Sale invoice #INV-1002',
      type: 'success',
      time: '1h ago',
    },
    {
      id: '3',
      title: 'Daily Summary Ready',
      message: 'Dashboard and periodic financial aggregates are up to date',
      type: 'info',
      time: '3h ago',
    },
  ]);

  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-slate-500 rounded-xl hover:bg-slate-100 transition focus:outline-hidden"
        aria-label="View notifications"
      >
        <Bell className="w-5 h-5" />
        <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-indigo-600 ring-2 ring-white" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 p-2 bg-white rounded-2xl shadow-xl border border-slate-100 z-50 animate-fade-in">
          <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">Notifications</h4>
            <span className="text-[11px] text-indigo-600 font-semibold">{notifications.length} new</span>
          </div>
          <div className="divide-y divide-slate-50 max-h-72 overflow-y-auto">
            {notifications.map((item) => (
              <div key={item.id} className="flex items-start p-3 space-x-3 hover:bg-slate-50/80 rounded-xl transition">
                <div className="mt-0.5 shrink-0">
                  {item.type === 'warning' && <AlertTriangle className="w-4 h-4 text-amber-500" />}
                  {item.type === 'success' && <CheckCircle className="w-4 h-4 text-emerald-500" />}
                  {item.type === 'info' && <Info className="w-4 h-4 text-indigo-500" />}
                </div>
                <div className="flex-1">
                  <p className="text-xs font-semibold text-slate-800">{item.title}</p>
                  <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">{item.message}</p>
                  <span className="text-[10px] text-slate-400 mt-1 block">{item.time}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
