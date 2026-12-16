import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, ActivityIndicator } from 'react-native';
import { doc, onSnapshot, collection } from 'firebase/firestore';
import { db } from '../../firebaseConfig';

export default function InfosScreen() {
  const [horairesParc, setHorairesParc] = useState<string>('');
  const [evenements, setEvenements] = useState<any[]>([]);
  const [infos, setInfos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let loadedCount = 0;
    const markLoaded = () => {
      loadedCount += 1;
      if (loadedCount >= 3) {
        setLoading(false);
      }
    };

    const unsubParametres = onSnapshot(
      doc(db, 'parametres', 'general'),
      (snap) => {
        if (snap.exists()) {
          setHorairesParc(snap.data().horairesParc || '');
        }
        markLoaded();
      },
      (err) => {
        console.error('Erreur chargement parametres/general :', err);
        markLoaded();
      }
    );

    const unsubEvents = onSnapshot(
      collection(db, 'evenements'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setEvenements(list);
        markLoaded();
      },
      (err) => {
        console.error('Erreur chargement evenements :', err);
        markLoaded();
      }
    );

    const unsubInfos = onSnapshot(
      collection(db, 'infos'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setInfos(list);
        markLoaded();
      },
      (err) => {
        console.error('Erreur chargement infos :', err);
        markLoaded();
      }
    );

    return () => {
      unsubParametres();
      unsubEvents();
      unsubInfos();
    };
  }, []);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2D6A4F" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <Text style={styles.headerTitle}>ℹ️ Informations Pratiques</Text>

      {/* Bloc Horaires du parc bien mis en valeur */}
      <View style={styles.horairesHighlightCard}>
        <View style={styles.horairesBadgeRow}>
          <Text style={styles.horairesBadge}>🕒 HORAIRES D&apos;OUVERTURE DU PARC</Text>
        </View>
        <Text style={styles.horairesMainValue}>
          {horairesParc ? horairesParc : "Horaires non renseignés dans l'administration."}
        </Text>
      </View>

      {evenements.length > 0 ? (
        <View style={styles.block}>
          <Text style={styles.sectionTitle}>📅 Événements</Text>
          {evenements.map((ev) => (
            <View key={ev.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.cardTitle}>{ev.nom || ev.titre || 'Événement'}</Text>
                {ev.zone ? <Text style={styles.zoneBadge}>{ev.zone}</Text> : null}
              </View>
              {ev.heure ? <Text style={styles.extraText}>🕒 {ev.heure}</Text> : null}
              {ev.description ? <Text style={styles.cardText}>{ev.description}</Text> : null}
            </View>
          ))}
        </View>
      ) : null}

      {infos.map((item) => (
        <View key={item.id} style={styles.card}>
          <Text style={styles.cardTitle}>
            {item.titre || item.title || item.nom || 'Information'}
          </Text>
          {item.contenu || item.description || item.texte ? (
            <Text style={styles.cardText}>
              {item.contenu || item.description || item.texte}
            </Text>
          ) : null}
          {item.horaires ? (
            <Text style={styles.extraText}>🕒 {item.horaires}</Text>
          ) : null}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f8' },
  contentContainer: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingTop: 46,
    paddingBottom: 30,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f4f6f8',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1B4332',
    marginBottom: 16,
    textAlign: 'center',
  },
  horairesHighlightCard: {
    backgroundColor: '#1B4332',
    borderRadius: 16,
    padding: 18,
    marginBottom: 18,
    elevation: 4,
    borderWidth: 2,
    borderColor: '#40916C',
  },
  horairesBadgeRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  horairesBadge: {
    backgroundColor: '#D8F3DC',
    color: '#1B4332',
    fontSize: 12,
    fontWeight: '800',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    overflow: 'hidden',
  },
  horairesMainValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    lineHeight: 28,
  },
  block: {
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1B4332',
    marginBottom: 10,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 14,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#eee',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2D6A4F',
    marginBottom: 4,
    flex: 1,
  },
  zoneBadge: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#2D6A4F',
    backgroundColor: '#E9F5ED',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  cardText: {
    fontSize: 14,
    color: '#444',
    lineHeight: 20,
    marginTop: 4,
  },
  extraText: {
    fontSize: 13,
    color: '#2D6A4F',
    fontWeight: '600',
    marginTop: 4,
  },
});