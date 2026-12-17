import React, { useEffect, useState, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Image,
  ImageBackground,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import {
  fetchJourCalendrier,
  isParcOuvertMaintenant,
  JourCalendrier,
} from '../../utils/calendrierParc';

export default function HomeScreen() {
  const router = useRouter();
  const [jour, setJour] = useState<JourCalendrier | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);

  const chargerStatut = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoadingStatus(true);
    try {
      const data = await fetchJourCalendrier();
      setJour(data && data.ouvert === true ? data : null);
    } catch (err) {
      console.error('Erreur chargement statut du parc :', err);
      setJour(null);
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    chargerStatut(true);
    const timer = setInterval(() => {
      chargerStatut(false);
    }, 60_000);
    return () => clearInterval(timer);
  }, [chargerStatut]);

  useFocusEffect(
    useCallback(() => {
      chargerStatut(false);
    }, [chargerStatut])
  );

  const estOuvertJour = Boolean(jour?.ouvert);
  const etatActuel = isParcOuvertMaintenant(jour);

  return (
    <ImageBackground
      source={require('../../assets/images/logo-fleury.jpg')}
      style={styles.background}
      blurRadius={6}
    >
      <View style={styles.overlay}>
        <ScrollView contentContainerStyle={styles.container}>
          {/* En-tête avec le logo ajusté et centré dans son rond */}
          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <Image
                source={require('../../assets/images/logo-fleury.jpg')}
                style={styles.logo}
                resizeMode="cover"
              />
            </View>
            <Text style={styles.title}>Parc Le Fleury</Text>
            <Text style={styles.subtitle}>Votre guide officiel de visite</Text>
          </View>

          {/* Bannière dynamique d'ouverture du parc */}
          <View style={styles.statusWrapper}>
            {loadingStatus ? (
              <View style={[styles.statusCard, styles.neutralCard]}>
                <ActivityIndicator size="small" color="#2D6A4F" />
                <Text style={styles.neutralText}>Vérification de l&apos;ouverture...</Text>
              </View>
            ) : (
              <View
                style={[
                  styles.statusCard,
                  estOuvertJour ? styles.openCard : styles.closedCard,
                ]}
              >
                <Text style={styles.statusTitle}>
                  {estOuvertJour ? '🟢 Parc ouvert ce jour' : '🔴 Parc fermé ce jour'}
                </Text>

                {estOuvertJour && jour?.horaires ? (
                  <Text style={styles.statusHoraires}>Horaires : {jour.horaires}</Text>
                ) : null}

                {estOuvertJour && jour?.note ? (
                  <Text style={styles.statusNote}>✨ {jour.note}</Text>
                ) : null}

                <Text style={styles.statusDetail}>{etatActuel.raison}</Text>
              </View>
            )}
          </View>

          {/* Raccourcis rapides pointant vers vos onglets */}
          <View style={styles.menuGrid}>
            <TouchableOpacity style={styles.card} onPress={() => router.push('/(tabs)/attractions')}>
              <Text style={styles.cardEmoji}>🎢</Text>
              <Text style={styles.cardTitle}>Attractions</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.card} onPress={() => router.push('/(tabs)/billets')}>
              <Text style={styles.cardEmoji}>🎟️</Text>
              <Text style={styles.cardTitle}>Mes Billets</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.card} onPress={() => router.push('/(tabs)/explore')}>
              <Text style={styles.cardEmoji}>🍔</Text>
              <Text style={styles.cardTitle}>Se restaurer</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.card} onPress={() => router.push('/(tabs)/plan')}>
              <Text style={styles.cardEmoji}>🗺️</Text>
              <Text style={styles.cardTitle}>Plan du parc</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1, width: '100%', height: '100%' },
  overlay: { flex: 1, backgroundColor: 'rgba(255, 255, 255, 0.82)' },
  container: { flexGrow: 1, padding: 20, alignItems: 'center', justifyContent: 'center' },
  header: { alignItems: 'center', marginBottom: 18 },
  logoContainer: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#2D6A4F',
  },
  logo: { width: '100%', height: '100%' },
  title: { fontSize: 26, fontWeight: 'bold', color: '#1B4332' },
  subtitle: { fontSize: 13, color: '#555', marginTop: 2, fontWeight: '600' },
  statusWrapper: {
    width: '100%',
    maxWidth: 400,
    marginBottom: 20,
  },
  statusCard: {
    width: '100%',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  neutralCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderColor: '#ddd',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  neutralText: {
    fontSize: 13,
    color: '#555',
    fontWeight: '600',
  },
  openCard: {
    backgroundColor: 'rgba(230, 244, 234, 0.96)',
    borderColor: '#2D6A4F',
  },
  closedCard: {
    backgroundColor: 'rgba(252, 232, 230, 0.96)',
    borderColor: '#C5221F',
  },
  statusTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1F2937',
    textAlign: 'center',
  },
  statusHoraires: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1B4332',
    marginTop: 3,
    textAlign: 'center',
  },
  statusNote: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#1E40AF',
    marginTop: 3,
    textAlign: 'center',
  },
  statusDetail: {
    fontSize: 12,
    color: '#4B5563',
    marginTop: 3,
    textAlign: 'center',
  },
  menuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 400,
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    width: '48%',
    padding: 20,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 16,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  cardEmoji: { fontSize: 32, marginBottom: 8 },
  cardTitle: { fontSize: 14, fontWeight: 'bold', color: '#2D6A4F', textAlign: 'center' },
});