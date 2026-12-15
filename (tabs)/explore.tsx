import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  ActivityIndicator,
  Image,
  TouchableOpacity,
  Modal,
  ScrollView,
} from 'react-native';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '@/firebaseConfig';

export default function ExploreScreen() {
  const [points, setPoints] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPoint, setSelectedPoint] = useState<any | null>(null);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'points'),
      (snapshot) => {
        const list = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        setPoints(list);
        setLoading(false);
      },
      (error) => {
        console.error('Erreur chargement restauration :', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const renderCarteContent = (item: any) => {
    const carteData = item.carte || item.menu || item.plats;

    if (Array.isArray(carteData) && carteData.length > 0) {
      return carteData.map((plat: any, index: number) => {
        if (typeof plat === 'string') {
          return (
            <View key={index} style={styles.menuRow}>
              <Text style={styles.menuItemName}>• {plat}</Text>
            </View>
          );
        }
        return (
          <View key={index} style={styles.menuRow}>
            <View style={styles.menuItemLeft}>
              <Text style={styles.menuItemName}>{plat.nom || plat.name || 'Article'}</Text>
              {plat.description ? (
                <Text style={styles.menuItemDesc}>{plat.description}</Text>
              ) : null}
            </View>
            {plat.prix || plat.price ? (
              <Text style={styles.menuItemPrice}>{plat.prix || plat.price}</Text>
            ) : null}
          </View>
        );
      });
    }

    if (typeof carteData === 'string' && carteData.trim().length > 0) {
      return <Text style={styles.modalBodyText}>{carteData}</Text>;
    }

    if (item.description || item.desc) {
      return <Text style={styles.modalBodyText}>{item.description || item.desc}</Text>;
    }

    return (
      <Text style={styles.emptyCarteText}>
        La carte détaillée de ce point de vente sera bientôt disponible.
      </Text>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2D6A4F" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.headerTitle}>🍔 Se restaurer & Boutiques</Text>

      {points.length === 0 ? (
        <Text style={styles.emptyText}>Aucun point de vente trouvé dans Firestore.</Text>
      ) : (
        <FlatList
          data={points}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              activeOpacity={0.85}
              onPress={() => setSelectedPoint(item)}
            >
              {item.image ? (
                <Image source={{ uri: item.image }} style={styles.image} resizeMode="cover" />
              ) : null}
              <View style={styles.cardContent}>
                <View style={styles.cardTopRow}>
                  <Text style={styles.title}>{item.nom || item.name || 'Point de vente'}</Text>
                  <Text style={styles.tapHint}>Voir la carte →</Text>
                </View>
                {item.zone ? <Text style={styles.zone}>📍 {item.zone}</Text> : null}
                {item.description || item.desc ? (
                  <Text style={styles.desc} numberOfLines={2}>
                    {item.description || item.desc}
                  </Text>
                ) : null}
                {item.horaires ? (
                  <Text style={styles.infoText}>🕒 {item.horaires}</Text>
                ) : null}
              </View>
            </TouchableOpacity>
          )}
        />
      )}

      {/* Modale Photo + Carte du point de vente */}
      <Modal
        visible={!!selectedPoint}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSelectedPoint(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            {selectedPoint ? (
              <ScrollView showsVerticalScrollIndicator={false}>
                {selectedPoint.image ? (
                  <Image
                    source={{ uri: selectedPoint.image }}
                    style={styles.modalImage}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.noImageBox}>
                    <Text style={styles.noImageText}>🍽️ {selectedPoint.nom || selectedPoint.name}</Text>
                  </View>
                )}

                <View style={styles.modalBody}>
                  <Text style={styles.modalTitle}>
                    {selectedPoint.nom || selectedPoint.name || 'Point de vente'}
                  </Text>

                  <View style={styles.metaRow}>
                    {selectedPoint.zone ? (
                      <Text style={styles.metaText}>📍 {selectedPoint.zone}</Text>
                    ) : null}
                    {selectedPoint.horaires ? (
                      <Text style={styles.metaText}>🕒 {selectedPoint.horaires}</Text>
                    ) : null}
                  </View>

                  <View style={styles.divider} />

                  <Text style={styles.sectionHeading}>📋 La Carte</Text>
                  {renderCarteContent(selectedPoint)}
                </View>
              </ScrollView>
            ) : null}

            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setSelectedPoint(null)}
            >
              <Text style={styles.closeButtonText}>Fermer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f8', padding: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f4f6f8' },
  headerTitle: { fontSize: 22, fontWeight: 'bold', color: '#1B4332', marginBottom: 15, textAlign: 'center' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 16,
    overflow: 'hidden',
    elevation: 3,
    borderWidth: 1,
    borderColor: '#eee',
  },
  image: { width: '100%', height: 140 },
  cardContent: { padding: 14 },
  cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  title: { fontSize: 18, fontWeight: 'bold', color: '#2D6A4F', flex: 1, marginRight: 8 },
  tapHint: { fontSize: 12, fontWeight: 'bold', color: '#1B4332' },
  zone: { fontSize: 12, color: '#666', fontWeight: '600', marginBottom: 6 },
  desc: { fontSize: 13, color: '#555', marginBottom: 8 },
  infoText: { fontSize: 12, color: '#444' },
  emptyText: { textAlign: 'center', color: '#888', marginTop: 40 },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    maxHeight: '88%',
    elevation: 6,
  },
  modalImage: { width: '100%', height: 220 },
  noImageBox: {
    width: '100%',
    height: 140,
    backgroundColor: '#E9F5ED',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  noImageText: { fontSize: 18, fontWeight: 'bold', color: '#1B4332', textAlign: 'center' },
  modalBody: { padding: 18 },
  modalTitle: { fontSize: 22, fontWeight: 'bold', color: '#1B4332', marginBottom: 6 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 10 },
  metaText: { fontSize: 13, color: '#555', fontWeight: '600' },
  divider: { height: 1, backgroundColor: '#e5e7eb', marginVertical: 12 },
  sectionHeading: { fontSize: 17, fontWeight: 'bold', color: '#2D6A4F', marginBottom: 10 },
  modalBodyText: { fontSize: 14, color: '#444', lineHeight: 21 },
  menuRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  menuItemLeft: { flex: 1, paddingRight: 10 },
  menuItemName: { fontSize: 14, fontWeight: '700', color: '#1f2937' },
  menuItemDesc: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  menuItemPrice: { fontSize: 14, fontWeight: 'bold', color: '#2D6A4F' },
  emptyCarteText: { fontSize: 13, color: '#777', fontStyle: 'italic' },
  closeButton: {
    backgroundColor: '#2D6A4F',
    paddingVertical: 14,
    alignItems: 'center',
  },
  closeButtonText: { color: '#fff', fontSize: 15, fontWeight: 'bold' },
});