import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { useNavigation, useRoute } from '@react-navigation/native';

interface OrderStatus {
  id: string;
  status: 'confirmed' | 'preparing' | 'ready' | 'picked_up' | 'on_way' | 'delivered';
  timestamp: string;
  description: string;
}

interface DeliveryPerson {
  id: string;
  name: string;
  phone: string;
  rating: number;
  photo: string;
  vehicle: string;
  plateNumber: string;
}

interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
  image: string;
}

interface Order {
  id: string;
  orderNumber: string;
  restaurant: {
    name: string;
    address: string;
    phone: string;
    image: string;
  };
  items: OrderItem[];
  total: number;
  deliveryFee: number;
  status: OrderStatus['status'];
  estimatedDeliveryTime: string;
  deliveryAddress: string;
  deliveryPerson?: DeliveryPerson;
  statusHistory: OrderStatus[];
  coordinates: {
    restaurant: { latitude: number; longitude: number };
    delivery: { latitude: number; longitude: number };
    driver?: { latitude: number; longitude: number };
  };
}

const OrderTrackingScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { orderId } = route.params as { orderId: string };

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [mapRegion, setMapRegion] = useState({
    latitude: 5.3600,
    longitude: -4.0083,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01,
  });

  // Mock data - À remplacer par des données réelles
  useEffect(() => {
    const mockOrder: Order = {
      id: orderId,
      orderNumber: 'CMD-2024-001',
      restaurant: {
        name: 'Chez Maman Africa',
        address: 'Cocody, Abidjan',
        phone: '+225 07 12 34 56 78',
        image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=400',
      },
      items: [
        {
          id: '1',
          name: 'Attiéké Poisson',
          quantity: 2,
          price: 3500,
          image: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=100',
        },
        {
          id: '2',
          name: 'Jus de Bissap',
          quantity: 1,
          price: 1000,
          image: 'https://images.unsplash.com/photo-1546173159-315724a31696?w=100',
        },
      ],
      total: 8000,
      deliveryFee: 1500,
      status: 'on_way',
      estimatedDeliveryTime: '15-20 min',
      deliveryAddress: 'Marcory, Abidjan',
      deliveryPerson: {
        id: '1',
        name: 'Kouassi Jean',
        phone: '+225 05 12 34 56 78',
        rating: 4.8,
        photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100',
        vehicle: 'Moto',
        plateNumber: 'AB 1234 CI',
      },
      statusHistory: [
        { id: '1', status: 'confirmed', timestamp: '14:30', description: 'Commande confirmée' },
        { id: '2', status: 'preparing', timestamp: '14:35', description: 'Préparation en cours' },
        { id: '3', status: 'ready', timestamp: '14:50', description: 'Commande prête' },
        { id: '4', status: 'picked_up', timestamp: '14:55', description: 'Récupérée par le livreur' },
        { id: '5', status: 'on_way', timestamp: '15:00', description: 'En route vers vous' },
      ],
      coordinates: {
        restaurant: { latitude: 5.3600, longitude: -4.0083 },
        delivery: { latitude: 5.3500, longitude: -4.0000 },
        driver: { latitude: 5.3550, longitude: -4.0040 },
      },
    };

    setTimeout(() => {
      setOrder(mockOrder);
      setLoading(false);
    }, 1000);
  }, [orderId]);

  const getStatusIcon = (status: OrderStatus['status']) => {
    switch (status) {
      case 'confirmed': return 'checkmark-circle';
      case 'preparing': return 'restaurant';
      case 'ready': return 'bag-check';
      case 'picked_up': return 'bicycle';
      case 'on_way': return 'car';
      case 'delivered': return 'home';
      default: return 'time';
    }
  };

  const getStatusColor = (status: OrderStatus['status'], isActive: boolean) => {
    if (isActive) return '#0DCAA8';
    return '#E0E0E0';
  };

  const callDeliveryPerson = () => {
    if (order?.deliveryPerson?.phone) {
      Linking.openURL(`tel:${order.deliveryPerson.phone}`);
    }
  };

  const callRestaurant = () => {
    if (order?.restaurant?.phone) {
      Linking.openURL(`tel:${order.restaurant.phone}`);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text>Chargement...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!order) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text>Commande introuvable</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Suivi de commande</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content}>
        {/* Order Info */}
        <View style={styles.orderInfoCard}>
          <Text style={styles.orderNumber}>#{order.orderNumber}</Text>
          <Text style={styles.estimatedTime}>Livraison estimée: {order.estimatedDeliveryTime}</Text>
        </View>

        {/* Map */}
        <View style={styles.mapContainer}>
          <MapView
            style={styles.map}
            region={mapRegion}
            showsUserLocation={true}
          >
            <Marker
              coordinate={order.coordinates.restaurant}
              title={order.restaurant.name}
              pinColor="#FF6B6B"
            />
            <Marker
              coordinate={order.coordinates.delivery}
              title="Adresse de livraison"
              pinColor="#0DCAA8"
            />
            {order.coordinates.driver && (
              <Marker
                coordinate={order.coordinates.driver}
                title={order.deliveryPerson?.name}
                pinColor="#4ECDC4"
              />
            )}
            <Polyline
              coordinates={[
                order.coordinates.restaurant,
                order.coordinates.driver || order.coordinates.restaurant,
                order.coordinates.delivery,
              ]}
              strokeColor="#0DCAA8"
              strokeWidth={3}
            />
          </MapView>
        </View>

        {/* Delivery Person Info */}
        {order.deliveryPerson && (
          <View style={styles.deliveryPersonCard}>
            <Image
              source={{ uri: order.deliveryPerson.photo }}
              style={styles.deliveryPersonPhoto}
            />
            <View style={styles.deliveryPersonInfo}>
              <Text style={styles.deliveryPersonName}>{order.deliveryPerson.name}</Text>
              <Text style={styles.deliveryPersonVehicle}>
                {order.deliveryPerson.vehicle} - {order.deliveryPerson.plateNumber}
              </Text>
              <View style={styles.ratingContainer}>
                <Ionicons name="star" size={16} color="#FFD700" />
                <Text style={styles.rating}>{order.deliveryPerson.rating}</Text>
              </View>
            </View>
            <TouchableOpacity style={styles.callButton} onPress={callDeliveryPerson}>
              <Ionicons name="call" size={20} color="#0DCAA8" />
            </TouchableOpacity>
          </View>
        )}

        {/* Status Timeline */}
        <View style={styles.statusCard}>
          <Text style={styles.statusTitle}>État de la commande</Text>
          {order.statusHistory.map((status, index) => (
            <View key={status.id} style={styles.statusItem}>
              <View style={styles.statusIconContainer}>
                <Ionicons
                  name={getStatusIcon(status.status)}
                  size={20}
                  color={getStatusColor(status.status, index === order.statusHistory.length - 1)}
                />
              </View>
              <View style={styles.statusContent}>
                <Text style={styles.statusDescription}>{status.description}</Text>
                <Text style={styles.statusTime}>{status.timestamp}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Order Items */}
        <View style={styles.itemsCard}>
          <Text style={styles.itemsTitle}>Détails de la commande</Text>
          {order.items.map((item) => (
            <View key={item.id} style={styles.orderItem}>
              <Image source={{ uri: item.image }} style={styles.itemImage} />
              <View style={styles.itemInfo}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemQuantity}>Quantité: {item.quantity}</Text>
              </View>
              <Text style={styles.itemPrice}>{item.price.toLocaleString()} FCFA</Text>
            </View>
          ))}
          
          <View style={styles.totalContainer}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Sous-total</Text>
              <Text style={styles.totalValue}>{order.total.toLocaleString()} FCFA</Text>
            </View>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Livraison</Text>
              <Text style={styles.totalValue}>{order.deliveryFee.toLocaleString()} FCFA</Text>
            </View>
            <View style={[styles.totalRow, styles.finalTotal]}>
              <Text style={styles.finalTotalLabel}>Total</Text>
              <Text style={styles.finalTotalValue}>
                {(order.total + order.deliveryFee).toLocaleString()} FCFA
              </Text>
            </View>
          </View>
        </View>

        {/* Restaurant Info */}
        <View style={styles.restaurantCard}>
          <Image source={{ uri: order.restaurant.image }} style={styles.restaurantImage} />
          <View style={styles.restaurantInfo}>
            <Text style={styles.restaurantName}>{order.restaurant.name}</Text>
            <Text style={styles.restaurantAddress}>{order.restaurant.address}</Text>
          </View>
          <TouchableOpacity style={styles.callButton} onPress={callRestaurant}>
            <Ionicons name="call" size={20} color="#0DCAA8" />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  orderInfoCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  orderNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0DCAA8',
    marginBottom: 4,
  },
  estimatedTime: {
    fontSize: 16,
    color: '#666',
  },
  mapContainer: {
    height: 200,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
  },
  map: {
    flex: 1,
  },
  deliveryPersonCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  deliveryPersonPhoto: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
  },
  deliveryPersonInfo: {
    flex: 1,
  },
  deliveryPersonName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 2,
  },
  deliveryPersonVehicle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rating: {
    fontSize: 14,
    color: '#666',
    marginLeft: 4,
  },
  callButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E8F5E8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  statusTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 16,
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F0F0F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  statusContent: {
    flex: 1,
  },
  statusDescription: {
    fontSize: 16,
    color: '#000',
    marginBottom: 2,
  },
  statusTime: {
    fontSize: 14,
    color: '#666',
  },
  itemsCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  itemsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 16,
  },
  orderItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  itemImage: {
    width: 50,
    height: 50,
    borderRadius: 8,
    marginRight: 12,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 2,
  },
  itemQuantity: {
    fontSize: 14,
    color: '#666',
  },
  itemPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0DCAA8',
  },
  totalContainer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  totalLabel: {
    fontSize: 16,
    color: '#666',
  },
  totalValue: {
    fontSize: 16,
    color: '#000',
  },
  finalTotal: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  finalTotalLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  finalTotalValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0DCAA8',
  },
  restaurantCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  restaurantImage: {
    width: 50,
    height: 50,
    borderRadius: 8,
    marginRight: 12,
  },
  restaurantInfo: {
    flex: 1,
  },
  restaurantName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 2,
  },
  restaurantAddress: {
    fontSize: 14,
    color: '#666',
  },
});

export default OrderTrackingScreen;
