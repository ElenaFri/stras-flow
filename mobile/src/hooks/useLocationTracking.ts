import { useEffect, useState } from "react";
import * as Location from "expo-location";
import type { LatLng } from "../types";

/**
 * Hook personnalisé pour suivre la position en temps réel de l'utilisateur
 * 
 * Gère :
 * - La demande de permission de localisation
 * - La surveillance continue de la position
 * - Le nettoyage des ressources à la désinitialisation
 * 
 * @returns {Object} Objet contenant :
 *   - location: LatLng | null - Position actuelle (null si non disponible)
 * 
 * @example
 * const { location } = useLocationTracking();
 * if (location) {
 *   console.log(`Latitude: ${location.latitude}, Longitude: ${location.longitude}`);
 * }
 */
export function useLocationTracking() {
  // État pour stocker la position actuelle de l'utilisateur
  const [location, setLocation] = useState<LatLng | null>(null);

  useEffect(() => {
    let subscription: any = null;
    let mounted = true; // Flag pour éviter les mises à jour après démontage

    /**
     * Initialise la surveillance de la localisation
     * 1. Demande les permissions
     * 2. Configure watchPositionAsync pour les mises à jour continues
     * 3. Met à jour l'état avec la position reçue
     */
    async function start() {
      try {
        // Étape 1 : Demander la permission de localisation
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          console.warn("Location permission not granted");
          return;
        }

        // Étape 2 : Obtenir la position actuelle une première fois
        try {
          const currentPosition = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.High,
          });
          if (mounted) {
            setLocation({
              latitude: currentPosition.coords.latitude,
              longitude: currentPosition.coords.longitude,
            });
          }
        } catch (posError) {
          console.warn("Could not get current position:", posError);
        }

        // Étape 3 : Démarrer la surveillance continue de la position
        subscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High, // Meilleure précision
            timeInterval: 3000, // Mise à jour toutes les 3 secondes
            distanceInterval: 3, // Ou tous les 3 mètres de déplacement
          },
          (pos) => {
            // Étape 4 : Mettre à jour la position si le composant est toujours monté
            if (!mounted) return;
            setLocation({
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
            });
          }
        );
      } catch (e) {
        console.error("useLocationTracking error", e);
        // Ne pas crasher l'application, continuer sans localisation
      }
    }

    // Lancer l'initialisation
    start();

    // Nettoyage : arrêter la surveillance et marquer comme démonté
    return () => {
      mounted = false; // Prévenir les mises à jour après démontage
      if (subscription) subscription.remove(); // Arrêter la surveillance
    };
  }, []); // Dépendance vide = s'exécute une seule fois au montage

  return { location };
}
