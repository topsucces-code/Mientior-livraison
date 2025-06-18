import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../store/authStore';
import { 
  notificationDatabaseService, 
  UserNotification, 
  CreateNotificationData 
} from '../services/notificationDatabaseService';

// Query keys pour les notifications
export const notificationQueryKeys = {
  all: ['notifications'] as const,
  lists: () => [...notificationQueryKeys.all, 'list'] as const,
  list: (userId: string) => [...notificationQueryKeys.lists(), userId] as const,
  unread: (userId: string) => [...notificationQueryKeys.all, 'unread', userId] as const,
  count: (userId: string) => [...notificationQueryKeys.all, 'count', userId] as const,
};

/**
 * Hook pour récupérer les notifications d'un utilisateur
 */
export const useNotificationsQuery = (userId?: string, limit = 50) => {
  const { user } = useAuthStore();
  const finalUserId = userId || user?.id;
  const queryClient = useQueryClient();

  const notificationsQuery = useQuery({
    queryKey: notificationQueryKeys.list(finalUserId || ''),
    queryFn: async () => {
      if (!finalUserId) {
        throw new Error('User ID is required');
      }
      return notificationDatabaseService.getUserNotifications(finalUserId, limit);
    },
    enabled: !!finalUserId,
    staleTime: 5 * 60 * 1000, // 5 minutes (augmenté)
    gcTime: 20 * 60 * 1000, // 20 minutes
    retry: 2,
    refetchInterval: false, // Désactivé pour réduire les appels
    refetchIntervalInBackground: false,
  });

  const refresh = async () => {
    return notificationsQuery.refetch();
  };

  const invalidateNotifications = () => {
    queryClient.invalidateQueries({ queryKey: notificationQueryKeys.list(finalUserId || '') });
    queryClient.invalidateQueries({ queryKey: notificationQueryKeys.unread(finalUserId || '') });
    queryClient.invalidateQueries({ queryKey: notificationQueryKeys.count(finalUserId || '') });
  };

  return {
    notifications: notificationsQuery.data || [],
    loading: notificationsQuery.isLoading,
    error: notificationsQuery.error?.message || null,
    refreshing: notificationsQuery.isFetching && !notificationsQuery.isLoading,
    refresh,
    invalidateNotifications,
    isStale: notificationsQuery.isStale,
    dataUpdatedAt: notificationsQuery.dataUpdatedAt,
  };
};

/**
 * Hook pour récupérer les notifications non lues
 */
export const useUnreadNotificationsQuery = (userId?: string) => {
  const { user } = useAuthStore();
  const finalUserId = userId || user?.id;

  const unreadQuery = useQuery({
    queryKey: notificationQueryKeys.unread(finalUserId || ''),
    queryFn: async () => {
      if (!finalUserId) {
        throw new Error('User ID is required');
      }
      return notificationDatabaseService.getUnreadNotifications(finalUserId);
    },
    enabled: !!finalUserId,
    staleTime: 1 * 60 * 1000, // 1 minute
    gcTime: 10 * 60 * 1000, // 10 minutes
    retry: 2,
    refetchInterval: 15 * 1000, // Refetch toutes les 15 secondes
    refetchIntervalInBackground: false,
  });

  return {
    unreadNotifications: unreadQuery.data || [],
    loading: unreadQuery.isLoading,
    error: unreadQuery.error?.message || null,
    refresh: unreadQuery.refetch,
  };
};

/**
 * Hook pour compter les notifications non lues
 */
export const useUnreadCountQuery = (userId?: string) => {
  const { user } = useAuthStore();
  const finalUserId = userId || user?.id;

  const countQuery = useQuery({
    queryKey: notificationQueryKeys.count(finalUserId || ''),
    queryFn: async () => {
      if (!finalUserId) {
        throw new Error('User ID is required');
      }
      return notificationDatabaseService.getUnreadCount(finalUserId);
    },
    enabled: !!finalUserId,
    staleTime: 30 * 1000, // 30 secondes
    gcTime: 5 * 60 * 1000, // 5 minutes
    retry: 2,
    refetchInterval: 10 * 1000, // Refetch toutes les 10 secondes
    refetchIntervalInBackground: false,
  });

  return {
    unreadCount: countQuery.data || 0,
    loading: countQuery.isLoading,
    error: countQuery.error?.message || null,
    refresh: countQuery.refetch,
  };
};

/**
 * Hook pour créer une notification
 */
export const useCreateNotificationMutation = () => {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, notificationData }: { userId?: string; notificationData: CreateNotificationData }) => {
      const finalUserId = userId || user?.id;
      if (!finalUserId) {
        throw new Error('User not authenticated');
      }
      return notificationDatabaseService.createNotification(finalUserId, notificationData);
    },
    onSuccess: (newNotification, { userId }) => {
      const finalUserId = userId || user?.id;
      if (!finalUserId) return;

      // Invalider toutes les queries de notifications
      queryClient.invalidateQueries({ queryKey: notificationQueryKeys.list(finalUserId) });
      queryClient.invalidateQueries({ queryKey: notificationQueryKeys.unread(finalUserId) });
      queryClient.invalidateQueries({ queryKey: notificationQueryKeys.count(finalUserId) });
      
      // Ajouter optimistiquement la nouvelle notification au cache
      queryClient.setQueryData<UserNotification[]>(
        notificationQueryKeys.list(finalUserId),
        (oldNotifications) => {
          if (!oldNotifications) return [newNotification];
          return [newNotification, ...oldNotifications];
        }
      );
    },
    onError: (error) => {
      console.error('❌ Error creating notification:', error);
    },
  });
};

