import * as Location from 'expo-location';
import { useCallback, useEffect, useState } from 'react';

import { GEOFENCE_RADIUS_METERS, OFFICE } from '../constants/geofence';
import { distanceMeters } from '../lib/distance';

export type GeolocationState =
  | { kind: 'loading' }
  | { kind: 'permission_denied' }
  | { kind: 'services_disabled' }
  | {
      kind: 'ready';
      latitude: number;
      longitude: number;
      accuracy: number | null;
      distanceM: number;
      insideGeofence: boolean;
    };

export function useGeolocation() {
  const [retryToken, setRetryToken] = useState(0);
  const [state, setState] = useState<GeolocationState>({ kind: 'loading' });

  const retry = useCallback(() => {
    setState({ kind: 'loading' });
    setRetryToken((t) => t + 1);
  }, []);

  useEffect(() => {
    let sub: Location.LocationSubscription | undefined;
    let cancelled = false;

    (async () => {
      const servicesOn = await Location.hasServicesEnabledAsync();
      if (cancelled) return;
      if (!servicesOn) {
        setState({ kind: 'services_disabled' });
        return;
      }

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (cancelled) return;
      if (status !== Location.PermissionStatus.GRANTED) {
        setState({ kind: 'permission_denied' });
        return;
      }

      try {
        sub = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            timeInterval: 2000,
            distanceInterval: 5,
          },
          (loc) => {
            if (cancelled) return;
            const { latitude, longitude } = loc.coords;
            const distanceM = distanceMeters(
              latitude,
              longitude,
              OFFICE.latitude,
              OFFICE.longitude,
            );
            setState({
              kind: 'ready',
              latitude,
              longitude,
              accuracy: loc.coords.accuracy ?? null,
              distanceM,
              insideGeofence: distanceM <= GEOFENCE_RADIUS_METERS,
            });
          },
        );
      } catch {
        if (!cancelled) setState({ kind: 'services_disabled' });
      }
    })();

    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, [retryToken]);

  return { state, retry };
}
