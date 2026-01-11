import { renderHook, act } from '@testing-library/react-native';
import { useEdition } from '../useEditionForm';
import { Alert } from 'react-native';
import Toast from 'react-native-toast-message';

describe('useEdition', () => {
  const mockMarkers = [
    { id: 1, coordinate: { latitude: 48.5, longitude: 7.5 }, title: 'Marker 1', description: 'Desc 1', imageUri: null },
    { id: 2, coordinate: { latitude: 48.6, longitude: 7.6 }, title: 'Marker 2', description: 'Desc 2', imageUri: 'image2.jpg' },
  ];

  const mockModals = {
    modalVisible: false,
    setModalVisible: jest.fn(),
    modalListPointsVisible: false,
    setModalListPointsVisible: jest.fn(),
    connectionModalVisible: false,
    setConnectionModalVisible: jest.fn(),
    editModalVisible: false,
    setEditModalVisible: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should initialize with empty values', () => {
    const setMarkersMock = jest.fn();
    const { result } = renderHook(() => useEdition({ markers: mockMarkers, setMarkers: setMarkersMock, modals: mockModals }));
    
    expect(result.current.markerId).toBeNull();
    expect(result.current.title).toBe('');
    expect(result.current.description).toBe('');
    expect(result.current.image).toBeNull();
  });

  it('should open edit modal with marker data', () => {
    const setMarkersMock = jest.fn();
    const { result } = renderHook(() => useEdition({ markers: mockMarkers, setMarkers: setMarkersMock, modals: mockModals }));
    
    act(() => {
      result.current.openEditModal(2);
    });
    
    expect(result.current.markerId).toBe(2);
    expect(result.current.title).toBe('Marker 2');
    expect(result.current.description).toBe('Desc 2');
    expect(result.current.image).toBe('image2.jpg');
    expect(mockModals.setEditModalVisible).toHaveBeenCalledWith(true);
  });

  it('should not open edit modal if marker not found', () => {
    const setMarkersMock = jest.fn();
    const { result } = renderHook(() => useEdition({ markers: mockMarkers, setMarkers: setMarkersMock, modals: mockModals }));
    
    act(() => {
      result.current.openEditModal(999);
    });
    
    expect(result.current.markerId).toBeNull();
    expect(mockModals.setEditModalVisible).not.toHaveBeenCalled();
  });

  it('should save edit and update marker', () => {
    const setMarkersMock = jest.fn();
    const { result } = renderHook(() => useEdition({ markers: mockMarkers, setMarkers: setMarkersMock, modals: mockModals }));
    
    act(() => {
      result.current.openEditModal(1);
    });
    
    act(() => {
      result.current.setTitle('Updated Title');
      result.current.setDescription('Updated Desc');
      result.current.setImage('newimage.jpg');
    });
    
    act(() => {
      result.current.saveEdit();
    });
    
    expect(setMarkersMock).toHaveBeenCalled();
    expect(mockModals.setEditModalVisible).toHaveBeenCalledWith(false);
    expect(result.current.markerId).toBeNull();
    expect(result.current.title).toBe('');
    expect(result.current.description).toBe('');
    expect(result.current.image).toBeNull();
    expect(Toast.show).toHaveBeenCalledWith({
      text1: '✅ Point modifié avec succès !',
    });
  });

  it('should not save edit if no markerId', () => {
    const setMarkersMock = jest.fn();
    const { result } = renderHook(() => useEdition({ markers: mockMarkers, setMarkers: setMarkersMock, modals: mockModals }));
    
    act(() => {
      result.current.saveEdit();
    });
    
    expect(setMarkersMock).not.toHaveBeenCalled();
  });

  it('should show delete confirmation alert', () => {
    const setMarkersMock = jest.fn();
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const { result } = renderHook(() => useEdition({ markers: mockMarkers, setMarkers: setMarkersMock, modals: mockModals }));
    
    act(() => {
      result.current.deleteMarker(1);
    });
    
    expect(alertSpy).toHaveBeenCalledWith(
      'Supprimer le point',
      'Êtes-vous sûr de vouloir supprimer ce point ?',
      expect.any(Array)
    );
    
    alertSpy.mockRestore();
  });

  it('should delete marker when confirmed', () => {
    const setMarkersMock = jest.fn();
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((title, message, buttons) => {
      if (buttons && buttons[1] && buttons[1].onPress) {
        buttons[1].onPress();
      }
    });
    
    const { result } = renderHook(() => useEdition({ markers: mockMarkers, setMarkers: setMarkersMock, modals: mockModals }));
    
    act(() => {
      result.current.deleteMarker(1);
    });
    
    expect(setMarkersMock).toHaveBeenCalled();
    expect(Toast.show).toHaveBeenCalledWith({
      text1: '🗑️ Point supprimé',
    });
    
    alertSpy.mockRestore();
  });

  it('should reset edition form', () => {
    const setMarkersMock = jest.fn();
    const { result } = renderHook(() => useEdition({ markers: mockMarkers, setMarkers: setMarkersMock, modals: mockModals }));
    
    act(() => {
      result.current.setMarkerId(1);
      result.current.setTitle('Test');
      result.current.setDescription('Test Desc');
      result.current.setImage('test.jpg');
    });
    
    act(() => {
      result.current.resetEdition();
    });
    
    expect(result.current.markerId).toBeNull();
    expect(result.current.title).toBe('');
    expect(result.current.description).toBe('');
    expect(result.current.image).toBeNull();
    expect(mockModals.setModalVisible).toHaveBeenCalledWith(false);
  });
});
