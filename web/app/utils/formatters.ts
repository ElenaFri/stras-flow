/**
 * Formate une date ISO en format français
 */
export function formatDate(isoDate: string): string {
  const date = new Date(isoDate);
  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/**
 * Formate une date avec format long (jour, mois, année)
 */
export function formatDateLong(isoDate: string): string {
  const date = new Date(isoDate);
  return date.toLocaleDateString("fr-FR", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/**
 * Formate une date avec nom de mois
 */
export function formatMonthYear(year: number, month: number): string {
  const date = new Date(year, month);
  return date.toLocaleDateString("fr-FR", {
    year: "numeric",
    month: "long",
  });
}

/**
 * Retourne uniquement le nom du mois
 */
export function formatMonthName(year: number, month: number): string {
  const date = new Date(year, month, 1);
  return date.toLocaleDateString("fr-FR", {
    month: "long",
  });
}

/**
 * Formate une date et heure
 */
export function formatDateTime(isoDate: string): string {
  const date = new Date(isoDate);
  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** * Formate une date au format long sans jour de la semaine
 * Exemple : "1 janvier 2025"
 */
export function formatDateMedium(isoDate: string): string {
  const date = new Date(isoDate);
  return date.toLocaleDateString("fr-FR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/** * Formate un nombre avec séparateur de milliers
 */
export function formatNumber(num: number): string {
  return num.toLocaleString("fr-FR");
}

/**
 * Formate une distance en km ou m
 */
export function formatDistance(distanceKm: number): string {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`;
  }
  return `${distanceKm.toFixed(1)} km`;
}

/**
 * Formate un nom propre (majuscule première lettre)
 */
export function capitalize(str: string): string {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

/**
 * Tronque un texte avec ellipse
 */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3) + "...";
}

/**
 * Formate un code postal français
 */
export function formatZipCode(zipCode: string): string {
  // Supprime les espaces et garde que les chiffres
  const cleaned = zipCode.replace(/\D/g, "");
  // Prend les 5 premiers chiffres
  return cleaned.slice(0, 5);
}
