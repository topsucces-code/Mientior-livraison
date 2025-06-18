import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const MerchantOrdersScreen = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Mes Commandes</Text>
      <Text style={styles.subtitle}>Gérez les commandes de votre boutique</Text>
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

export default MerchantOrdersScreen; 