import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../store/authStore';

interface DeliveryStats {
  todayEarnings: number;
  todayDeliveries: number;
  weeklyEarnings: number;
  weeklyDeliveries: number;
  rating: number;
  totalRatings: number;
}

interface PendingOrder {
  id: string;
  orderNumber: string;
  restaurant: string;
  customerAddress: string;
  distance: string;
  estimatedTime: string;
  earnings: number;
  priority: 'normal' | 'urgent';
}

const DeliveryHomeScreen = () => {
  const { user } = useAuthStore();
  const [isOnline, setIsOnline] = useState(false);
  const [stats, setStats] = useState<DeliveryStats>({
    todayEarnings: 15750,
    todayDeliveries: 8,
    weeklyEarnings: 89500,
    weeklyDeliveries: 42,
    rating: 4.8,
    totalRatings: 156,
  });

  const [pendingOrders, setPendingOrders] = useState<PendingOrder[]>([
    {
      id: '1',
      orderNumber: 'CMD-2024-001',
      restaurant: 'Chez Maman Africa',
      customerAddress: 'Cocody, Riviera Golf',
      distance: '2.5 km',
      estimatedTime: '15 min',
      earnings: 2500,
      priority: 'urgent',
    },
    {
      id: '2',
      orderNumber: 'CMD-2024-002',
      restaurant: 'Le Jardin Gourmand',
      customerAddress: 'Marcory, Zone 4',
      distance: '3.8 km',
      estimatedTime: '20 min',
      earnings: 3000,
      priority: 'normal',
    },
  ]);

  const toggleOnlineStatus = () => {
    setIsOnline(!isOnline);
    Alert.alert(
      'Statut mis à jour',
      isOnline ? 'Vous êtes maintenant hors ligne' : 'Vous êtes maintenant en ligne'
    );
  };

  const acceptOrder = (orderId: string) => {
    Alert.alert(
      'Accepter la commande',
      'Voulez-vous accepter cette commande ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Accepter',
          onPress: () => {
            setPendingOrders(orders => orders.filter(order => order.id !== orderId));
            Alert.alert('Succès', 'Commande acceptée !');
          },
        },
      ]
    );
  };

  const rejectOrder = (orderId: string) => {
    setPendingOrders(orders => orders.filter(order => order.id !== orderId));
  };

  const renderStatCard = (title: string, value: string, icon: string, color: string) => (
    <View style={[styles.statCard, { borderLeftColor: color }]}>
      <View style={styles.statHeader}>
        <Ionicons name={icon as any} size={24} color={color} />
        <Text style={styles.statTitle}>{title}</Text>
      </View>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );

  const renderPendingOrder = (order: PendingOrder) => (
    <View key={order.id} style={[styles.orderCard, order.priority === 'urgent' && styles.urgentOrder]}>
      <View style={styles.orderHeader}>
        <Text style={styles.orderNumber}>#{order.orderNumber}</Text>
        {order.priority === 'urgent' && (
          <View style={styles.urgentBadge}>
            <Text style={styles.urgentText}>URGENT</Text>
          </View>
        )}
      </View>

      <View style={styles.orderInfo}>
        <View style={styles.orderRow}>
          <Ionicons name="restaurant" size={16} color="#666" />
          <Text style={styles.orderText}>{order.restaurant}</Text>
        </View>
        <View style={styles.orderRow}>
          <Ionicons name="location" size={16} color="#666" />
          <Text style={styles.orderText}>{order.customerAddress}</Text>
        </View>
        <View style={styles.orderRow}>
          <Ionicons name="car" size={16} color="#666" />
          <Text style={styles.orderText}>{order.distance} • {order.estimatedTime}</Text>
        </View>
      </View>

      <View style={styles.orderFooter}>
        <Text style={styles.earnings}>+{order.earnings.toLocaleString()} FCFA</Text>
        <View style={styles.orderActions}>
          <TouchableOpacity
            style={styles.rejectButton}
            onPress={() => rejectOrder(order.id)}
          >
            <Ionicons name="close" size={20} color="#F44336" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.acceptButton}
            onPress={() => acceptOrder(order.id)}
          >
            <Ionicons name="checkmark" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Bonjour, {user?.firstName || 'Livreur'} 👋</Text>
            <Text style={styles.subtitle}>Prêt pour une nouvelle journée ?</Text>
          </View>
          <View style={styles.onlineToggle}>
            <Text style={[styles.statusText, { color: isOnline ? '#4CAF50' : '#F44336' }]}>
              {isOnline ? 'En ligne' : 'Hors ligne'}
            </Text>
            <Switch
              value={isOnline}
              onValueChange={toggleOnlineStatus}
              trackColor={{ false: '#E0E0E0', true: '#4CAF50' }}
              thumbColor={isOnline ? '#fff' : '#fff'}
            />
          </View>
        </View>

        {/* Stats Grid */}
        <View style={styles.statsContainer}>
          <View style={styles.statsRow}>
            {renderStatCard('Aujourd\'hui', `${stats.todayEarnings.toLocaleString()} FCFA`, 'wallet', '#4CAF50')}
            {renderStatCard('Livraisons', `${stats.todayDeliveries}`, 'bicycle', '#2196F3')}
          </View>
          <View style={styles.statsRow}>
            {renderStatCard('Cette semaine', `${stats.weeklyEarnings.toLocaleString()} FCFA`, 'trending-up', '#FF9800')}
            {renderStatCard('Note moyenne', `${stats.rating} ⭐`, 'star', '#FFD700')}
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <Text style={styles.sectionTitle}>Actions rapides</Text>
          <View style={styles.actionsGrid}>
            <TouchableOpacity style={styles.actionButton}>
              <Ionicons name="map" size={24} color="#0DCAA8" />
              <Text style={styles.actionText}>Carte</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionButton}>
              <Ionicons name="stats-chart" size={24} color="#0DCAA8" />
              <Text style={styles.actionText}>Revenus</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionButton}>
              <Ionicons name="time" size={24} color="#0DCAA8" />
              <Text style={styles.actionText}>Historique</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionButton}>
              <Ionicons name="help-circle" size={24} color="#0DCAA8" />
              <Text style={styles.actionText}>Support</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Pending Orders */}
        {isOnline && pendingOrders.length > 0 && (
          <View style={styles.pendingOrders}>
            <Text style={styles.sectionTitle}>Commandes disponibles</Text>
            {pendingOrders.map(renderPendingOrder)}
          </View>
        )}

        {/* Offline Message */}
        {!isOnline && (
          <View style={styles.offlineMessage}>
            <Ionicons name="moon" size={48} color="#999" />
            <Text style={styles.offlineTitle}>Vous êtes hors ligne</Text>
            <Text style={styles.offlineSubtitle}>
              Activez le mode en ligne pour recevoir des commandes
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  content: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    marginBottom: 16,
  },
  greeting: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
  },
  onlineToggle: {
    alignItems: 'center',
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  statsContainer: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 6,
    borderLeftWidth: 4,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  statTitle: {
    fontSize: 12,
    color: '#666',
    marginLeft: 8,
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  quickActions: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 12,
  },
  actionsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionButton: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 4,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  actionText: {
    fontSize: 12,
    color: '#000',
    marginTop: 8,
    fontWeight: '600',
  },
  pendingOrders: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  orderCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  urgentOrder: {
    borderLeftWidth: 4,
    borderLeftColor: '#FF4444',
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  orderNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0DCAA8',
  },
  urgentBadge: {
    backgroundColor: '#FF4444',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  urgentText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  orderInfo: {
    marginBottom: 12,
  },
  orderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  orderText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  earnings: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  orderActions: {
    flexDirection: 'row',
  },
  rejectButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFE5E5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  acceptButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#4CAF50',
    justifyContent: 'center',
    alignItems: 'center',
  },
  offlineMessage: {
    alignItems: 'center',
    padding: 32,
    marginTop: 32,
  },
  offlineTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
    marginTop: 16,
    marginBottom: 8,
  },
  offlineSubtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
});

export default DeliveryHomeScreen;