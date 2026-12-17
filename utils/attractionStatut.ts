import { JourCalendrier, isParcOuvertMaintenant } from './calendrierParc';

export interface Attraction {
  id: string;
  nom: string;
  zone?: string;
  enMaintenance?: boolean;
  restrictions?: string; // ex. "Taille d'accès : 1m20 minimum" ou "1m20"
}

export interface StatutAttractionCalcule {
  ouverte: boolean;
  badgeTexte: string;
  sousTitre: string;
  typeBadge: 'open' | 'maintenance' | 'closed';
}

export function calculerStatutAttraction(
  attraction: Attraction,
  jourCalendrier: JourCalendrier | null,
  now = new Date()
): StatutAttractionCalcule {
  // 1. Priorité absolue à la maintenance manuelle
  if (attraction.enMaintenance) {
    return {
      ouverte: false,
      badgeTexte: '🛠️ En maintenance',
      sousTitre: 'Indisponible temporairement',
      typeBadge: 'maintenance',
    };
  }

  // 2. Sinon, vérification automatique selon le calendrier du jour et l'heure
  const etatParc = isParcOuvertMaintenant(jourCalendrier, now);
  if (!etatParc.ouvert) {
    return {
      ouverte: false,
      badgeTexte: '🔴 Fermée',
      sousTitre: etatParc.raison,
      typeBadge: 'closed',
    };
  }

  return {
    ouverte: true,
    badgeTexte: '🟢 Ouverte',
    sousTitre: etatParc.raison,
    typeBadge: 'open',
  };
}