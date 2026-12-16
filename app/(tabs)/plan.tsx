import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Image,
  TouchableOpacity,
  Modal,
  Dimensions,
} from 'react-native';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebaseConfig';

const DEFAULT_PLAN_URL = 'https://i.postimg.cc/kghstg4f/Plan-plie-2025-halloween-02.png';
const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function PlanScreen() {
  const [planUrl, setPlanUrl] = useState<string>(DEFAULT_PLAN_URL);
  const [planTitre, setPlanTitre] = useState<string>('Plan du Parc Le Fleury');
  const [planDescription, setPlanDescription] = useState<string>(
    'Repérez facilement les zones, attractions et points de restauration.'
  );
  const [fullscreenVisible, setFullscreenVisible] = useState<boolean>(false);
  const [imageFailed, setImageFailed] = useState<boolean>(false);

  useEffect(() => {
    const extractPlanUrl = (data: any) =>
      data?.planUrl ||
      data?.planImage ||
      data?.imagePlan ||
      data?.url ||
      data?.image ||
      data?.lien ||
      '';

    const unsubGeneral = onSnapshot(
      doc(db, 'parametres', 'general'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          const foundUrl = extractPlanUrl(data);
          if (foundUrl) {
            setPlanUrl(foundUrl);
            setImageFailed(false);
          }
          if (data.planTitre || data.titre) {
            setPlanTitre(data.planTitre || data.titre);
          }
          if (data.planDescription || data.description) {
            setPlanDescription(data.planDescription || data.description);
          }
        }
      },
      (err) => {
        console.error('Erreur chargement parametres/general :', err);
      }
    );

    const unsubPlanDoc = onSnapshot(
      doc(db, 'parametres', 'plan'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          const foundUrl = extractPlanUrl(data);
          if (foundUrl) {
            setPlanUrl(foundUrl);
            setImageFailed(false);
          }
          if (data.planTitre || data.titre) {
            setPlanTitre(data.planTitre || data.titre);
          }
          if (data.planDescription || data.description) {
            setPlanDescription(data.planDescription || data.description);
          }
        }
      },
      () => {
        // Document optionnel : ignoré s'il n'existe pas
      }
    );

    return () => {
      unsubGeneral();
      unsubPlanDoc();
    };
  }, []);

  const zonesRepere = [
    {
      badge: 'ZONE 1',
      nom: 'Le Bayou',
      detail: 'Ambiance marais, restauration & détente',
    },
    {
      badge: 'ZONE 2',
      nom: "Le monde d'Elios",
      detail: 'Aventures, crêperie & espaces immersifs',
    },
    {
      badge: 'ZONE 3',
      nom: 'Carotte Ville',
      detail: 'Boutique souvenirs & espaces familiaux',
    },
  ];

  const activePlanUrl = planUrl || DEFAULT_PLAN_URL;
  const hasValidPlanImage = Boolean(activePlanUrl) && !imageFailed;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <Text style={styles.headerTitle}>🗺️ Plan du Parc</Text>
      <Text style={styles.subtitle}>{planDescription}</Text>

      <View style={styles.planCard}>
        <View style={styles.planCardHeader}>
          <Text style={styles.planCardTitle}>{planTitre}</Text>
          <Text style={styles.planTag}>ORIENTATION</Text>
        </View>

        {hasValidPlanImage ? (
          <>
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => setFullscreenVisible(true)}
            >
              <Image
                source={{ uri: activePlanUrl }}
                style={styles.planImage}
                resizeMode="contain"
                onError={() => setImageFailed(true)}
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
            <Text style={styles.placeholderTitle}>Plan du parc Le Fleury</Text>
            <Text style={styles.placeholderText}>
              Impossible de charger l&apos;image du plan pour le moment.
            </Text>
          </View>
        )}
      </View>

      <Text style={styles.sectionTitle}>📍 Repères par zone</Text>
      <View style={{ marginBottom: 24 }}>
        {zonesRepere.map((zone) => (
          <View key={zone.nom} style={styles.zoneCard}>
            <Text style={styles.zoneBadgeText}>{zone.badge}</Text>
            <Text style={styles.zoneName}>{zone.nom}</Text>
            <Text style={styles.zoneDetail}>{zone.detail}</Text>
          </View>
        ))}
      </View>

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
            {hasValidPlanImage ? (
              <Image
                source={{ uri: activePlanUrl }}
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
  contentContainer: { paddingHorizontal: 16, paddingTop: 46, paddingBottom: 24 },
  headerTitle: { fontSize: 22, fontWeight: 'bold', color: '#1B4332' },
  subtitle: { fontSize: 13, color: '#666', marginTop: 4, marginBottom: 15 },
  planCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 18,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#eaeaea',
  },
  planCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  planCardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111',
    flex: 1,
  },
  planTag: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#2D6A4F',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    textTransform: 'uppercase',
  },
  planImage: {
    width: '100%',
    height: 260,
    borderRadius: 10,
    backgroundColor: '#E8F5E9',
  },
  zoomButton: {
    marginTop: 12,
    backgroundColor: '#2D6A4F',
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  zoomButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  placeholderBox: {
    backgroundColor: '#E8F5E9',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  placeholderEmoji: { fontSize: 34, marginBottom: 8 },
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
    marginBottom: 12,
  },
  zoneCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#eaeaea',
  },
  zoneBadgeText: {
    fontSize: 11,
    color: '#2D6A4F',
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  zoneName: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#111',
    marginTop: 3,
  },
  zoneDetail: {
    fontSize: 13,
    color: '#555',
    marginTop: 4,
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
    padding: 15,
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },
});