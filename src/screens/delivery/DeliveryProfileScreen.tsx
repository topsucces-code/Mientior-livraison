import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const DeliveryProfileScreen = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Mon Profil Livreur</Text>
      <Text style={styles.subtitle}>Gérez vos informations personnelles</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
  },
});

export default DeliveryProfileScreen; 