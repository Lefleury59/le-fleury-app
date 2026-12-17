import React, { useEffect, useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { doc, setDoc } from 'firebase/firestore';
import { EVENEMENTS_INITIAL, Evenement } from '../../constants/fleuryData';
import { db } from '../../firebase'; // adaptez le chemin selon votre config Firebase
import {
  fetchJourCalendrier,
  fetchTousLesJoursCalendrier,
  getTodayDateKey,
  JourCalendrier,
} from '../../utils/calendrierParc'; // adaptez le chemin selon l'emplacement de calendrierParc.ts

export default function InfoScreen() {
  const todayKey = useMemo(() => getTodayDateKey(), []);
  const [jourActuel, setJourActuel] = useState<JourCalendrier | null>(null);
  const [openingHours, setOpeningHours] = useState('Fermé');
  const [savingHours, setSavingHours] = useState(false);

  const [joursCalendrier, setJoursCalendrier] = useState<JourCalendrier[]>([]);
  const [showFullCalendar, setShowFullCalendar] = useState(false);
  const [loadingCalendar, setLoadingCalendar] = useState(true);

  const [events, setEvents] = useState<Evenement[]>(EVENEMENTS_INITIAL);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function loadData() {
      try {
        const [todayDoc, allDays] = await Promise.all([
          fetchJourCalendrier(todayKey),
          fetchTousLesJoursCalendrier(),
        ]);

        if (!mounted) return;

        setJourActuel(todayDoc);
        if (todayDoc?.ouvert && todayDoc.horaires) {
          setOpeningHours(todayDoc.horaires);
        } else {
          setOpeningHours('Fermé');
        }

        setJoursCalendrier(allDays.filter((d) => d.ouvert));
      } catch (err) {
        console.error('Erreur chargement calendrier page Info :', err);
      } finally {
        if (mounted) setLoadingCalendar(false);
      }
    }

    loadData();
    return () => {
      mounted = false;
    };
  }, [todayKey]);

  const handleSaveOpeningHours = async () => {
    setSavingHours(true);
    try {
      const cleaned = openingHours.trim();
      const estOuvert =
        cleaned.length > 0 && cleaned.toLowerCase() !== 'fermé' && cleaned.toLowerCase() !== 'ferme';

      const updated: JourCalendrier = {
        date: todayKey,
        ouvert: estOuvert,
        horaires: estOuvert ? cleaned : '',
        note: jourActuel?.note ?? '',
      };

      await setDoc(doc(db, 'calendrier_ouverture', todayKey), updated, { merge: true });
      setJourActuel(updated);
      Alert.alert('Enregistré', `Horaires du ${todayKey} mis à jour dans Firestore.`);
    } catch (err) {
      console.error('Erreur sauvegarde horaires :', err);
      Alert.alert('Erreur', "Impossible d'enregistrer les horaires.");
    } finally {
      setSavingHours(false);
    }
  };

  const updateTime = (id: string, newTime: string) => {
    setEvents(events.map((ev) => (ev.id === id ? { ...ev, time: newTime } : ev)));
  };

  const formatDateFr = (isoDate: string) => {
    const [y, m, d] = isoDate.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString('fr-FR', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.headerTitle}>ℹ️ Infos & Événements</Text>

      {/* Bouton bascule Mode Admin */}
      <TouchableOpacity style={styles.adminToggle} onPress={() => setIsAdmin(!isAdmin)}>
        <Text style={styles.adminToggleText}>
          {isAdmin ? '🔒 Quitter Mode Admin' : '🔐 Mode Admin (Équipe)'}
        </Text>
      </TouchableOpacity>

      {/* Horaires d'ouverture du jour */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>🕒 Horaires d'ouverture du jour ({todayKey})</Text>
        {loadingCalendar ? (
          <ActivityIndicator size="small" color="#2D6A4F" />
        ) : isAdmin ? (
          <View>
            <TextInput
              style={styles.input}
              value={openingHours}
              onChangeText={setOpeningHours}
              placeholder="Ex: 11h-17/18h ou Fermé"
            />
            <TouchableOpacity
              style={[styles.saveButton, savingHours && styles.disabledButton]}
              onPress={handleSaveOpeningHours}
              disabled={savingHours}
            >
              <Text style={styles.saveButtonText}>
                {savingHours ? 'Enregistrement...' : '💾 Enregistrer pour aujourd’hui'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : jourActuel?.ouvert ? (
          <View>
            <Text style={styles.hoursText}>Aujourd'hui : {jourActuel.horaires || openingHours}</Text>
            {jourActuel.note ? <Text style={styles.noteText}>✨ {jourActuel.note}</Text> : null}
          </View>
        ) : (
          <Text style={styles.closedText}>Aujourd'hui : Parc fermé</Text>
        )}
      </View>

      {/* Calendrier d'ouverture complet */}
      <View style={styles.card}>
        <View style={styles.calendarHeader}>
          <Text style={styles.cardTitle}>
            📅 Calendrier d'ouverture ({joursCalendrier.length} jours)
          </Text>
          <TouchableOpacity onPress={() => setShowFullCalendar(!showFullCalendar)}>
            <Text style={styles.toggleLink}>
              {showFullCalendar ? 'Masquer' : 'Afficher'}
            </Text>
          </TouchableOpacity>
        </View>

        {loadingCalendar ? (
          <ActivityIndicator size="small" color="#2D6A4F" />
        ) : showFullCalendar ? (
          joursCalendrier.length === 0 ? (
            <Text style={styles.emptyText}>Aucun jour d'ouverture trouvé dans le calendrier.</Text>
          ) : (
            joursCalendrier.map((item) => (
              <View key={item.date} style={styles.calendarRow}>
                <Text style={styles.calendarDate}>{formatDateFr(item.date)}</Text>
                <View style={styles.calendarRight}>
                  <Text style={styles.calendarHoraires}>{item.horaires}</Text>
                  {item.note ? <Text style={styles.calendarNote}>{item.note}</Text> : null}
                </View>
              </View>
            ))
          )
        ) : (
          <Text style={styles.hintText}>
            Appuyez sur "Afficher" pour consulter les {joursCalendrier.length} jours d'ouverture de la saison.
          </Text>
        )}
      </View>

      {/* Événements du jour */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>✨ Événements du Jour</Text>
        {events.map((ev) => (
          <View key={ev.id} style={styles.eventRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.eventTitle}>{ev.title}</Text>
              <Text style={styles.eventLoc}>📍 {ev.location}</Text>
            </View>
            {isAdmin ? (
              <TextInput
                style={styles.inputSmall}
                value={ev.time}
                onChangeText={(text) => updateTime(ev.id, text)}
              />
            ) : (
              <View style={styles.timeBadge}>
                <Text style={styles.timeText}>{ev.time}</Text>
              </View>
            )}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f8', padding: 16 },
  headerTitle: { fontSize: 22, fontWeight: 'bold', color: '#1B4332', marginTop: 10, marginBottom: 10 },
  adminToggle: { backgroundColor: '#2D6A4F', padding: 10, borderRadius: 8, alignItems: 'center', marginBottom: 15 },
  adminToggleText: { color: '#fff', fontWeight: 'bold', fontSize: 13 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 15, elevation: 2 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#1B4332', marginBottom: 10 },
  hoursText: { fontSize: 15, color: '#2D6A4F', fontWeight: 'bold' },
  closedText: { fontSize: 15, color: '#C5221F', fontWeight: 'bold' },
  noteText: { fontSize: 13, color: '#1E40AF', fontWeight: '600', marginTop: 4 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 6, padding: 8, fontSize: 14 },
  saveButton: {
    backgroundColor: '#2D6A4F',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  disabledButton: { opacity: 0.6 },
  saveButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 13 },
  inputSmall: { borderWidth: 1, borderColor: '#ccc', borderRadius: 6, padding: 6, width: 80, textAlign: 'center' },
  calendarHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  toggleLink: { color: '#2D6A4F', fontWeight: 'bold', fontSize: 13 },
  hintText: { fontSize: 13, color: '#666' },
  emptyText: { fontSize: 13, color: '#666', fontStyle: 'italic' },
  calendarRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  calendarDate: { fontSize: 13, fontWeight: '600', color: '#222', textTransform: 'capitalize' },
  calendarRight: { alignItems: 'flex-end' },
  calendarHoraires: { fontSize: 13, fontWeight: 'bold', color: '#2D6A4F' },
  calendarNote: { fontSize: 11, fontWeight: '600', color: '#1E40AF' },
  eventRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#eee' },
  eventTitle: { fontSize: 14, fontWeight: 'bold', color: '#222' },
  eventLoc: { fontSize: 12, color: '#666' },
  timeBadge: { backgroundColor: '#E8F5E9', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  timeText: { color: '#2D6A4F', fontWeight: 'bold', fontSize: 12 },
});