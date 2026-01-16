// Utilitaires de filtrage et statut pour le calendrier de sécurité

import type { Event, PointOfInterest, EventStatus } from "~/types/calendar";

export const VALIDATED_DATE = "1982-03-20";

/**
 * Filtrer et trier les points pour la pose (exclure les dates validées)
 */
export function filterInstallPoints(
  points: PointOfInterest[],
): PointOfInterest[] {
  return points
    .filter(
      (p) => p.expectedInstall && !p.expectedInstall.startsWith(VALIDATED_DATE),
    )
    .sort(
      (a, b) =>
        new Date(a.expectedInstall!).getTime() -
        new Date(b.expectedInstall!).getTime(),
    );
}

/**
 * Filtrer et trier les points pour la dépose
 */
export function filterRemovePoints(
  points: PointOfInterest[],
  events: Event[],
): PointOfInterest[] {
  const now = new Date();

  return points
    .filter((p) => {
      if (!p.expectedRemove || p.expectedRemove.startsWith(VALIDATED_DATE))
        return false;

      // Si l'événement est passé et la dépose est prévue, on le cache
      const eventPoint = events
        .flatMap((evt) => (evt.geometries || []).flatMap((g) => g.points || []))
        .find((pt) => pt.id === p.id);

      if (eventPoint) {
        const geometry = events
          .flatMap((evt) => evt.geometries || [])
          .find((g) => g.id === p.geometryId);
        const event = events.find((evt) =>
          (evt.geometries || []).some((g) => g.id === geometry?.id),
        );

        if (
          event &&
          new Date(event.startDate || "") < now &&
          p.expectedRemove
        ) {
          return false; // Cacher si événement passé et dépose prévue
        }
      }
      return true;
    })
    .sort(
      (a, b) =>
        new Date(a.expectedRemove!).getTime() -
        new Date(b.expectedRemove!).getTime(),
    );
}

/**
 * Obtenir le statut d'un événement (alertes)
 */
export function getEventStatus(
  event: Event,
  eventPoints: PointOfInterest[],
): EventStatus | null {
  if (!event.startDate) return null;

  const now = new Date();
  const eventDate = new Date(event.startDate);
  const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
  const oneDayFromNow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  // Événement sans points = jaune atténué
  if (eventPoints.length === 0) {
    return {
      color: "rgba(255, 215, 0, 0.4)",
      message: "Aucun point d'intérêt",
      needsButton: true,
    };
  }

  // Vérifier si date de pose non prévue 3 jours avant l'événement
  const hasUnscheduledInstall = eventPoints.some(
    (p) => !p.expectedInstall || p.expectedInstall.startsWith(VALIDATED_DATE),
  );
  if (hasUnscheduledInstall && eventDate <= threeDaysFromNow) {
    return {
      color: "rgba(255, 0, 0, 0.3)",
      message: "Date de pose toujours pas prévue",
      needsButton: false,
    };
  }

  // Vérifier si date de dépose non prévue la veille de l'événement
  const hasUnscheduledRemove = eventPoints.some(
    (p) => !p.expectedRemove || p.expectedRemove.startsWith(VALIDATED_DATE),
  );
  if (hasUnscheduledRemove && eventDate <= oneDayFromNow) {
    return {
      color: "rgba(255, 0, 0, 0.3)",
      message: "Date de dépose toujours pas prévue",
      needsButton: false,
    };
  }

  return null;
}

/**
 * Obtenir le statut d'un point (alertes)
 */
export function getPointStatus(
  point: PointOfInterest,
  events: Event[],
): { color: string; message: string } | null {
  const now = new Date();
  const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
  const oneDayFromNow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const geometry = events
    .flatMap((evt) => evt.geometries || [])
    .find((g) => g.id === point.geometryId);
  const event = events.find((evt) =>
    (evt.geometries || []).some((g) => g.id === geometry?.id),
  );

  if (!event || !event.startDate) return null;

  const eventDate = new Date(event.startDate);

  // Date de pose non prévue 3 jours avant
  if (
    (!point.expectedInstall ||
      point.expectedInstall.startsWith(VALIDATED_DATE)) &&
    eventDate <= threeDaysFromNow
  ) {
    return {
      color: "rgba(255, 0, 0, 0.7)",
      message: "Date de pose toujours pas prévue",
    };
  }

  // Date de dépose non prévue la veille
  if (
    (!point.expectedRemove || point.expectedRemove.startsWith(VALIDATED_DATE)) &&
    eventDate <= oneDayFromNow
  ) {
    return {
      color: "rgba(255, 0, 0, 0.7)",
      message: "Date de dépose toujours pas prévue",
    };
  }

  return null;
}

/**
 * Vérifier si une date est dépassée
 */
export function isDateOverdue(dateStr: string | undefined): boolean {
  if (!dateStr) return false;
  if (dateStr.startsWith(VALIDATED_DATE)) return false;
  return new Date(dateStr) < new Date();
}

/**
 * Formater une date au format français avec heure
 */
export function formatDateTime(dateStr: string | undefined): string {
  if (!dateStr) return "Date non définie";
  const date = new Date(dateStr);
  return date.toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Obtenir le nombre de jours jusqu'à une date
 */
export function getDaysUntil(dateStr: string | undefined): string {
  if (!dateStr) return "Date non définie";

  const date = new Date(dateStr);
  const now = new Date();
  const diffTime = date.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0)
    return `il y a ${Math.abs(diffDays)} jour${Math.abs(diffDays) > 1 ? "s" : ""}`;
  if (diffDays === 0) return "aujourd'hui";
  return `dans ${diffDays} jour${diffDays > 1 ? "s" : ""}`;
}

/**
 * Obtenir tous les points d'un événement
 */
export function getEventPoints(event: Event): PointOfInterest[] {
  return (event.geometries || []).flatMap((g) => g.points || []);
}
