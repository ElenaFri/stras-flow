import { renderHook, waitFor } from '@testing-library/react-native';
import { useLocationTracking } from '../useLocationTracking';
import * as Location from 'expo-location';

// Mock déjà configuré dans jest.setup.js

describe('useLocationTracking', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should initialize with null location', () => {
    const { result } = renderHook(() => useLocationTracking());
    
    expect(result.current.location).toBeNull();
  });

  it('should request location permissions on mount', async () => {
    (Location.requestForegroundPermissionsAsync as jest.Mock).mockResolvedValue({
      status: 'granted',
    });
    (Location.getCurrentPositionAsync as jest.Mock).mockResolvedValue({
      coords: { latitude: 48.5, longitude: 7.7 },
    });

    renderHook(() => useLocationTracking());
    
    await waitFor(() => {
      expect(Location.requestForegroundPermissionsAsync).toHaveBeenCalled();
    });
  });

  it('should not update location when permission is denied', async () => {
    (Location.requestForegroundPermissionsAsync as jest.Mock).mockResolvedValue({
      status: 'denied',
    });

    const { result } = renderHook(() => useLocationTracking());
    
    await waitFor(() => {
      expect(result.current.location).toBeNull();
    });
  });

  it('should handle location service errors gracefully', async () => {
    (Location.requestForegroundPermissionsAsync as jest.Mock).mockResolvedValue({
      status: 'granted',
    });
    (Location.getCurrentPositionAsync as jest.Mock).mockRejectedValue(
      new Error('Location service error')
    );

    const { result } = renderHook(() => useLocationTracking());
    
    await waitFor(() => {
      expect(result.current.location).toBeNull();
    });
  });
});
