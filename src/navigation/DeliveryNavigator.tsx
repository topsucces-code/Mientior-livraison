import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';

// Types
import { DeliveryTabParamList } from '../types';

// Écrans placeholders pour les livreurs
import DeliveryHomeScreen from '../screens/delivery/DeliveryHomeScreen';
import DeliveryOrdersScreen from '../screens/delivery/DeliveryOrdersScreen';
import DeliveryProfileScreen from '../screens/delivery/DeliveryProfileScreen';

const Tab = createBottomTabNavigator<DeliveryTabParamList>();

const DeliveryNavigator: React.FC = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap;

          switch (route.name) {
            case 'DeliveryHome':
              iconName = focused ? 'home' : 'home-outline';
              break;
            case 'DeliveryOrders':
              iconName = focused ? 'list' : 'list-outline';
              break;
            case 'DeliveryProfile':
              iconName = focused ? 'person' : 'person-outline';
              break;
            default:
              iconName = 'help-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#007AFF',
        tabBarInactiveTintColor: '#8E8E93',
        headerShown: false,
      })}
    >
      <Tab.Screen 
        name="DeliveryHome" 
        component={DeliveryHomeScreen}
        options={{ title: 'Accueil' }}
      />
      <Tab.Screen 
        name="DeliveryOrders" 
        component={DeliveryOrdersScreen}
        options={{ title: 'Commandes' }}
      />
      <Tab.Screen 
        name="DeliveryProfile" 
        component={DeliveryProfileScreen}
        options={{ title: 'Profil' }}
      />
    </Tab.Navigator>
  );
};

export default DeliveryNavigator; 