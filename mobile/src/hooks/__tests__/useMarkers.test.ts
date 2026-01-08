import { renderHook, act } from '@testing-library/react-native';
import { useMarkers } from '../useMarkers';
import Toast from 'react-native-toast-message';

describe('useMarkers', () => {
  it('should initialize with empty markers and addPoint false', () => {
    const { result } = renderHook(() => useMarkers());
    
    expect(result.current.markers).toEqual([]);
    expect(result.current.addPoint).toBe(false);
  });

  it('should toggle addPoint when showToast is called', () => {
    const { result } = renderHook(() => useMarkers());
    
    act(() => {
      result.current.showToast();
    });
    
    expect(result.current.addPoint).toBe(true);
    expect(Toast.show).toHaveBeenCalledWith({
      text1: 'Cliquer sur la map pour ajouter un point d`intérêt',
    });
  });

  it('should allow setting markers', () => {
    const { result } = renderHook(() => useMarkers());
    
    const newMarkers = [
      { id: 1, coordinate: { latitude: 48.5, longitude: 7.5 }, title: 'Test', description: 'Test desc', imageUri: null },
    ];
    
    act(() => {
      result.current.setMarkers(newMarkers);
    });
    
    expect(result.current.markers).toEqual(newMarkers);
  });

  it('should allow setting addPoint directly', () => {
    const { result } = renderHook(() => useMarkers());
    
    act(() => {
      result.current.setAddPoint(true);
    });
    
    expect(result.current.addPoint).toBe(true);
  });
});
