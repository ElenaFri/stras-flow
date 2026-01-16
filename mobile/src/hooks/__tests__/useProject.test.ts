import { renderHook, waitFor } from '@testing-library/react-native';
import { useProject } from '../useProject';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage');

describe('useProject', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should initialize with null project', () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
    
    const { result } = renderHook(() => useProject());
    
    expect(result.current.project).toBeNull();
  });

  it('should load project from AsyncStorage', async () => {
    const mockProject = { id: 1, name: 'Test Event' };
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify(mockProject));
    
    const { result } = renderHook(() => useProject());
    
    await waitFor(() => {
      expect(result.current.project).toEqual(mockProject);
    });
  });

  it('should handle AsyncStorage errors gracefully', async () => {
    (AsyncStorage.getItem as jest.Mock).mockRejectedValue(new Error('Storage error'));
    
    const { result } = renderHook(() => useProject());
    
    await waitFor(() => {
      expect(result.current.project).toBeNull();
    });
  });
});
