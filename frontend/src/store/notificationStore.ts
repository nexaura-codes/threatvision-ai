import { create } from 'zustand';
import { Notification } from '../types';
import { notificationsAPI } from '../services/api';

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  fetchNotifications: () => Promise<void>;
  markAsRead: (id: number) => Promise<void>;
  markAllAsRead: () => Promise<void>;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  loading: false,

  fetchNotifications: async () => {
    // Only fetch if authenticated
    if (!localStorage.getItem('access_token')) return;
    
    set({ loading: true });
    try {
      const data = await notificationsAPI.getNotifications();
      const unread = data.filter((n: Notification) => !n.is_read).length;
      set({ notifications: data, unreadCount: unread, loading: false });
    } catch (err) {
      set({ loading: false });
    }
  },

  markAsRead: async (id) => {
    try {
      await notificationsAPI.markRead(id);
      set((state) => {
        const updated = state.notifications.map((n) =>
          n.id === id ? { ...n, is_read: true } : n
        );
        return {
          notifications: updated,
          unreadCount: Math.max(0, state.unreadCount - 1),
        };
      });
    } catch (err) {
      console.error(err);
    }
  },

  markAllAsRead: async () => {
    try {
      await notificationsAPI.markAllRead();
      set((state) => ({
        notifications: state.notifications.map((n) => ({ ...n, is_read: true })),
        unreadCount: 0,
      }));
    } catch (err) {
      console.error(err);
    }
  },
}));
