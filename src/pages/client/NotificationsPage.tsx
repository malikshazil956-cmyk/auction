import React, { useState, useEffect } from 'react';
import { NotificationItem } from '../../types';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { Bell, Check, Mail, Phone, Clock, AlertCircle } from 'lucide-react';

export const NotificationsPage: React.FC = () => {
  const { refreshUser } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchNotifs = async () => {
    setIsLoading(true);
    try {
      const data = await apiRequest<NotificationItem[]>('/api/notifications');
      setNotifications(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifs();
  }, []);

  const handleMarkRead = async (id: string) => {
    try {
      await apiRequest(`/api/notifications/${id}/read`, { method: 'POST' });
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: 1 } : n));
      await refreshUser();
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiRequest('/api/notifications/read-all', { method: 'POST' });
      setNotifications(prev => prev.map(n => ({ ...n, is_read: 1 })));
      await refreshUser();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-black text-slate-100 tracking-tight flex items-center gap-2">
            <Bell className="w-6 h-6 text-amber-500" />
            Notifications & Dispatch Queue
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            In-app system notifications and multi-channel delivery queue records.
          </p>
        </div>

        {notifications.some(n => n.is_read === 0) && (
          <button
            onClick={handleMarkAllRead}
            className="text-xs font-semibold text-amber-400 hover:text-amber-300"
          >
            Mark all as read
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="py-24 text-center">
          <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
        </div>
      ) : notifications.length === 0 ? (
        <div className="p-8 rounded-xl bg-slate-900 border border-slate-800 text-center text-xs text-slate-500 font-mono">
          No notifications recorded.
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`p-4 rounded-xl border transition-colors space-y-2 ${
                n.is_read === 0
                  ? 'bg-slate-900 border-amber-500/40 shadow-lg'
                  : 'bg-slate-900/40 border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {n.channel === 'email' ? (
                    <Mail className="w-4 h-4 text-blue-400" />
                  ) : n.channel === 'whatsapp' ? (
                    <Phone className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Bell className="w-4 h-4 text-amber-400" />
                  )}
                  <span className="text-sm font-bold text-slate-200">{n.title}</span>
                  <span className="text-[10px] font-mono uppercase text-slate-500">({n.channel})</span>
                </div>

                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    n.delivery_status === 'sent'
                      ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                      : n.delivery_status === 'not_configured'
                      ? 'bg-slate-950 text-slate-500 border border-slate-800'
                      : 'bg-amber-950 text-amber-400 border border-amber-800'
                  }`}>
                    {n.delivery_status.replace('_', ' ')}
                  </span>
                  <span className="text-slate-500">{new Date(n.created_at).toLocaleTimeString()}</span>
                  {n.is_read === 0 && (
                    <button
                      onClick={() => handleMarkRead(n.id)}
                      className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
                      title="Mark as read"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed font-sans">{n.message}</p>
              {n.error_message && (
                <div className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>Provider status: {n.error_message}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
