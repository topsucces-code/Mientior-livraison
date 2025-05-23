import { useState, useEffect, useRef } from 'react';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { navigate } from '../navigation/navigationUtils'; // Import the navigate function
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { useAuthStore } from '../store/authStore';
import { notificationService } from '../services/supabase';

// Configuration des notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

interface UseNotificationsReturn {
  expoPushToken: string | null;
  notification: Notifications.Notification | null;
  loading: boolean;
  error: string | null;
  registerForPushNotifications: () => Promise<string | null>;
  sendPushNotification: (token: string, title: string, body: string, data?: any) => Promise<void>;
  scheduleLocalNotification: (title: string, body: string, trigger: Notifications.NotificationTriggerInput, data?: any) => Promise<string>;
  cancelNotification: (identifier: string) => Promise<void>;
  cancelAllNotifications: () => Promise<void>;
  getBadgeCount: () => Promise<number>;
  setBadgeCount: (count: number) => Promise<void>;
}

export const useNotifications = (): UseNotificationsReturn => {
  const [expoPushToken, setExpoPushToken] = useState<string | null>(null);
  const [notification, setNotification] = useState<Notifications.Notification | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const { user } = useAuthStore();
  const notificationListener = useRef<Notifications.Subscription>();
  const responseListener = useRef<Notifications.Subscription>();

  useEffect(() => {
    // Enregistrer pour les notifications push
    registerForPushNotifications();

    // Écouter les notifications reçues
    notificationListener.current = Notifications.addNotificationReceivedListener(notification => {
      setNotification(notification);
      handleNotificationReceived(notification);
    });

    // Écouter les réponses aux notifications
    responseListener.current = Notifications.addNotificationResponseReceivedListener(response => {
      handleNotificationResponse(response);
    });

    return () => {
      if (notificationListener.current) {
        Notifications.removeNotificationSubscription(notificationListener.current);
      }
      if (responseListener.current) {
        Notifications.removeNotificationSubscription(responseListener.current);
      }
    };
  }, []);

  const registerForPushNotifications = async (): Promise<string | null> => {
    try {
      setLoading(true);
      setError(null);

      if (!Device.isDevice) {
        setError('Les notifications push ne fonctionnent que sur des appareils physiques');
        return null;
      }

      // Vérifier les permissions existantes
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      // Demander la permission si nécessaire
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        setError('Permission refusée pour les notifications push');
        return null;
      }

      // Obtenir le token Expo Push
      let token;
      if (Constants.expoConfig?.extra?.eas?.projectId) {
        token = await Notifications.getExpoPushTokenAsync({
          projectId: Constants.expoConfig.extra.eas.projectId,
        });
      } else {
        token = await Notifications.getExpoPushTokenAsync();
      }

      setExpoPushToken(token.data);

      // Configuration spécifique Android
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'default',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF231F7C',
          sound: 'default',
        });

        // Canal pour les commandes
        await Notifications.setNotificationChannelAsync('orders', {
          name: 'Commandes',
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
          sound: 'default',
        });

        // Canal pour les livraisons
        await Notifications.setNotificationChannelAsync('deliveries', {
          name: 'Livraisons',
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 500, 250, 500],
          sound: 'default',
        });

        // Canal pour les promotions
        await Notifications.setNotificationChannelAsync('promotions', {
          name: 'Promotions',
          importance: Notifications.AndroidImportance.DEFAULT,
          sound: 'default',
        });
      }

      return token.data;
    } catch (err: any) {
      setError(err.message || 'Erreur lors de l\'enregistrement pour les notifications');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const sendPushNotification = async (
    token: string, 
    title: string, 
    body: string, 
    data?: any
  ): Promise<void> => {
    const message = {
      to: token,
      sound: 'default',
      title,
      body,
      data: data || {},
    };

    try {
      const response = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Accept-encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(message),
      });

      if (!response.ok) {
        throw new Error('Erreur lors de l\'envoi de la notification');
      }
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  const scheduleLocalNotification = async (
    title: string,
    body: string,
    trigger: Notifications.NotificationTriggerInput,
    data?: any
  ): Promise<string> => {
    try {
      const identifier = await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data: data || {},
          sound: 'default',
        },
        trigger,
      });
      
      return identifier;
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  const cancelNotification = async (identifier: string): Promise<void> => {
    try {
      await Notifications.cancelScheduledNotificationAsync(identifier);
    } catch (error: any) { // Changed variable name from e/err to error
      setError(error.message);
      throw error;
    }
  };

  const cancelAllNotifications = async (): Promise<void> => {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  const getBadgeCount = async (): Promise<number> => {
    try {
      return await Notifications.getBadgeCountAsync();
    } catch (err) {
      return 0;
    }
  };

  const setBadgeCount = async (count: number): Promise<void> => {
    try {
      await Notifications.setBadgeCountAsync(count);
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  const handleNotificationReceived = async (notification: Notifications.Notification) => {
    // Logique personnalisée quand une notification est reçue
    const { data } = notification.request.content;
    
    // Marquer comme lue si c'est une notification de l'app
    if (data.notificationId && user) {
      try {
        await notificationService.markAsRead(data.notificationId);
      } catch (err) {
        console.warn('Erreur lors du marquage comme lu:', err);
      }
    }

    // Mettre à jour le badge
    if (user) {
      try {
        const unreadNotifications = await notificationService.getByUser(user.id, true);
        await setBadgeCount(unreadNotifications.length);
      } catch (err) {
        console.warn('Erreur lors de la mise à jour du badge:', err);
      }
    }
  };

  const handleNotificationResponse = (response: Notifications.NotificationResponse) => {
    // Logique personnalisée quand l'utilisateur tape sur une notification
    const { data }: { data: any } = response.notification.request.content; // Explicitly type data as any for now

    console.log('Handling notification response with data:', data);

    // Navigation basée sur le type de notification
    if (data && data.type) {
      switch (data.type) {
        case notificationUtils.NotificationTypes.ORDER_CONFIRMED:
        case notificationUtils.NotificationTypes.ORDER_READY:
          // Assuming data.orderId exists. This might be data.orderNumber or similar.
          if (data.orderId) {
            console.log("Navigating to OrderDetailScreen with orderId:", data.orderId);
            navigate('OrderDetailScreen', { orderId: data.orderId });
          } else {
            console.warn("Notification data for order is missing orderId:", data);
          }
          break;
        case notificationUtils.NotificationTypes.DELIVERY_IN_PROGRESS:
        case notificationUtils.NotificationTypes.DELIVERY_COMPLETED:
          // Assuming data.deliveryId exists.
          if (data.deliveryId) {
            console.log("Navigating to DeliveryTrackingScreen with deliveryId:", data.deliveryId);
            navigate('DeliveryTrackingScreen', { deliveryId: data.deliveryId });
          } else {
            console.warn("Notification data for delivery tracking is missing deliveryId:", data);
          }
          break;
        case notificationUtils.NotificationTypes.DELIVERY_ASSIGNED:
          // Assuming data.deliveryId exists.
          if (data.deliveryId) {
            console.log("Navigating to DeliveryDetailScreen with deliveryId:", data.deliveryId);
            navigate('DeliveryDetailScreen', { deliveryId: data.deliveryId });
          } else {
            console.warn("Notification data for delivery assignment is missing deliveryId:", data);
          }
          break;
        case notificationUtils.NotificationTypes.PROMOTION:
          if (data.promotionId) {
            console.log("Navigating to PromotionScreen with promotionId:", data.promotionId);
            // Example: navigate('PromotionScreen', { promotionId: data.promotionId });
          } else if (data.screen) { // More generic navigation
            console.log(`Navigating to screen: ${data.screen} with params:`, data.params);
            // Example: navigate(data.screen, data.params);
          } else {
            console.log("Promotion notification tapped, but no specific navigation path defined in data:", data);
          }
          break;
        default:
          console.log(`Notification type "${data.type}" received, no specific navigation handler.`);
          // Optionally, navigate to a default screen e.g. home or notifications list
          // navigate('HomeScreen');
          break;
      }
    } else {
      console.warn('Notification response data or data.type is missing.', data);
    }
  };

  return {
    expoPushToken,
    notification,
    loading,
    error,
    registerForPushNotifications,
    sendPushNotification,
    scheduleLocalNotification,
    cancelNotification,
    cancelAllNotifications,
    getBadgeCount,
    setBadgeCount,
  };
};

// Utilitaires pour les notifications
export const notificationUtils = {
  // Types de notifications prédéfinis
  NotificationTypes: {
    ORDER_CONFIRMED: 'commande_confirmee',
    ORDER_READY: 'commande_prete',
    DELIVERY_ASSIGNED: 'livreur_assigne',
    DELIVERY_IN_PROGRESS: 'livraison_en_cours',
    DELIVERY_COMPLETED: 'livraison_terminee',
    PAYMENT_SUCCESS: 'paiement_reussi',
    PROMOTION: 'promotion',
    SYSTEM: 'systeme',
  },

  // Templates de notifications
  getNotificationTemplate(type: string, data: any) {
    const templates = {
      commande_confirmee: {
        title: 'Commande confirmée',
        body: `Votre commande #${data.orderNumber} a été confirmée et sera préparée sous peu.`,
        channelId: 'orders',
      },
      commande_prete: {
        title: 'Commande prête',
        body: `Votre commande #${data.orderNumber} est prête pour la livraison.`,
        channelId: 'orders',
      },
      livreur_assigne: {
        title: 'Livreur assigné',
        body: `${data.deliveryPersonName} va livrer votre commande.`,
        channelId: 'deliveries',
      },
      livraison_en_cours: {
        title: 'Livraison en cours',
        body: `Votre commande est en route. Temps estimé: ${data.estimatedTime} min.`,
        channelId: 'deliveries',
      },
      livraison_terminee: {
        title: 'Livraison terminée',
        body: 'Votre commande a été livrée avec succès. Bon appétit !',
        channelId: 'deliveries',
      },
      paiement_reussi: {
        title: 'Paiement confirmé',
        body: `Votre paiement de ${data.amount} ${data.currency} a été traité avec succès.`,
        channelId: 'orders',
      },
      promotion: {
        title: data.title || 'Promotion spéciale',
        body: data.message || 'Découvrez nos offres du moment !',
        channelId: 'promotions',
      },
    };

    return templates[type as keyof typeof templates] || {
      title: 'Notification',
      body: data.message || 'Vous avez une nouvelle notification.',
      channelId: 'default',
    };
  },

  // Programmer une notification de rappel
  async scheduleReminderNotification(
    title: string,
    body: string,
    minutesFromNow: number,
    data?: any
  ): Promise<string> {
    const triggerDate = new Date();
    triggerDate.setMinutes(triggerDate.getMinutes() + minutesFromNow);

    return await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: data || {},
        sound: 'default',
      },
      trigger: {
        date: triggerDate,
      },
    });
  },

  // Formater le temps pour les notifications
  formatTimeForNotification(minutes: number): string {
    if (minutes < 60) {
      return `${minutes} min`;
    }
    
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    
    if (remainingMinutes === 0) {
      return `${hours}h`;
    }
    
    return `${hours}h ${remainingMinutes}min`;
  },
}; 