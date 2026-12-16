import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Image,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebaseConfig';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function PlanScreen() {
  const [planUrl, setPlanUrl] = useState<string>('');
  const [planTitre, setPlanTitre] = useState<string>('Plan du Parc Le Fleury');
  const [planDescription, setPlanDescription] = useState<string>(
    'Repérez facilement les zones, attractions et points de restauration.'
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [fullscreenVisible, setFullscreenVisible] = useState<boolean>(false);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      doc(db, 'parametres', 'general'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setPlanUrl(data.planUrl || data.planImage || data.imagePlan || '');
          if (data.planTitre) setPlanTitre(data.planTitre);
          if (data.planDescription) setPlanDescription(data.planDescription);
        }
        setLoading(false);
      },
      (error) => {
        console.error('Erreur chargement plan :', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const zonesRepere = [
    { nom: 'Le Bayou', detail: 'Ambiance marais, restauration & détente' },
    { nom: "Le monde d'Elios", detail: 'Aventures, crêperie & espaces immersifs' },
    { nom: 'Carotte Ville', detail: 'Boutique souvenirs & espaces familiaux' },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <Text style={styles.headerTitle}>🗺️ Plan du Parc</Text>
      <Text style={styles.subtitle}>{planDescription}</Text>

      {loading ? (
        <ActivityIndicator size="large" color="#2D6A4F" style={{ marginTop: 30 }} />
      ) : (
        <>
          <View style={styles.planCard}>
            <Text style={styles.planCardTitle}>{planTitre}</Text>

            {planUrl ? (
              <>
                <TouchableOpacity
                  activeOpacity={0.9}
                  onPress={() => setFullscreenVisible(true)}
                >
                  <Image
                    source={{ uri: planUrl }}
                    style={styles.planImage}
                    resizeMode="contain"
                  />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.zoomButton}
                  onPress={() => setFullscreenVisible(true)}
                >
                  <Text style={styles.zoomButtonText}>🔍 Agrandir le plan</Text>
                </TouchableOpacity>
              </>
            ) : (
              <View style={styles.placeholderBox}>
                <Text style={styles.placeholderEmoji}>🗺️</Text>
                <Text style={styles.placeholderTitle}>Plan interactif / visuel</Text>
                <Text style={styles.placeholderText}>
                  Ajoutez le champ &quot;planUrl&quot; dans le document Firestore
                  parametres/general pour afficher l&apos;image du plan ici.
                </Text>
              </View>
            )}
          </View>

          <Text style={styles.sectionTitle}>📍 Repères par zone</Text>
          {zonesRepere.map((zone) => (
            <View key={zone.nom} style={styles.zoneCard}>
              <Text style={styles.zoneName}>{zone.nom}</Text>
              <Text style={styles.zoneDetail}>{zone.detail}</Text>
            </View>
          ))}
        </>
      )}

      {/* Aperçu plein écran */}
      <Modal
        visible={fullscreenVisible}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setFullscreenVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <ScrollView
            contentContainerStyle={styles.modalScrollContent}
            maximumZoomScale={3}
            minimumZoomScale={1}
          >
            {planUrl ? (
              <Image
                source={{ uri: planUrl }}
                style={styles.fullscreenImage}
                resizeMode="contain"
              />
            ) : null}
          </ScrollView>

          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => setFullscreenVisible(false)}
          >
            <Text style={styles.closeButtonText}>Fermer le plan</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f8' },
  contentContainer: { paddingHorizontal: 16, paddingTop: 46, paddingBottom: 30 },
  headerTitle: { fontSize: 22, fontWeight: 'bold', color: '#1B4332' },
  subtitle: { fontSize: 13, color: '#666', marginTop: 4, marginBottom: 16 },
  planCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#eaeaea',
  },
  planCardTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#1B4332',
    marginBottom: 12,
  },
  planImage: {
    width: '100%',
    height: 260,
    borderRadius: 10,
    backgroundColor: '#E9F5ED',
  },
  zoomButton: {
    marginTop: 12,
    backgroundColor: '#2D6A4F',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  zoomButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  placeholderBox: {
    backgroundColor: '#E9F5ED',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  placeholderEmoji: { fontSize: 36, marginBottom: 8 },
  placeholderTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1B4332',
    marginBottom: 6,
  },
  placeholderText: {
    fontSize: 13,
    color: '#444',
    textAlign: 'center',
    lineHeight: 19,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1B4332',
    marginBottom: 10,
  },
  zoneCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    elevation: 1,
    borderWidth: 1,
    borderColor: '#eee',
  },
  zoneName: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#2D6A4F',
  },
  zoneDetail: {
    fontSize: 13,
    color: '#555',
    marginTop: 3,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    justifyContent: 'space-between',
  },
  modalScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 12,
  },
  fullscreenImage: {
    width: SCREEN_WIDTH - 24,
    height: SCREEN_WIDTH * 1.2,
  },
  closeButton: {
    backgroundColor: '#2D6A4F',
    padding: 16,
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },
});