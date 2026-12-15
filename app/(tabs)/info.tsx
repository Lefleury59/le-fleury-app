import React from 'react';
import { StyleSheet, Text, View, ScrollView } from 'react-native';

export default function InfosScreen() {
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.headerTitle}>ℹ️ Informations Pratiques</Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>🕒 Horaires d'ouverture</Text>
        <Text style={styles.cardText}>Le parc vous accueille de 10h00 à 18h00 selon le calendrier d'ouverture.</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>📍 Adresse & Accès</Text>
        <Text style={styles.cardText}>Parc Le Fleury, Rue du Moulin, 59111 Wavrechain-sous-Faulx</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>🚗 Parking & Services</Text>
        <Text style={styles.cardText}>Parking gratuit à l'entrée du parc. Poste de secours, toilettes et espaces pique-nique disponibles sur place.</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { 
    flexGrow: 1, 
    backgroundColor: '#f4f6f8', 
    paddingHorizontal: 16, 
    paddingTop: 20, // Espace supplémentaire en haut pour éviter toute coupure
    paddingBottom: 30 
  },
  headerTitle: { fontSize: 22, fontWeight: 'bold', color: '#1B4332', marginBottom: 16, textAlign: 'center' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 14, elevation: 2, borderWidth: 1, borderColor: '#eee' },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#2D6A4F', marginBottom: 6 },
  cardText: { fontSize: 14, color: '#444', lineHeight: 20 }
});