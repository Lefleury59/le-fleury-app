import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  fetchJourCalendrier,
  isParcOuvertMaintenant,
  JourCalendrier,
} from '../utils/calendrierParc';

type JourCalendrierEtendu = JourCalendrier & {
  source?: string;
  isDefault?: boolean;
  exists?: boolean;
};

function isJourValideOuvert(jour: JourCalendrierEtendu | null): boolean {
  if (!jour) return false;
  if (jour.isDefault === true || jour.exists === false) return false;
  if (jour.source === 'default' || jour.source === 'fallback') return false;
  return jour.ouvert === true;
}

export default function HomeScreen() {
  const router = useRouter();
  const [jour, setJour] = useState<JourCalendrierEtendu | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);

  useEffect(() => {
    let mounted = true;
    fetchJourCalendrier()
      .then((data) => {
        if (!mounted) return;
        const raw = data as JourCalendrierEtendu | null;
        if (!raw || !isJourValideOuvert(raw)) {
          setJour({
            date: raw?.date ?? '',
            ouvert: false,
            horaires: '',
            note: '',
          });
        } else {
          setJour(raw);
        }
      })
      .catch((err) => {
        console.error('Erreur chargement statut du parc :', err);
        if (mounted) {
          setJour({
            date: '',
            ouvert: false,
            horaires: '',
            note: '',
          });
        }
      })
      .finally(() => {
        if (mounted) setLoadingStatus(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const estOuvertJour = isJourValideOuvert(jour);
  const etatActuel = estOuvertJour
    ? isParcOuvertMaintenant(jour)
    : { ouvert: false, raison: 'Parc fermé ce jour' };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.emoji}>🎢</Text>
      <Text style={styles.title}>Bienvenue sur Le Fleury</Text>
      <Text style={styles.subtitle}>Votre guide interactif du parc d&apos;attractions</Text>

      {/* Bannière dynamique d'ouverture du parc */}
      <View style={styles.statusWrapper}>
        {loadingStatus ? (
          <View style={[styles.statusCard, styles.neutralCard]}>
            <ActivityIndicator size="small" color="#2D6A4F" />
            <Text style={styles.neutralText}>Vérification de l&apos;ouverture du parc...</Text>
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

            <Text style={styles.statusDetail}>
              {estOuvertJour ? etatActuel.raison : 'Parc fermé ce jour'}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.push('/plan' as any)}
        >
          <Text style={styles.buttonText}>🗺️ Voir le Plan du Parc</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => router.push('/explore' as any)}
        >
          <Text style={styles.secondaryButtonText}>🍔 Restauration & Boutiques</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => router.push('/info' as any)}
        >
          <Text style={styles.secondaryButtonText}>ℹ️ Infos & Événements</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.adminButton}
          onPress={() => router.push('/admin' as any)}
        >
          <Text style={styles.adminButtonText}>🛠️ Espace Administrateur</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f4f6f8',
    padding: 20,
  },
  emoji: { fontSize: 50, marginBottom: 10 },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#1B4332',
    marginBottom: 5,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
    textAlign: 'center',
  },
  statusWrapper: {
    width: '100%',
    maxWidth: 300,
    marginBottom: 20,
  },
  statusCard: {
    width: '100%',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  neutralCard: {
    backgroundColor: '#fff',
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
    backgroundColor: '#E6F4EA',
    borderColor: '#2D6A4F',
  },
  closedCard: {
    backgroundColor: '#FCE8E6',
    borderColor: '#C5221F',
  },
  statusTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
    textAlign: 'center',
  },
  statusHoraires: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1B4332',
    marginTop: 4,
    textAlign: 'center',
  },
  statusNote: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#1E40AF',
    marginTop: 4,
    textAlign: 'center',
  },
  statusDetail: {
    fontSize: 12,
    color: '#4B5563',
    marginTop: 4,
    textAlign: 'center',
  },
  buttonContainer: { width: '100%', maxWidth: 300 },
  primaryButton: {
    backgroundColor: '#2D6A4F',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 12,
    elevation: 2,
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  secondaryButton: {
    backgroundColor: '#fff',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#ddd',
    elevation: 1,
  },
  secondaryButtonText: { color: '#2D6A4F', fontSize: 16, fontWeight: 'bold' },
  adminButton: {
    backgroundColor: '#333',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 10,
  },
  adminButtonText: { color: '#fff', fontSize: 14, fontWeight: 'bold' },
});