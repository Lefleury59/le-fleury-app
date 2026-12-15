import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, ActivityIndicator } from 'react-native';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '@/firebaseConfig';

export default function InfosScreen() {
  const [infos, setInfos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'infos'),
      (snapshot) => {
        const list = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        setInfos(list);
        setLoading(false);
      },
      (error) => {
        console.error('Erreur chargement infos :', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2D6A4F" />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.headerTitle}>ℹ️ Informations Pratiques</Text>

      {infos.length === 0 ? (
        <>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>🕒 Horaires d&apos;ouverture</Text>
            <Text style={styles.cardText}>
              Aucune information trouvée dans la collection Firestore &quot;infos&quot;. Ajoutez vos documents depuis le panneau admin.
            </Text>
          </View>
        </>
      ) : (
        infos.map((item) => (
          <View key={item.id} style={styles.card}>
            <Text style={styles.cardTitle}>
              {item.titre || item.title || item.nom || 'Information'}
            </Text>
            <Text style={styles.cardText}>
              {item.contenu || item.description || item.texte || ''}
            </Text>
            {item.horaires ? (
              <Text style={styles.extraText}>🕒 {item.horaires}</Text>
            ) : null}
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#f4f6f8',
    paddingHorizontal: 16,
    paddingTop: 20,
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
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 14,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#eee',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2D6A4F',
    marginBottom: 6,
  },
  cardText: {
    fontSize: 14,
    color: '#444',
    lineHeight: 20,
  },
  extraText: {
    fontSize: 13,
    color: '#2D6A4F',
    fontWeight: '600',
    marginTop: 8,
  },
});