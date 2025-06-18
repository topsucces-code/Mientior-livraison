import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

interface DeliveryOrder {
  id: string;
  orderNumber: string;
  status: 'assigned' | 'picked_up' | 'on_way' | 'delivered' | 'cancelled';
  restaurant: {
    name: string;
    address: string;
    phone: string;
  };
  customer: {
    name: string;
    address: string;
    phone: string;
  };
  items: Array<{
    name: string;
    quantity: number;
  }>;
  total: number;
  earnings: number;
  estimatedTime: string;
  distance: string;
  assignedAt: string;
  deliveredAt?: string;
}

const DeliveryOrdersScreen = () => {
  const [orders, setOrders] = useState<DeliveryOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'active' | 'completed'>('active');

  // Mock data
  const mockOrders: DeliveryOrder[] = [
    {
      id: '1',
      orderNumber: 'CMD-2024-001',
      status: 'picked_up',
      restaurant: {
        name: 'Chez Maman Africa',
        address: 'Cocody, Abidjan',
        phone: '+225 07 12 34 56 78',
      },
      customer: {
        name: 'Marie Kouassi',
        address: 'Riviera Golf, Cocody',
        phone: '+225 05 12 34 56 78',
      },
      items: [
        { name: 'Attiéké Poisson', quantity: 2 },
        { name: 'Jus de Bissap', quantity: 1 },
      ],
      total: 8000,
      earnings: 2500,
      estimatedTime: '15 min',
      distance: '2.5 km',
      assignedAt: '2024-01-15T14:30:00Z',
    },
    {
      id: '2',
      orderNumber: 'CMD-2024-002',
      status: 'assigned',
      restaurant: {
        name: 'Le Jardin Gourmand',
        address: 'Plateau, Abidjan',
        phone: '+225 07 98 76 54 32',
      },
      customer: {
        name: 'Jean Diabaté',
        address: 'Marcory, Zone 4',
        phone: '+225 05 98 76 54 32',
      },
      items: [
        { name: 'Salade César', quantity: 1 },
        { name: 'Eau minérale', quantity: 2 },
      ],
      total: 5500,
      earnings: 2000,
      estimatedTime: '20 min',
      distance: '3.8 km',
      assignedAt: '2024-01-15T15:00:00Z',
    },
    {
      id: '3',
      orderNumber: 'CMD-2024-003',
      status: 'delivered',
      restaurant: {
        name: 'Fast Burger CI',
        address: 'Yopougon, Abidjan',
        phone: '+225 07 11 22 33 44',
      },
      customer: {
        name: 'Fatou Traoré',
        address: 'Abobo, Abidjan',
        phone: '+225 05 11 22 33 44',
      },
      items: [
        { name: 'Burger Classique', quantity: 1 },
        { name: 'Frites', quantity: 1 },
        { name: 'Coca Cola', quantity: 1 },
      ],
      total: 4500,
      earnings: 1800,
      estimatedTime: '25 min',
      distance: '4.2 km',
      assignedAt: '2024-01-15T13:00:00Z',
      deliveredAt: '2024-01-15T13:25:00Z',
    },
  ];

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      setLoading(true);
      setTimeout(() => {
        setOrders(mockOrders);
        setLoading(false);
      }, 1000);
    } catch (error) {
      console.error('Erreur lors du chargement des commandes:', error);
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadOrders();
    setRefreshing(false);
  };

  const getStatusColor = (status: DeliveryOrder['status']) => {
    switch (status) {
      case 'assigned': return '#FF9800';
      case 'picked_up': return '#2196F3';
      case 'on_way': return '#9C27B0';
      case 'delivered': return '#4CAF50';
      case 'cancelled': return '#F44336';
      default: return '#666';
    }
  };

  const getStatusText = (status: DeliveryOrder['status']) => {
    switch (status) {
      case 'assigned': return 'Assignée';
      case 'picked_up': return 'Récupérée';
      case 'on_way': return 'En route';
      case 'delivered': return 'Livrée';
      case 'cancelled': return 'Annulée';
      default: return status;
    }
  };

  const getStatusIcon = (status: DeliveryOrder['status']) => {
    switch (status) {
      case 'assigned': return 'time';
      case 'picked_up': return 'bag-check';
      case 'on_way': return 'car';
      case 'delivered': return 'checkmark-circle';
      case 'cancelled': return 'close-circle';
      default: return 'help';
    }
  };

  const updateOrderStatus = (orderId: string, newStatus: DeliveryOrder['status']) => {
    setOrders(prevOrders =>
      prevOrders.map(order =>
        order.id === orderId
          ? { ...order, status: newStatus, deliveredAt: newStatus === 'delivered' ? new Date().toISOString() : order.deliveredAt }
          : order
      )
    );
  };

  const filteredOrders = orders.filter(order =>
    activeTab === 'active'
      ? ['assigned', 'picked_up', 'on_way'].includes(order.status)
      : ['delivered', 'cancelled'].includes(order.status)
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Mes Livraisons</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabsContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'active' && styles.activeTab]}
          onPress={() => setActiveTab('active')}
        >
          <Text style={[styles.tabText, activeTab === 'active' && styles.activeTabText]}>
            En cours ({orders.filter(o => ['assigned', 'picked_up', 'on_way'].includes(o.status)).length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'completed' && styles.activeTab]}
          onPress={() => setActiveTab('completed')}
        >
          <Text style={[styles.tabText, activeTab === 'completed' && styles.activeTabText]}>
            Terminées ({orders.filter(o => ['delivered', 'cancelled'].includes(o.status)).length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Orders List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <Text>Chargement des commandes...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredOrders}
          renderItem={({ item }) => (
            <View style={styles.orderCard}>
              <View style={styles.orderHeader}>
                <Text style={styles.orderNumber}>#{item.orderNumber}</Text>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
                  <Ionicons name={getStatusIcon(item.status) as any} size={12} color="#fff" />
                  <Text style={styles.statusText}>{getStatusText(item.status)}</Text>
                </View>
              </View>

              <View style={styles.orderContent}>
                <View style={styles.locationInfo}>
                  <View style={styles.locationRow}>
                    <Ionicons name="restaurant" size={16} color="#666" />
                    <View style={styles.locationDetails}>
                      <Text style={styles.locationName}>{item.restaurant.name}</Text>
                      <Text style={styles.locationAddress}>{item.restaurant.address}</Text>
                    </View>
                  </View>
                  <View style={styles.locationRow}>
                    <Ionicons name="home" size={16} color="#666" />
                    <View style={styles.locationDetails}>
                      <Text style={styles.locationName}>{item.customer.name}</Text>
                      <Text style={styles.locationAddress}>{item.customer.address}</Text>
                    </View>
                  </View>
                </View>

                <View style={styles.orderMeta}>
                  <View style={styles.metaItem}>
                    <Ionicons name="car" size={14} color="#666" />
                    <Text style={styles.metaText}>{item.distance}</Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Ionicons name="time" size={14} color="#666" />
                    <Text style={styles.metaText}>{item.estimatedTime}</Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Ionicons name="wallet" size={14} color="#4CAF50" />
                    <Text style={[styles.metaText, { color: '#4CAF50' }]}>
                      +{item.earnings.toLocaleString()} FCFA
                    </Text>
                  </View>
                </View>

                {activeTab === 'active' && (
                  <View style={styles.actionButtons}>
                    {item.status === 'assigned' && (
                      <TouchableOpacity
                        style={[styles.actionButton, { backgroundColor: '#2196F3' }]}
                        onPress={() => updateOrderStatus(item.id, 'picked_up')}
                      >
                        <Text style={styles.actionButtonText}>Récupérer</Text>
                      </TouchableOpacity>
                    )}
                    {item.status === 'picked_up' && (
                      <TouchableOpacity
                        style={[styles.actionButton, { backgroundColor: '#9C27B0' }]}
                        onPress={() => updateOrderStatus(item.id, 'on_way')}
                      >
                        <Text style={styles.actionButtonText}>En route</Text>
                      </TouchableOpacity>
                    )}
                    {item.status === 'on_way' && (
                      <TouchableOpacity
                        style={[styles.actionButton, { backgroundColor: '#4CAF50' }]}
                        onPress={() => updateOrderStatus(item.id, 'delivered')}
                      >
                        <Text style={styles.actionButtonText}>Livrer</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>
            </View>
          )}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: '#0DCAA8',
  },
  tabText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
  },
  activeTabText: {
    color: '#0DCAA8',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContainer: {
    padding: 16,
  },
  orderCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  orderNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0DCAA8',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  orderContent: {
    padding: 16,
  },
  locationInfo: {
    marginBottom: 12,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  locationDetails: {
    marginLeft: 8,
    flex: 1,
  },
  locationName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 2,
  },
  locationAddress: {
    fontSize: 12,
    color: '#666',
  },
  orderMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  actionButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default DeliveryOrdersScreen;