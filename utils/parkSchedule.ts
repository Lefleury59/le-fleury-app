export function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Parse "11h-18h", "10h30 - 18h15", "11h00-18h30" en minutes depuis minuit
export function parseTimeRangeToMinutes(rangeStr?: string): { start: number; end: number } | null {
  if (!rangeStr || typeof rangeStr !== 'string') return null;
  const cleaned = rangeStr.replace(/\s+/g, '').toLowerCase();
  const parts = cleaned.split('-');
  if (parts.length !== 2) return null;

  const parsePart = (p: string): number | null => {
    const match = p.match(/^(\d{1,2})(?:h|:)?(\d{0,2})$/);
    if (!match) return null;
    const hours = Number(match[1]);
    const mins = match[2] ? Number(match[2]) : 0;
    if (hours > 23 || mins > 59) return null;
    return hours * 60 + mins;
  };

  const start = parsePart(parts[0]);
  const end = parsePart(parts[1]);
  if (start === null || end === null) return null;
  return { start, end };
}

export function isWithinTimeRange(rangeStr?: string, now = new Date()): boolean | null {
  const parsed = parseTimeRangeToMinutes(rangeStr);
  if (!parsed) return null; // Pas d'horaire parsable -> on ne force pas auto
  const currentMins = now.getHours() * 60 + now.getMinutes();
  return currentMins >= parsed.start && currentMins <= parsed.end;
}

export function computeAttractionStatus(
  attraction: any,
  parkIsOpenToday: boolean,
  now = new Date()
): {
  isOpen: boolean;
  reason: 'maintenance' | 'park_closed' | 'schedule' | 'manual';
  label: string;
} {
  // 1. Priorité absolue : maintenance manuelle
  if (attraction?.enMaintenance === true) {
    return {
      isOpen: false,
      reason: 'maintenance',
      label: '🔴 Fermé (Maintenance)',
    };
  }

  // 2. Si le calendrier indique que le parc est fermé aujourd'hui
  if (!parkIsOpenToday) {
    return {
      isOpen: false,
      reason: 'park_closed',
      label: '🔴 Fermé (Parc fermé)',
    };
  }

  // 3. Sinon, vérification automatique selon les horaires de l'attraction
  const scheduleCheck = isWithinTimeRange(attraction?.horaires, now);
  if (scheduleCheck !== null) {
    return {
      isOpen: scheduleCheck,
      reason: 'schedule',
      label: scheduleCheck ? '🟢 Ouvert' : '🔴 Fermé',
    };
  }

  // 4. Repli sur isOpen si aucun horaire n'est renseigné
  const fallbackOpen = attraction?.isOpen !== false;
  return {
    isOpen: fallbackOpen,
    reason: 'manual',
    label: fallbackOpen ? '🟢 Ouvert' : '🔴 Fermé',
  };
}