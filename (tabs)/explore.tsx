import React, { useState, useEffect, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
} from 'react-native';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '@/firebaseConfig';

export default function ExploreScreen() {
  const [points, setPoints] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedZone, setSelectedZone] = useState<string>('Toutes');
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

  const zones = useMemo(() => {
    const baseZones = ['Toutes', 'Le Bayou', "Le monde d'Elios", 'Carotte'];
    const dynamicZones = points
      .map((item) => item.zone)
      .filter((z): z is string => typeof z === 'string' && z.trim().length > 0);

    const merged = [...baseZones];
    for (const z of dynamicZones) {
      if (!merged.some((existing) => existing.toLowerCase() === z.toLowerCase())) {
        merged.push(z);
      }
    }
    return merged;
  }, [points]);

  const filteredPoints = useMemo(() => {
    if (selectedZone === 'Toutes') {
      return points;
    }
    return points.filter(
      (item) =>
        typeof item.zone === 'string' &&
        item.zone.toLowerCase().includes(selectedZone.toLowerCase())
    );
  }, [points, selectedZone]);

  const getPointTitle = (item: any) =>
    item?.nom || item?.titre || item?.name || `Point de vente (${item?.id || ''})`;

  const renderCarte = (item: any) => {
    const carteData = item?.carte || item?.menu || item?.plats;

    if (Array.isArray(carteData) && carteData.length > 0) {
      return carteData.map((plat: any, idx: number) => {
        if (typeof plat === 'string') {
          return (
            <View key={idx} style={styles.carteRow}>
              <Text style={styles.carteText}>• {plat}</Text>
            </View>
          );
        }
        return (
          <View key={idx} style={styles.platRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.platNom}>{plat?.nom || plat?.name || 'Article'}</Text>
              {plat?.description ? (
                <Text style={styles.platDesc}>{plat.description}</Text>
              ) : null}
            </View>
            {plat?.prix || plat?.price ? (
              <Text style={styles.platPrix}>{plat.prix || plat.price}</Text>
            ) : null}
          </View>
        );
      });
    }

    if (typeof carteData === 'string' && carteData.trim() !== '') {
      return <Text style={styles.carteText}>{carteData}</Text>;
    }

    if (item?.description || item?.desc) {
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
      <Text style={styles.headerTitle}>🍔 Restauration & Boutiques</Text>
      <Text style={styles.subTitle}>Retrouvez tous vos points de vente dans le parc.</Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterRow}
      >
        {zones.map((zone) => {
          const isActive = selectedZone === zone;
          return (
            <Pressable
              key={zone}
              onPress={() => setSelectedZone(zone)}
              style={({ pressed }) => [
                styles.filterChip,
                isActive && styles.filterChipActive,
                pressed && { opacity: 0.8 },
              ]}
            >
              <Text style={[styles.filterChipText, isActive && styles.filterChipTextActive]}>
                {zone}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <FlatList
        data={filteredPoints}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <Text style={styles.emptyText}>Aucun point de vente trouvé pour cette sélection.</Text>
        }
        renderItem={({ item }) => {
          const isOpen = item.isOpen !== false;
          const titre = getPointTitle(item);
          const sousTitre =
            item.description ||
            item.desc ||
            item.type ||
            (item.lettrePlan ? `Zone plan ${item.lettrePlan}` : '');

          return (
            <Pressable
              onPress={() => setSelectedPoint(item)}
              style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
            >
              {item.image ? (
                <Image source={{ uri: item.image }} style={styles.image} resizeMode="cover" />
              ) : null}

              <View style={styles.cardContent}>
                <View style={styles.topMetaRow}>
                  {item.zone ? (
                    <Text style={styles.zoneLabel}>📍 {item.zone.toUpperCase()}</Text>
                  ) : (
                    <View />
                  )}
                  <Text
                    style={[
                      styles.statusBadgeText,
                      { color: isOpen ? '#2D6A4F' : '#DC2626' },
                    ]}
                  >
                    {isOpen ? '🟢 Ouvert' : '🔴 Fermé'}
                  </Text>
                </View>

                <Text style={styles.title}>{titre}</Text>

                {sousTitre ? <Text style={styles.desc}>{sousTitre}</Text> : null}

                <View style={styles.bottomRow}>
                  {item.horaires ? (
                    <Text style={styles.horairesText}>🕒 {item.horaires}</Text>
                  ) : (
                    <View />
                  )}
                  <Text style={styles.voirCarte}>Voir photo & carte →</Text>
                </View>
              </View>
            </Pressable>
          );
        }}
      />

      {selectedPoint !== null ? (
        <View style={styles.detailOverlay}>
          <View style={styles.detailBox}>
            <ScrollView showsVerticalScrollIndicator={false}>
              {selectedPoint.image ? (
                <Image
                  source={{ uri: selectedPoint.image }}
                  style={styles.detailImage}
                  resizeMode="cover"
                />
              ) : (
                <View style={styles.noPhoto}>
                  <Text style={styles.noPhotoText}>🍽️ {getPointTitle(selectedPoint)}</Text>
                </View>
              )}

              <View style={styles.detailContent}>
                <Text style={styles.detailTitle}>{getPointTitle(selectedPoint)}</Text>

                <View style={styles.detailMetaRow}>
                  <Text
                    style={[
                      styles.detailMeta,
                      { color: selectedPoint.isOpen !== false ? '#2D6A4F' : '#DC2626' },
                    ]}
                  >
                    {selectedPoint.isOpen !== false ? '🟢 Ouvert' : '🔴 Fermé'}
                  </Text>
                  {selectedPoint.zone ? (
                    <Text style={styles.detailMeta}>📍 {selectedPoint.zone}</Text>
                  ) : null}
                  {selectedPoint.horaires ? (
                    <Text style={styles.detailMeta}>🕒 {selectedPoint.horaires}</Text>
                  ) : null}
                </View>

                {selectedPoint.type || selectedPoint.lettrePlan ? (
                  <Text style={styles.detailSubMeta}>
                    {[
                      selectedPoint.type,
                      selectedPoint.lettrePlan ? `Plan : ${selectedPoint.lettrePlan}` : null,
                    ]
                      .filter(Boolean)
                      .join(' • ')}
                  </Text>
                ) : null}

                <Text style={styles.carteHeading}>📋 La Carte</Text>
                {renderCarte(selectedPoint)}
              </View>
            </ScrollView>

            <Pressable
              onPress={() => setSelectedPoint(null)}
              style={({ pressed }) => [styles.closeBtn, pressed && { opacity: 0.85 }]}
            >
              <Text style={styles.closeBtnText}>Fermer</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f8', paddingTop: 12 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f4f6f8' },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1B4332',
    paddingHorizontal: 16,
  },
  subTitle: {
    fontSize: 13,
    color: '#555',
    paddingHorizontal: 16,
    marginTop: 2,
    marginBottom: 12,
  },
  filterScroll: {
    maxHeight: 46,
    marginBottom: 12,
  },
  filterRow: {
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#E9F5ED',
  },
  filterChipActive: {
    backgroundColor: '#1B4332',
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1B4332',
  },
  filterChipTextActive: {
    color: '#fff',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    marginBottom: 14,
    overflow: 'hidden',
    elevation: 2,
    borderWidth: 1,
    borderColor: '#eaeaea',
  },
  cardPressed: {
    opacity: 0.8,
  },
  image: {
    width: '100%',
    height: 150,
  },
  cardContent: {
    padding: 16,
  },
  topMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  zoneLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#2D6A4F',
    letterSpacing: 0.5,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  title: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  desc: {
    fontSize: 14,
    color: '#555',
    lineHeight: 20,
    marginBottom: 10,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  horairesText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#444',
  },
  voirCarte: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#1B4332',
  },
  emptyText: {
    textAlign: 'center',
    color: '#888',
    marginTop: 40,
  },
  detailOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 999,
    elevation: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    padding: 16,
  },
  detailBox: {
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    maxHeight: '88%',
  },
  detailImage: {
    width: '100%',
    height: 220,
  },
  noPhoto: {
    height: 120,
    backgroundColor: '#E9F5ED',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  noPhotoText: {
    color: '#1B4332',
    fontWeight: 'bold',
    fontSize: 16,
    textAlign: 'center',
  },
  detailContent: {
    padding: 18,
  },
  detailTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1B4332',
    marginBottom: 8,
  },
  detailMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 6,
  },
  detailMeta: {
    fontSize: 13,
    fontWeight: '700',
    color: '#444',
  },
  detailSubMeta: {
    fontSize: 12,
    color: '#666',
    marginBottom: 6,
  },
  carteHeading: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#2D6A4F',
    marginTop: 12,
    marginBottom: 8,
  },
  carteRow: {
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  carteText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  platRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  platNom: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#222',
  },
  platDesc: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  platPrix: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2D6A4F',
    marginLeft: 10,
  },
  closeBtn: {
    backgroundColor: '#2D6A4F',
    padding: 14,
    alignItems: 'center',
  },
  closeBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },
});