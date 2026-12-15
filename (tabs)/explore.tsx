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
      collection(db, 'points_de_vente'),
      (snapshot) => {
        const list = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        setPoints(list);
        setLoading(false);
      },
      (error) => {
        console.error('Erreur chargement points_de_vente :', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const renderCarte = (item: any) => {
    const carteData = item.carte || item.menu || item.plats;

    if (Array.isArray(carteData) && carteData.length > 0) {
      return carteData.map((plat: any, idx: number) => {
        if (typeof plat === 'string') {
          return (
            <Text key={idx} style={styles.carteText}>
              • {plat}
            </Text>
          );
        }
        return (
          <View key={idx} style={styles.platRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.platNom}>{plat.nom || plat.name || 'Article'}</Text>
              {plat.description ? (
                <Text style={styles.platDesc}>{plat.description}</Text>
              ) : null}
            </View>
            {plat.prix || plat.price ? (
              <Text style={styles.platPrix}>{plat.prix || plat.price}</Text>
            ) : null}
          </View>
        );
      });
    }

    if (typeof carteData === 'string' && carteData.trim() !== '') {
      return <Text style={styles.carteText}>{carteData}</Text>;
    }

    if (item.description || item.desc) {
      return <Text style={styles.carteText}>{item.description || item.desc}</Text>;
    }

    return <Text style={styles.carteText}>Aucune carte renseignée pour ce point de vente.</Text>;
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

      <FlatList
        data={points}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          <Text style={styles.emptyText}>Aucun point de vente trouvé dans Firestore.</Text>
        }
        renderItem={({ item }) => {
          const isOpen = item.isOpen !== false;
          const nomPoint = item.nom || item.titre || item.name || 'Point de vente';

          return (
            <TouchableOpacity
              style={styles.card}
              activeOpacity={0.7}
              onPress={() => {
                console.log('Clic sur point de vente :', nomPoint);
                setSelectedPoint(item);
              }}
            >
              {item.image ? (
                <Image source={{ uri: item.image }} style={styles.image} resizeMode="cover" />
              ) : null}

              <View style={styles.cardContent}>
                <View style={styles.rowBetween}>
                  <Text style={styles.title}>{nomPoint}</Text>
                  <Text style={styles.voirCarte}>Voir photo & carte →</Text>
                </View>

                <View style={styles.statusRow}>
                  <Text
                    style={[
                      styles.statusText,
                      { color: isOpen ? '#2D6A4F' : '#DC2626' },
                    ]}
                  >
                    {isOpen ? '🟢 Ouvert' : '🔴 Fermé'}
                  </Text>
                  {item.zone ? <Text style={styles.zone}>📍 {item.zone}</Text> : null}
                </View>

                {item.horaires ? (
                  <Text style={styles.infoText}>🕒 {item.horaires}</Text>
                ) : null}
              </View>
            </TouchableOpacity>
          );
        }}
      />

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
                <View style={styles.noPhoto}>
                  <Text style={styles.noPhotoText}>Pas de photo disponible</Text>
                </View>
              )}

              <View style={styles.modalContent}>
                <Text style={styles.modalTitle}>
                  {selectedPoint?.nom || selectedPoint?.titre || selectedPoint?.name || 'Point de vente'}
                </Text>

                {selectedPoint?.zone ? (
                  <Text style={styles.modalMeta}>📍 {selectedPoint.zone}</Text>
                ) : null}
                {selectedPoint?.horaires ? (
                  <Text style={styles.modalMeta}>🕒 {selectedPoint.horaires}</Text>
                ) : null}

                <Text style={styles.carteTitre}>📋 Carte</Text>
                {selectedPoint ? renderCarte(selectedPoint) : null}
              </View>
            </ScrollView>

            <TouchableOpacity
              style={styles.closeBtn}
              onPress={() => setSelectedPoint(null)}
            >
              <Text style={styles.closeBtnText}>Fermer</Text>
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
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 },
  title: { fontSize: 18, fontWeight: 'bold', color: '#2D6A4F', flex: 1 },
  voirCarte: { fontSize: 12, fontWeight: 'bold', color: '#1B4332' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 6 },
  statusText: { fontSize: 12, fontWeight: 'bold' },
  zone: { fontSize: 12, color: '#666', fontWeight: '600' },
  infoText: { fontSize: 12, color: '#444' },
  emptyText: { textAlign: 'center', color: '#888', marginTop: 40 },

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
  noPhoto: {
    height: 120,
    backgroundColor: '#E9F5ED',
    justifyContent: 'center',
    alignItems: 'center',
  },
  noPhotoText: { color: '#1B4332', fontWeight: 'bold' },
  modalContent: { padding: 18 },
  modalTitle: { fontSize: 22, fontWeight: 'bold', color: '#1B4332', marginBottom: 8 },
  modalMeta: { fontSize: 13, color: '#555', marginBottom: 4, fontWeight: '600' },
  carteTitre: { fontSize: 17, fontWeight: 'bold', color: '#2D6A4F', marginTop: 14, marginBottom: 8 },
  carteText: { fontSize: 14, color: '#444', lineHeight: 20, marginBottom: 6 },
  platRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  platNom: { fontSize: 14, fontWeight: 'bold', color: '#222' },
  platDesc: { fontSize: 12, color: '#666', marginTop: 2 },
  platPrix: { fontSize: 14, fontWeight: 'bold', color: '#2D6A4F', marginLeft: 10 },
  closeBtn: { backgroundColor: '#2D6A4F', padding: 14, alignItems: 'center' },
  closeBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
});