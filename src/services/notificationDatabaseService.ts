import { supabase } from './supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface UserNotification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  notification_type: 'order' | 'promotion' | 'delivery' | 'system' | 'payment';
  is_read: boolean;
  data?: any;
  created_at: string;
  read_at?: string;
}

export interface CreateNotificationData {
  title: string;
  message: string;
  notification_type: 'order' | 'promotion' | 'delivery' | 'system' | 'payment';
  data?: any;
}

const NOTIFICATIONS_CACHE_KEY = 'user_notifications_cache';
const CACHE_DURATION = 15 * 60 * 1000; // 15 minutes

class NotificationDatabaseService {
  /**
   * Récupère toutes les notifications d'un utilisateur
   */
  async getUserNotifications(userId: string, limit = 50): Promise<UserNotification[]> {
    try {
      console.log('🔔 Fetching notifications for user:', userId);

      if (!supabase) {
        return this.getCachedNotifications(userId);
      }

      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('❌ Error fetching notifications:', error);
        return this.getCachedNotifications(userId);
      }

      const notifications = data || [];
      
      // Cache les notifications
      await this.cacheNotifications(userId, notifications);
      
      console.log(`✅ ${notifications.length} notifications fetched for user ${userId}`);
      return notifications;

    } catch (error) {
      console.error('❌ Error in getUserNotifications:', error);
      return this.getCachedNotifications(userId);
    }
  }

  /**
   * Récupère les notifications non lues d'un utilisateur
   */
  async getUnreadNotifications(userId: string): Promise<UserNotification[]> {
    try {
      const notifications = await this.getUserNotifications(userId);
      return notifications.filter(notif => !notif.is_read);
    } catch (error) {
      console.error('❌ Error getting unread notifications:', error);
      return [];
    }
  }

  /**
   * Compte les notifications non lues
   */
  async getUnreadCount(userId: string): Promise<number> {
    try {
      if (!supabase) {
        const cached = await this.getCachedNotifications(userId);
        return cached.filter(notif => !notif.is_read).length;
      }

      const { count, error } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('is_read', false);

      if (error) {
        console.error('❌ Error counting unread notifications:', error);
        return 0;
      }

      return count || 0;
    } catch (error) {
      console.error('❌ Error in getUnreadCount:', error);
      return 0;
    }
  }

  /**
   * Crée une nouvelle notification
   */
  async createNotification(userId: string, notificationData: CreateNotificationData): Promise<UserNotification> {
    try {
      console.log('🔔 Creating notification for user:', userId);

      if (!supabase) {
        throw new Error('Supabase not available');
      }

      const { data, error } = await supabase
        .from('notifications')
        .insert([{
          user_id: userId,
          title: notificationData.title,
          message: notificationData.message,
          notification_type: notificationData.notification_type,
          data: notificationData.data,
          is_read: false,
        }])
        .select()
        .single();

      if (error) {
        console.error('❌ Error creating notification:', error);
        throw new Error(`Erreur lors de la création de la notification: ${error.message}`);
      }

      // Invalider le cache
      await this.invalidateCache(userId);
      
      console.log('✅ Notification created successfully:', data.id);
      return data;

    } catch (error) {
      console.error('❌ Error in createNotification:', error);
      throw error;
    }
  }

  /**
   * Marque une notification comme lue
   */
  async markAsRead(userId: string, notificationId: string): Promise<void> {
    try {
      console.log('🔔 Marking notification as read:', notificationId);

      if (!supabase) {
        throw new Error('Supabase not available');
      }

      const { error } = await supabase
        .from('notifications')
        .update({ 
          is_read: true,
          read_at: new Date().toISOString()
        })
        .eq('id', notificationId)
        .eq('user_id', userId);

      if (error) {
        console.error('❌ Error marking notification as read:', error);
        throw new Error(`Erreur lors du marquage: ${error.message}`);
      }

      // Invalider le cache
      await this.invalidateCache(userId);
      
      console.log('✅ Notification marked as read:', notificationId);

    } catch (error) {
      console.error('❌ Error in markAsRead:', error);
      throw error;
    }
  }

  /**
   * Marque toutes les notifications comme lues
   */
  async markAllAsRead(userId: string): Promise<void> {
    try {
      console.log('🔔 Marking all notifications as read for user:', userId);

      if (!supabase) {
        throw new Error('Supabase not available');
      }

      const { error } = await supabase
        .from('notifications')
        .update({ 
          is_read: true,
          read_at: new Date().toISOString()
        })
        .eq('user_id', userId)
        .eq('is_read', false);

      if (error) {
        console.error('❌ Error marking all notifications as read:', error);
        throw new Error(`Erreur lors du marquage global: ${error.message}`);
      }

      // Invalider le cache
      await this.invalidateCache(userId);
      
      console.log('✅ All notifications marked as read for user:', userId);

    } catch (error) {
      console.error('❌ Error in markAllAsRead:', error);
      throw error;
    }
  }

  /**
   * Supprime une notification
   */
  async deleteNotification(userId: string, notificationId: string): Promise<void> {
    try {
      console.log('🔔 Deleting notification:', notificationId);

      if (!supabase) {
        throw new Error('Supabase not available');
      }

      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', notificationId)
        .eq('user_id', userId);

      if (error) {
        console.error('❌ Error deleting notification:', error);
        throw new Error(`Erreur lors de la suppression: ${error.message}`);
      }

      // Invalider le cache
      await this.invalidateCache(userId);
      
      console.log('✅ Notification deleted successfully:', notificationId);

    } catch (error) {
      console.error('❌ Error in deleteNotification:', error);
      throw error;
    }
  }

  /**
   * Supprime toutes les notifications lues
   */
  async deleteReadNotifications(userId: string): Promise<void> {
    try {
      console.log('🔔 Deleting read notifications for user:', userId);

      if (!supabase) {
        throw new Error('Supabase not available');
      }

      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('user_id', userId)
        .eq('is_read', true);

      if (error) {
        console.error('❌ Error deleting read notifications:', error);
        throw new Error(`Erreur lors de la suppression: ${error.message}`);
      }

      // Invalider le cache
      await this.invalidateCache(userId);
      
      console.log('✅ Read notifications deleted for user:', userId);

    } catch (error) {
      console.error('❌ Error in deleteReadNotifications:', error);
      throw error;
    }
  }

  /**
   * Cache les notifications en local
   */
  private async cacheNotifications(userId: string, notifications: UserNotification[]): Promise<void> {
    try {
      const cacheData = {
        notifications,
        timestamp: Date.now(),
        userId,
      };
      await AsyncStorage.setItem(`${NOTIFICATIONS_CACHE_KEY}_${userId}`, JSON.stringify(cacheData));
    } catch (error) {
      console.warn('⚠️ Failed to cache notifications:', error);
    }
  }

  /**
   * Récupère les notifications depuis le cache
   */
  private async getCachedNotifications(userId: string): Promise<UserNotification[]> {
    try {
      const cached = await AsyncStorage.getItem(`${NOTIFICATIONS_CACHE_KEY}_${userId}`);
      if (!cached) return this.getMockNotifications(userId);

      const cacheData = JSON.parse(cached);
      const isExpired = Date.now() - cacheData.timestamp > CACHE_DURATION;
      
      if (isExpired || cacheData.userId !== userId) {
        await AsyncStorage.removeItem(`${NOTIFICATIONS_CACHE_KEY}_${userId}`);
        return this.getMockNotifications(userId);
      }

      console.log(`🔔 Using cached notifications for user ${userId}`);
      return cacheData.notifications || [];
    } catch (error) {
      console.warn('⚠️ Failed to get cached notifications:', error);
      return this.getMockNotifications(userId);
    }
  }

  /**
   * Invalide le cache des notifications
   */
  private async invalidateCache(userId: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(`${NOTIFICATIONS_CACHE_KEY}_${userId}`);
    } catch (error) {
      console.warn('⚠️ Failed to invalidate notifications cache:', error);
    }
  }

  /**
   * Données mock pour le développement
   */
  private getMockNotifications(userId: string): UserNotification[] {
    return [
      {
        id: 'mock-1',
        user_id: userId,
        title: 'Commande livrée',
        message: 'Votre commande #CMD-2024-001 a été livrée avec succès',
        notification_type: 'delivery',
        is_read: false,
        data: { orderId: 'CMD-2024-001' },
        created_at: new Date(Date.now() - 30 * 60 * 1000).toISOString(), // 30 min ago
      },
      {
        id: 'mock-2',
        user_id: userId,
        title: 'Promotion spéciale',
        message: '🎉 50% de réduction sur votre prochaine commande',
        notification_type: 'promotion',
        is_read: false,
        data: { promoCode: 'PROMO50' },
        created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2h ago
      },
      {
        id: 'mock-3',
        user_id: userId,
        title: 'Commande confirmée',
        message: 'Votre commande #CMD-2024-002 a été confirmée',
        notification_type: 'order',
        is_read: true,
        data: { orderId: 'CMD-2024-002' },
        created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
        read_at: new Date(Date.now() - 23 * 60 * 60 * 1000).toISOString(),
      },
    ];
  }
}

export const notificationDatabaseService = new NotificationDatabaseService();