/**
 * Hook pour marquer une notification comme lue
 */
export const useMarkAsReadMutation = () => {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (notificationId: string) => {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }
      return notificationDatabaseService.markAsRead(user.id, notificationId);
    },
    onSuccess: (_, notificationId) => {
      if (!user?.id) return;

      // Invalider les queries
      queryClient.invalidateQueries({ queryKey: notificationQueryKeys.unread(user.id) });
      queryClient.invalidateQueries({ queryKey: notificationQueryKeys.count(user.id) });
      
      // Mettre à jour optimistiquement la notification dans le cache
      queryClient.setQueryData<UserNotification[]>(
        notificationQueryKeys.list(user.id),
        (oldNotifications) => {
          if (!oldNotifications) return [];
          return oldNotifications.map(notif => 
            notif.id === notificationId 
              ? { ...notif, is_read: true, read_at: new Date().toISOString() }
              : notif
          );
        }
      );
    },
    onError: (error) => {
      console.error('❌ Error marking notification as read:', error);
    },
  });
};

/**
 * Hook pour marquer toutes les notifications comme lues
 */
export const useMarkAllAsReadMutation = () => {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }
      return notificationDatabaseService.markAllAsRead(user.id);
    },
    onSuccess: () => {
      if (!user?.id) return;

      // Invalider toutes les queries de notifications
      queryClient.invalidateQueries({ queryKey: notificationQueryKeys.list(user.id) });
      queryClient.invalidateQueries({ queryKey: notificationQueryKeys.unread(user.id) });
      queryClient.invalidateQueries({ queryKey: notificationQueryKeys.count(user.id) });
      
      // Mettre à jour optimistiquement toutes les notifications dans le cache
      queryClient.setQueryData<UserNotification[]>(
        notificationQueryKeys.list(user.id),
        (oldNotifications) => {
          if (!oldNotifications) return [];
          return oldNotifications.map(notif => ({
            ...notif,
            is_read: true,
            read_at: notif.read_at || new Date().toISOString(),
          }));
        }
      );
    },
    onError: (error) => {
      console.error('❌ Error marking all notifications as read:', error);
    },
  });
};

/**
 * Hook pour supprimer une notification
 */
export const useDeleteNotificationMutation = () => {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (notificationId: string) => {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }
      return notificationDatabaseService.deleteNotification(user.id, notificationId);
    },
    onSuccess: (_, deletedNotificationId) => {
      if (!user?.id) return;

      // Invalider les queries
      queryClient.invalidateQueries({ queryKey: notificationQueryKeys.unread(user.id) });
      queryClient.invalidateQueries({ queryKey: notificationQueryKeys.count(user.id) });
      
      // Supprimer optimistiquement la notification du cache
      queryClient.setQueryData<UserNotification[]>(
        notificationQueryKeys.list(user.id),
        (oldNotifications) => {
          if (!oldNotifications) return [];
          return oldNotifications.filter(notif => notif.id !== deletedNotificationId);
        }
      );
    },
    onError: (error) => {
      console.error('❌ Error deleting notification:', error);
    },
  });
};

/**
 * Hook combiné pour toutes les opérations de notifications
 */
export const useNotifications = (userId?: string, limit = 50) => {
  const notificationsQuery = useNotificationsQuery(userId, limit);
  const unreadQuery = useUnreadNotificationsQuery(userId);
  const countQuery = useUnreadCountQuery(userId);
  const createMutation = useCreateNotificationMutation();
  const markAsReadMutation = useMarkAsReadMutation();
  const markAllAsReadMutation = useMarkAllAsReadMutation();
  const deleteMutation = useDeleteNotificationMutation();

  const createNotification = async (notificationData: CreateNotificationData, targetUserId?: string) => {
    return createMutation.mutateAsync({ userId: targetUserId, notificationData });
  };

  const markAsRead = async (notificationId: string) => {
    return markAsReadMutation.mutateAsync(notificationId);
  };

  const markAllAsRead = async () => {
    return markAllAsReadMutation.mutateAsync();
  };

  const deleteNotification = async (notificationId: string) => {
    return deleteMutation.mutateAsync(notificationId);
  };

  const getNotificationById = (notificationId: string): UserNotification | undefined => {
    return notificationsQuery.notifications.find(notif => notif.id === notificationId);
  };

  const getNotificationsByType = (type: UserNotification['notification_type']): UserNotification[] => {
    return notificationsQuery.notifications.filter(notif => notif.notification_type === type);
  };

  return {
    // Data
    notifications: notificationsQuery.notifications,
    unreadNotifications: unreadQuery.unreadNotifications,
    unreadCount: countQuery.unreadCount,
    
    // Loading states
    loading: notificationsQuery.loading || unreadQuery.loading || countQuery.loading,
    refreshing: notificationsQuery.refreshing,
    
    // Error states
    error: notificationsQuery.error || unreadQuery.error || countQuery.error,
    
    // Mutation states
    creating: createMutation.isPending,
    markingAsRead: markAsReadMutation.isPending,
    markingAllAsRead: markAllAsReadMutation.isPending,
    deleting: deleteMutation.isPending,
    
    // Actions
    refresh: notificationsQuery.refresh,
    createNotification,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    
    // Utilities
    getNotificationById,
    getNotificationsByType,
    
    // Query info
    isStale: notificationsQuery.isStale,
    dataUpdatedAt: notificationsQuery.dataUpdatedAt,
  };
};
