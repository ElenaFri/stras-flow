import { useEffect, useState } from "react";
import * as Location from "expo-location";
import type { LatLng } from "../types";

export function useLocationTracking() {
  const [location, setLocation] = useState<LatLng | null>(null);

  useEffect(() => {
    let subscription: any = null;
    let mounted = true;

    async function start() {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          console.warn("Location permission not granted");
          return;
        }

        subscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            timeInterval: 3000,
            distanceInterval: 3,
          },
          (pos) => {
            if (!mounted) return;
            setLocation({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
          }
        );
      } catch (e) {
        console.error("useLocationTracking error", e);
      }
    }

    start();

    return () => {
      mounted = false;
      if (subscription) subscription.remove();
    };
  }, []);

  return { location };
}
