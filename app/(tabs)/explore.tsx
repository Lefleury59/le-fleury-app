import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Modal,
  Image,
  ActivityIndicator,
} from 'react-native';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebaseConfig';
import { POINTS_DE_VENTE } from '../../constants/fleuryData';

export default function RestoScreen() {
  const [points, setPoints] = useState<any[]>(POINTS_DE_VENTE || []);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedZone, setSelectedZone] = useState<string>('Toutes');
  const [selectedPoint, setSelectedPoint] = useState<any | null>(null);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'points_de_vente'),
      (snapshot) => {
        if (!snapshot.empty) {
          const list = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }));
          setPoints(list);
        }
        setLoading(false);
      },
      (error) => {
        console.error('Erreur chargement points_de_vente :', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const zones = ['Toutes', 'Le Bayou', "Le monde d'Elios", 'Carotte Ville'];

  const filteredPoints =
    selectedZone === 'Toutes'
      ? points
      : points.filter((p) => {
          const z = (p.zone || '').toLowerCase();
          if (selectedZone === 'Carotte Ville') {
            return z.includes('carotte');
          }
          return z === selectedZone.toLowerCase() || z.includes(selectedZone.toLowerCase());
        });

  const getPointName = (resto: any) =>
    resto?.nom || resto?.name || resto?.titre || `Point de vente ${resto?.id || ''}`;

  const renderCarte = (resto: any) => {
    const carteData = resto?.carte || resto?.menu || resto?.plats;

    if (Array.isArray(carteData) && carteData.length > 0) {
      return carteData.map((plat: any, index: number) => {
        if (typeof plat === 'string') {
          return (
            <Text key={index} style={styles.carteItem}>
              • {plat}
            </Text>
          );
        }
        return (
          <View key={index} style={styles.platRow}>
            <Text style={styles.platNom}>
              • {plat?.nom || plat?.name || 'Article'}
            </Text>
            {plat?.prix || plat?.price ? (
              <Text style={styles.platPrix}>{plat.prix || plat.price}</Text>
            ) : null}
          </View>
        );
      });
    }

    if (typeof carteData === 'string' && carteData.trim() !== '') {
      return <Text style={styles.carteItem}>{carteData}</Text>;
    }

    return <Text style={styles.carteItem}>Aucune carte renseignée pour le moment.</Text>;
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <Text style={styles.headerTitle}>🍔 Restauration & Boutiques</Text>
      <Text style={styles.subtitle}>Retrouvez tous vos points de vente dans le parc.</Text>

      {/* Filtres par zone */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filtersContainer}
      >
        {zones.map((zone) => (
          <TouchableOpacity
            key={zone}
            style={[styles.filterChip, selectedZone === zone && styles.filterChipActive]}
            onPress={() => setSelectedZone(zone)}
          >
            <Text style={[styles.filterText, selectedZone === zone && styles.filterTextActive]}>
              {zone}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading && points.length === 0 ? (
        <ActivityIndicator size="large" color="#2D6A4F" style={{ marginTop: 30 }} />
      ) : (
        <View style={{ marginBottom: 30 }}>
          {filteredPoints.map((resto) => {
            const isOpen = resto.isOpen !== false;
            return (
              <TouchableOpacity
                key={resto.id}
                activeOpacity={0.75}
                style={styles.restoCard}
                onPress={() => setSelectedPoint(resto)}
              >
                <View style={styles.cardTopRow}>
                  <Text style={styles.zoneText}>📍 {resto.zone || 'Parc'}</Text>
                  <Text
                    style={[
                      styles.statusText,
                      { color: isOpen ? '#2D6A4F' : '#DC2626' },
                    ]}
                  >
                    {isOpen ? '🟢 Ouvert' : '🔴 Fermé'}
                  </Text>
                </View>

                <Text style={styles.restoName}>{getPointName(resto)}</Text>
                {resto.type ? <Text style={styles.restoType}>{resto.type}</Text> : null}

                <View style={styles.cardBottomRow}>
                  {resto.horaires ? (
                    <Text style={styles.horairesText}>🕒 {resto.horaires}</Text>
                  ) : (
                    <View />
                  )}
                  <Text style={styles.voirPlusText}>Photo & carte →</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* Fenêtre détaillée au clic */}
      <Modal
        visible={selectedPoint !== null}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSelectedPoint(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <ScrollView showsVerticalScrollIndicator={false}>
              {selectedPoint?.image ? (
                <Image
                  source={{ uri: selectedPoint.image }}
                  style={styles.modalImage}
                  resizeMode="cover"
                />
              ) : (
                <View style={styles.noPhotoBox}>
                  <Text style={styles.noPhotoText}>
                    🍽️ {selectedPoint ? getPointName(selectedPoint) : ''}
                  </Text>
                </View>
              )}

              <View style={styles.modalBody}>
                <Text style={styles.modalTitle}>
                  {selectedPoint ? getPointName(selectedPoint) : ''}
                </Text>

                {selectedPoint?.zone ? (
                  <Text style={styles.modalInfo}>📍 Zone : {selectedPoint.zone}</Text>
                ) : null}
                {selectedPoint?.horaires ? (
                  <Text style={styles.modalInfo}>🕒 Horaires : {selectedPoint.horaires}</Text>
                ) : null}
                <Text
                  style={[
                    styles.modalInfo,
                    { color: selectedPoint?.isOpen !== false ? '#2D6A4F' : '#DC2626' },
                  ]}
                >
                  {selectedPoint?.isOpen !== false ? '🟢 Ouvert' : '🔴 Fermé'}
                </Text>
                {selectedPoint?.type ? (
                  <Text style={styles.modalInfo}>🏷️ Type : {selectedPoint.type}</Text>
                ) : null}
                {selectedPoint?.lettrePlan ? (
                  <Text style={styles.modalInfo}>🗺️ Repère plan : {selectedPoint.lettrePlan}</Text>
                ) : null}

                <Text style={styles.carteTitle}>📋 Carte</Text>
                {selectedPoint ? renderCarte(selectedPoint) : null}
              </View>
            </ScrollView>

            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setSelectedPoint(null)}
            >
              <Text style={styles.closeButtonText}>Fermer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f8' },
  contentContainer: { paddingHorizontal: 16, paddingTop: 46, paddingBottom: 24 },
  headerTitle: { fontSize: 22, fontWeight: 'bold', color: '#1B4332' },
  subtitle: { fontSize: 13, color: '#666', marginTop: 4, marginBottom: 15 },
  filtersContainer: { marginBottom: 15, flexDirection: 'row' },
  filterChip: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  filterChipActive: { backgroundColor: '#2D6A4F' },
  filterText: { color: '#2D6A4F', fontWeight: 'bold', fontSize: 13 },
  filterTextActive: { color: '#fff' },
  restoCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  zoneText: {
    fontSize: 11,
    color: '#2D6A4F',
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  statusText: { fontSize: 12, fontWeight: 'bold' },
  restoName: { fontSize: 18, fontWeight: 'bold', color: '#111', marginTop: 4 },
  restoType: { fontSize: 13, color: '#555', marginTop: 4 },
  cardBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  horairesText: { fontSize: 12, color: '#444', fontWeight: '600' },
  voirPlusText: { fontSize: 12, color: '#1B4332', fontWeight: 'bold' },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: 16,
  },
  modalBox: {
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    maxHeight: '88%',
  },
  modalImage: { width: '100%', height: 220 },
  noPhotoBox: {
    height: 120,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  noPhotoText: { fontSize: 16, fontWeight: 'bold', color: '#1B4332' },
  modalBody: { padding: 18 },
  modalTitle: { fontSize: 22, fontWeight: 'bold', color: '#1B4332', marginBottom: 10 },
  modalInfo: { fontSize: 14, color: '#333', fontWeight: '600', marginBottom: 6 },
  carteTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#2D6A4F',
    marginTop: 12,
    marginBottom: 8,
  },
  carteItem: { fontSize: 14, color: '#333', lineHeight: 22 },
  platRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  platNom: { fontSize: 14, color: '#222', fontWeight: '600' },
  platPrix: { fontSize: 14, color: '#2D6A4F', fontWeight: 'bold' },
  closeButton: { backgroundColor: '#2D6A4F', padding: 14, alignItems: 'center' },
  closeButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
});