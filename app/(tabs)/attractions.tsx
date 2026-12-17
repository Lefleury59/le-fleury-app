import React, { useState, useEffect, useMemo } from 'react';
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
import { collection, doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebaseConfig';
import { ATTRACTIONS } from '../../constants/fleuryData';
import {
  getTodayDateKey,
  isParcOuvertMaintenant,
  JourCalendrier,
} from '../../utils/calendrierParc'; // adaptez le chemin selon votre projet

type StatutAttractionUI = {
  ouverte: boolean;
  enMaintenance: boolean;
  label: string;
  color: string;
  raison: string;
};

export default function AttractionsScreen() {
  const [attractions, setAttractions] = useState<any[]>(ATTRACTIONS || []);
  const [jourCalendrier, setJourCalendrier] = useState<JourCalendrier | null>(null);
  const [now, setNow] = useState<Date>(() => new Date());
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedZone, setSelectedZone] = useState<string>('Toutes');
  const [selectedAttraction, setSelectedAttraction] = useState<any | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  // Rafraîchit l'heure courante toutes les minutes pour l'ouverture/fermeture automatique
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 60_000);
    return () => clearInterval(timer);
  }, []);

  // Écoute temps réel des attractions dans Firestore
  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'attractions'),
      (snapshot) => {
        if (!snapshot.empty) {
          const list = snapshot.docs.map((d) => ({
            id: d.id,
            ...d.data(),
          }));
          setAttractions(list);
        }
        setLoading(false);
      },
      (error) => {
        console.error('Erreur chargement attractions :', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // Écoute temps réel du document calendrier_ouverture/{YYYY-MM-DD} du jour
  useEffect(() => {
    const todayKey = getTodayDateKey(now);
    const unsubscribe = onSnapshot(
      doc(db, 'calendrier_ouverture', todayKey),
      (snap) => {
        if (!snap.exists()) {
          setJourCalendrier(null);
          return;
        }
        const data = snap.data();
        setJourCalendrier({
          date: data.date ?? todayKey,
          ouvert: Boolean(data.ouvert),
          horaires: data.horaires ?? '',
          note: data.note ?? '',
        });
      },
      (error) => {
        console.error('Erreur chargement calendrier du jour :', error);
      }
    );

    return () => unsubscribe();
  }, [now]);

  const isEnMaintenance = (item: any): boolean => {
    if (!item || typeof item !== 'object') return false;
    if (item.enMaintenance === true || item.maintenance === true) return true;
    const statutStr = String(item.statut || '').toLowerCase();
    return statutStr.includes('maintenance');
  };

  const getStatutAttraction = (item: any): StatutAttractionUI => {
    // 1. Priorité absolue : maintenance manuelle
    if (isEnMaintenance(item)) {
      return {
        ouverte: false,
        enMaintenance: true,
        label: '🛠️ En maintenance',
        color: '#D97706',
        raison: 'Attraction temporairement en maintenance',
      };
    }

    // 2. Calcul automatique selon le calendrier du jour et l'heure
    const etatParc = isParcOuvertMaintenant(jourCalendrier, now);
    if (!etatParc.ouvert) {
      return {
        ouverte: false,
        enMaintenance: false,
        label: '🔴 Fermé',
        color: '#DC2626',
        raison: etatParc.raison,
      };
    }

    // Respecte aussi une fermeture explicite de l'attraction lorsque le parc est ouvert
    if (item?.isOpen === false || item?.statut === 'Fermé') {
      return {
        ouverte: false,
        enMaintenance: false,
        label: '🔴 Fermé',
        color: '#DC2626',
        raison: 'Attraction fermée',
      };
    }

    return {
      ouverte: true,
      enMaintenance: false,
      label: '🟢 Ouvert',
      color: '#2D6A4F',
      raison: etatParc.raison,
    };
  };

  const zones = useMemo(() => {
    const baseZones = ['Toutes', 'Le Bayou', "Le monde d'Elios", 'Carotte Ville'];
    const dynamicZones = attractions
      .map((item) => item.zone)
      .filter((z): z is string => typeof z === 'string' && z.trim().length > 0);

    const merged = [...baseZones];
    for (const z of dynamicZones) {
      if (!merged.some((existing) => existing.toLowerCase() === z.toLowerCase())) {
        merged.push(z);
      }
    }
    return merged;
  }, [attractions]);

  const filteredAttractions = useMemo(() => {
    if (selectedZone === 'Toutes') {
      return attractions;
    }
    return attractions.filter((item) => {
      const z = (item.zone || '').toLowerCase();
      if (selectedZone === 'Carotte Ville') {
        return z.includes('carotte');
      }
      return z === selectedZone.toLowerCase() || z.includes(selectedZone.toLowerCase());
    });
  }, [attractions, selectedZone]);

  const getAttractionName = (item: any) =>
    item?.nom || item?.name || item?.titre || `Attraction ${item?.id || ''}`;

  const getAttractionImage = (item: any) =>
    item?.image || item?.photo || item?.imageUrl || '';

  const getTailleAcces = (item: any) => {
    if (!item || typeof item !== 'object') return '';

    const candidates = [
      item.restrictions,
      item.tailleAcces,
      item.taille_acces,
      item.tailleMin,
      item.taille_min,
      item.tailleMinimum,
      item.hauteurMin,
      item.taille,
      item.acces,
      item.restriction,
    ];

    for (const val of candidates) {
      if (val !== undefined && val !== null && String(val).trim() !== '') {
        const str = String(val).trim();
        return /^\d+$/.test(str) ? `${str} cm` : str;
      }
    }

    return '';
  };

  const getNumeroPlan = (item: any) => {
    const raw =
      item?.numeroPlan ??
      item?.numero_plan ??
      item?.lettrePlan ??
      item?.lettre_plan ??
      item?.repere ??
      item?.plan ??
      '';
    if (raw === '' || raw === null || raw === undefined) return '';
    return String(raw).trim();
  };

  const getAttente = (item: any) => {
    if (item?.attente !== undefined && item?.attente !== null && item?.attente !== '') {
      const str = String(item.attente).trim();
      return /^\d+$/.test(str) ? `${str} min` : str;
    }
    if (item?.tempsAttente) return String(item.tempsAttente).trim();
    return '';
  };

  const markImageBroken = (key: string) => {
    setBrokenImages((prev) => ({ ...prev, [key]: true }));
  };

  const selectedStatut = selectedAttraction
    ? getStatutAttraction(selectedAttraction)
    : null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <Text style={styles.headerTitle}>🎢 Attractions</Text>
      <Text style={styles.subtitle}>
        Découvrez les attractions, tailles d&apos;accès et repères sur le plan.
      </Text>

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

      {loading && attractions.length === 0 ? (
        <ActivityIndicator size="large" color="#2D6A4F" style={{ marginTop: 30 }} />
      ) : (
        <View style={{ marginBottom: 30 }}>
          {filteredAttractions.map((item) => {
            const statut = getStatutAttraction(item);
            const attente = getAttente(item);
            const taille = getTailleAcces(item);
            const numPlan = getNumeroPlan(item);
            const imgUri = getAttractionImage(item);
            const cardKey = String(item.id);
            const showImage = Boolean(imgUri) && !brokenImages[cardKey];

            return (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.75}
                style={styles.card}
                onPress={() => setSelectedAttraction(item)}
              >
                {showImage ? (
                  <Image
                    source={{ uri: imgUri }}
                    style={styles.cardImage}
                    resizeMode="cover"
                    onError={() => markImageBroken(cardKey)}
                  />
                ) : (
                  <View style={styles.cardImagePlaceholder}>
                    <Text style={styles.cardImagePlaceholderText}>
                      🎢 {getAttractionName(item)}
                    </Text>
                  </View>
                )}

                <View style={styles.cardBody}>
                  <View style={styles.cardTopRow}>
                    <Text style={styles.zoneText}>📍 {item.zone || 'Parc'}</Text>
                    <Text style={[styles.statusText, { color: statut.color }]}>
                      {statut.label}
                    </Text>
                  </View>

                  <Text style={styles.cardTitle}>{getAttractionName(item)}</Text>

                  {item.type ? <Text style={styles.typeText}>🏷️ {item.type}</Text> : null}

                  {(numPlan || taille) ? (
                    <View style={styles.specsRow}>
                      {numPlan ? (
                        <Text style={styles.specBadge}>🗺️ N° plan : {numPlan}</Text>
                      ) : null}
                      {taille ? (
                        <Text style={styles.specBadge}>📏 {taille}</Text>
                      ) : null}
                    </View>
                  ) : null}

                  {item.description || item.desc ? (
                    <Text style={styles.cardDesc} numberOfLines={2}>
                      {item.description || item.desc}
                    </Text>
                  ) : null}

                  <View style={styles.cardBottomRow}>
                    <Text style={styles.attenteText}>
                      {statut.ouverte && attente
                        ? `⏱️ Attente : ${attente}`
                        : jourCalendrier?.ouvert && jourCalendrier.horaires
                        ? `🕒 ${jourCalendrier.horaires}`
                        : item.horaires
                        ? `🕒 ${item.horaires}`
                        : statut.raison}
                    </Text>
                    <Text style={styles.voirPlusText}>Détails →</Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* Fenêtre détaillée au clic */}
      <Modal
        visible={selectedAttraction !== null}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSelectedAttraction(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <ScrollView showsVerticalScrollIndicator={false}>
              {selectedAttraction &&
              getAttractionImage(selectedAttraction) &&
              !brokenImages[`modal_${String(selectedAttraction.id)}`] ? (
                <Image
                  source={{ uri: getAttractionImage(selectedAttraction) }}
                  style={styles.modalImage}
                  resizeMode="cover"
                  onError={() =>
                    markImageBroken(`modal_${String(selectedAttraction.id)}`)
                  }
                />
              ) : (
                <View style={styles.noPhotoBox}>
                  <Text style={styles.noPhotoText}>
                    🎢 {selectedAttraction ? getAttractionName(selectedAttraction) : ''}
                  </Text>
                </View>
              )}

              <View style={styles.modalBody}>
                <Text style={styles.modalTitle}>
                  {selectedAttraction ? getAttractionName(selectedAttraction) : ''}
                </Text>

                {selectedAttraction?.zone ? (
                  <Text style={styles.modalInfo}>📍 Zone : {selectedAttraction.zone}</Text>
                ) : null}
                {selectedStatut ? (
                  <Text style={[styles.modalInfo, { color: selectedStatut.color }]}>
                    {selectedStatut.label} — {selectedStatut.raison}
                  </Text>
                ) : null}
                {selectedAttraction?.type ? (
                  <Text style={styles.modalInfo}>🏷️ Type : {selectedAttraction.type}</Text>
                ) : null}
                {selectedAttraction && getNumeroPlan(selectedAttraction) ? (
                  <Text style={styles.modalInfo}>
                    🗺️ Numéro sur le plan : {getNumeroPlan(selectedAttraction)}
                  </Text>
                ) : null}
                {selectedAttraction && getTailleAcces(selectedAttraction) ? (
                  <Text style={styles.modalInfo}>
                    📏 Taille / restrictions : {getTailleAcces(selectedAttraction)}
                  </Text>
                ) : null}
                {selectedAttraction && getAttente(selectedAttraction) ? (
                  <Text style={styles.modalInfo}>
                    ⏱️ Temps d&apos;attente : {getAttente(selectedAttraction)}
                  </Text>
                ) : null}
                {(jourCalendrier?.ouvert && jourCalendrier.horaires) ||
                selectedAttraction?.horaires ? (
                  <Text style={styles.modalInfo}>
                    🕒 Horaires :{' '}
                    {jourCalendrier?.ouvert && jourCalendrier.horaires
                      ? jourCalendrier.horaires
                      : selectedAttraction?.horaires}
                  </Text>
                ) : null}
                {selectedAttraction?.description || selectedAttraction?.desc ? (
                  <Text style={styles.modalDesc}>
                    {selectedAttraction?.description || selectedAttraction?.desc}
                  </Text>
                ) : null}
              </View>
            </ScrollView>

            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setSelectedAttraction(null)}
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
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 14,
    elevation: 2,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#eaeaea',
  },
  cardImage: {
    width: '100%',
    height: 165,
    backgroundColor: '#E8F5E9',
  },
  cardImagePlaceholder: {
    width: '100%',
    height: 110,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  cardImagePlaceholderText: {
    color: '#1B4332',
    fontWeight: 'bold',
    fontSize: 15,
    textAlign: 'center',
  },
  cardBody: {
    padding: 16,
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
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: '#111', marginTop: 4 },
  typeText: { fontSize: 13, color: '#555', marginTop: 3, fontWeight: '600' },
  specsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  specBadge: {
    backgroundColor: '#E8F5E9',
    color: '#1B4332',
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    overflow: 'hidden',
  },
  cardDesc: { fontSize: 13, color: '#555', marginTop: 8, lineHeight: 19 },
  cardBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  attenteText: { fontSize: 12, color: '#2D6A4F', fontWeight: '700' },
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
  modalDesc: { fontSize: 14, color: '#444', lineHeight: 21, marginTop: 8 },
  closeButton: { backgroundColor: '#2D6A4F', padding: 14, alignItems: 'center' },
  closeButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
});