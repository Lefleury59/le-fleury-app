import { doc, getDoc, collection, getDocs, query, orderBy } from 'firebase/firestore';
import { db } from '../firebaseConfig'; // adaptez le chemin vers votre config Firebase client

export interface JourCalendrier {
  date: string;     // "YYYY-MM-DD"
  ouvert: boolean;
  horaires: string; // ex. "11h-17/18h", "10h30 - 18/19h", "11h-21/22h"
  note: string;     // ex. "Nocturne CSE" ou ""
}

export function getTodayDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export async function fetchJourCalendrier(dateKey = getTodayDateKey()): Promise<JourCalendrier | null> {
  const snap = await getDoc(doc(db, 'calendrier_ouverture', dateKey));
  if (!snap.exists()) return null;
  const data = snap.data();
  return {
    date: data.date ?? dateKey,
    ouvert: Boolean(data.ouvert),
    horaires: data.horaires ?? '',
    note: data.note ?? '',
  };
}

export async function fetchTousLesJoursCalendrier(): Promise<JourCalendrier[]> {
  const q = query(collection(db, 'calendrier_ouverture'), orderBy('date', 'asc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      date: data.date ?? d.id,
      ouvert: Boolean(data.ouvert),
      horaires: data.horaires ?? '',
      note: data.note ?? '',
    };
  });
}

/**
 * Extrait l'heure d'ouverture et l'heure de fermeture en minutes depuis minuit.
 * Pour des plages comme "11h-17/18h" ou "10h30 - 18/19h", on prend la première
 * fermeture indiquée pour l'ouverture de base, ou la dernière si vous préférez :
 * ici on retourne ouverture + fermeture min/max pour pouvoir gérer la transition.
 */
export function parsePlageHoraires(horairesStr: string): {
  openMinutes: number | null;
  closeFirstMinutes: number | null;
  closeLastMinutes: number | null;
} {
  if (!horairesStr) {
    return { openMinutes: null, closeFirstMinutes: null, closeLastMinutes: null };
  }

  // Exemple: "10h30 - 18/19h" -> ouverture 10h30, fermetures 18h00 et 19h00
  const parts = horairesStr.split('-');
  if (parts.length < 2) {
    return { openMinutes: null, closeFirstMinutes: null, closeLastMinutes: null };
  }

  const parseHourToken = (token: string): number | null => {
    const match = token.trim().match(/(\d{1,2})\s*h\s*(\d{0,2})/i);
    if (!match) return null;
    const h = Number(match[1]);
    const min = match[2] ? Number(match[2]) : 0;
    return h * 60 + min;
  };

  const openMinutes = parseHourToken(parts[0]);
  const closeTokens = parts[1].split('/');
  const closeFirstMinutes = closeTokens[0] ? parseHourToken(closeTokens[0]) : null;
  const closeLastMinutes = closeTokens[1]
    ? parseHourToken(closeTokens[1])
    : closeFirstMinutes;

  return { openMinutes, closeFirstMinutes, closeLastMinutes };
}

export function isParcOuvertMaintenant(
  jour: JourCalendrier | null,
  now = new Date()
): { ouvert: boolean; raison: string } {
  if (!jour || !jour.ouvert) {
    return { ouvert: false, raison: 'Parc fermé ce jour' };
  }

  const { openMinutes, closeLastMinutes } = parsePlageHoraires(jour.horaires);
  if (openMinutes === null || closeLastMinutes === null) {
    // Si l'horaire a été saisi librement dans l'admin sans format standard, on considère ouvert
    return { ouvert: true, raison: `Ouvert (${jour.horaires})` };
  }

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  if (currentMinutes < openMinutes) {
    return { ouvert: false, raison: `Ouverture à ${jour.horaires}` };
  }
  if (currentMinutes > closeLastMinutes) {
    return { ouvert: false, raison: `Fermé (horaires du jour : ${jour.horaires})` };
  }
  return { ouvert: true, raison: `Ouvert (${jour.horaires})` };
}