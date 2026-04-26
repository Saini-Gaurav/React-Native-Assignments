import { useNetworkState } from 'expo-network';

/** True when the device is clearly offline (local storage still works). */
export function useNetworkOffline(): boolean {
  const net = useNetworkState();
  if (net.isConnected === false) return true;
  if (net.isInternetReachable === false) return true;
  return false;
}
