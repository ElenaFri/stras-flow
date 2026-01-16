import { renderHook, act } from '@testing-library/react-native';
import { useModals } from '../useModals';

describe('useModals', () => {
  it('should initialize all modals as false', () => {
    const { result } = renderHook(() => useModals());
    
    expect(result.current.modalVisible).toBe(false);
    expect(result.current.modalListPointsVisible).toBe(false);
    expect(result.current.connectionModalVisible).toBe(false);
    expect(result.current.editModalVisible).toBe(false);
  });

  it('should allow toggling modalVisible', () => {
    const { result } = renderHook(() => useModals());
    
    act(() => {
      result.current.setModalVisible(true);
    });
    
    expect(result.current.modalVisible).toBe(true);
  });

  it('should allow toggling modalListPointsVisible', () => {
    const { result } = renderHook(() => useModals());
    
    act(() => {
      result.current.setModalListPointsVisible(true);
    });
    
    expect(result.current.modalListPointsVisible).toBe(true);
  });

  it('should allow toggling connectionModalVisible', () => {
    const { result } = renderHook(() => useModals());
    
    act(() => {
      result.current.setConnectionModalVisible(true);
    });
    
    expect(result.current.connectionModalVisible).toBe(true);
  });

  it('should allow toggling editModalVisible', () => {
    const { result } = renderHook(() => useModals());
    
    act(() => {
      result.current.setEditModalVisible(true);
    });
    
    expect(result.current.editModalVisible).toBe(true);
  });

  it('should handle multiple modals being open simultaneously', () => {
    const { result } = renderHook(() => useModals());
    
    act(() => {
      result.current.setModalVisible(true);
      result.current.setEditModalVisible(true);
    });
    
    expect(result.current.modalVisible).toBe(true);
    expect(result.current.editModalVisible).toBe(true);
    expect(result.current.modalListPointsVisible).toBe(false);
    expect(result.current.connectionModalVisible).toBe(false);
  });
});
