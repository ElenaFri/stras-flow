import { renderHook, waitFor, act } from '@testing-library/react-native';
import { useProject } from '../useProject';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage');
jest.mock('expo-location');

describe('useProject', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (Location.requestForegroundPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'granted' });
    (Location.getCurrentPositionAsync as jest.Mock).mockResolvedValue({
      coords: { latitude: 48.5734, longitude: 7.7521 }
    });
  });

  it('should initialize with null project', () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
    
    const { result } = renderHook(() => useProject());
    
    expect(result.current.project).toBeNull();
  });

  it('should load project from AsyncStorage', async () => {
    const mockProject = { id: 1, title: 'Test Event', geometries: [], teams: [] };
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify(mockProject));
    
    const { result } = renderHook(() => useProject());
    
    await waitFor(() => {
      expect(result.current.project).toEqual(mockProject);
    });
  });

  it('should convert date strings to Date objects when loading', async () => {
    const mockProject = { 
      id: 1, 
      title: 'Test Event',
      date: '2026-01-01T00:00:00.000Z',
      startDate: '2026-01-01T00:00:00.000Z',
      endDate: '2026-01-02T00:00:00.000Z',
      geometries: [],
      teams: []
    };
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify(mockProject));
    
    const { result } = renderHook(() => useProject());
    
    await waitFor(() => {
      expect(result.current.project?.date).toBeInstanceOf(Date);
      expect(result.current.project?.startDate).toBeInstanceOf(Date);
      expect(result.current.project?.endDate).toBeInstanceOf(Date);
    });
  });

  it('should handle AsyncStorage errors gracefully', async () => {
    (AsyncStorage.getItem as jest.Mock).mockRejectedValue(new Error('Storage error'));
    
    const { result } = renderHook(() => useProject());
    
    await waitFor(() => {
      expect(result.current.project).toBeNull();
    });
  });

  it('should save project to AsyncStorage when project changes', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
    (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);
    
    const { result } = renderHook(() => useProject());
    
    const mockProject = { id: 1, title: 'New Event', geometries: [], teams: [] };
    
    act(() => {
      result.current.setProject(mockProject);
    });
    
    await waitFor(() => {
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        '@stras_flow_project',
        JSON.stringify(mockProject)
      );
    });
  });

  it('should sync geometries from project', async () => {
    const mockProject = {
      id: 1,
      title: 'Event',
      geometries: [{ id: 1, type: 'zone', data: {}, projectId: 1, points: [] }],
      teams: []
    };
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify(mockProject));
    
    const { result } = renderHook(() => useProject());
    
    await waitFor(() => {
      expect(result.current.geometries).toHaveLength(1);
      expect(result.current.geometries[0].id).toBe(1);
    });
  });

  it('should extract equipments from project teams', async () => {
    const mockProject = {
      id: 1,
      title: 'Event',
      geometries: [],
      teams: [{
        id: 1,
        name: 'Team A',
        eventId: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
        plannings: [{
          id: 1,
          teamId: 1,
          route: null,
          actions: [{
            id: 1,
            planningId: 1,
            equipmentId: 1,
            type: 'install',
            at: new Date(),
            equipment: {
              id: 1,
              name: 'Barrier',
              type: 'barrier',
              installAt: null,
              removeAt: null,
            }
          }]
        }]
      }]
    };
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify(mockProject));
    
    const { result } = renderHook(() => useProject());
    
    await waitFor(() => {
      expect(result.current.equipments).toHaveLength(1);
      expect(result.current.equipments[0].id).toBe(1);
      expect(result.current.equipments[0].name).toBe('Barrier');
    });
  });

  it('should update equipment install date', async () => {
    const mockProject = {
      id: 1,
      title: 'Event',
      geometries: [],
      teams: [{
        id: 1,
        name: 'Team A',
        eventId: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
        plannings: [{
          id: 1,
          teamId: 1,
          route: null,
          actions: [{
            id: 1,
            planningId: 1,
            equipmentId: 1,
            type: 'install',
            at: new Date(),
            equipment: {
              id: 1,
              name: 'Barrier',
              type: 'barrier',
              installAt: null,
              removeAt: null,
            }
          }]
        }]
      }]
    };
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify(mockProject));
    (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);
    
    const { result } = renderHook(() => useProject());
    
    await waitFor(() => {
      expect(result.current.project).not.toBeNull();
    });
    
    act(() => {
      result.current.updateEquipmentAction(1, 'INSTALL');
    });
    
    await waitFor(() => {
      const equipment = result.current.project?.teams?.[0]?.plannings?.[0]?.actions?.[0]?.equipment;
      expect(equipment?.installAt).toBeInstanceOf(Date);
    });
  });

  it('should update equipment remove date', async () => {
    const mockProject = {
      id: 1,
      title: 'Event',
      geometries: [],
      teams: [{
        id: 1,
        name: 'Team A',
        eventId: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
        plannings: [{
          id: 1,
          teamId: 1,
          route: null,
          actions: [{
            id: 1,
            planningId: 1,
            equipmentId: 1,
            type: 'remove',
            at: new Date(),
            equipment: {
              id: 1,
              name: 'Barrier',
              type: 'barrier',
              installAt: new Date(),
              removeAt: null,
            }
          }]
        }]
      }]
    };
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify(mockProject));
    (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);
    
    const { result } = renderHook(() => useProject());
    
    await waitFor(() => {
      expect(result.current.project).not.toBeNull();
    });
    
    act(() => {
      result.current.updateEquipmentAction(1, 'REMOVE');
    });
    
    await waitFor(() => {
      const equipment = result.current.project?.teams?.[0]?.plannings?.[0]?.actions?.[0]?.equipment;
      expect(equipment?.removeAt).toBeInstanceOf(Date);
    });
  });

  it('should request and store location', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
    
    const { result } = renderHook(() => useProject());
    
    await waitFor(() => {
      expect(result.current.location).toEqual({
        latitude: 48.5734,
        longitude: 7.7521
      });
    });
  });

  it('should handle location permission denied', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
    (Location.requestForegroundPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'denied' });
    
    const { result } = renderHook(() => useProject());
    
    await waitFor(() => {
      expect(result.current.location).toBeNull();
    });
  });

  it('should clear geometries when project is null', async () => {
    const mockProject = {
      id: 1,
      title: 'Event',
      geometries: [{ id: 1, type: 'zone', data: {}, projectId: 1, points: [] }],
      teams: []
    };
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify(mockProject));
    
    const { result } = renderHook(() => useProject());
    
    await waitFor(() => {
      expect(result.current.geometries).toHaveLength(1);
    });
    
    act(() => {
      result.current.setProject(null);
    });
    
    await waitFor(() => {
      expect(result.current.geometries).toHaveLength(0);
    });
  });

  it('should clear equipments when project is null', async () => {
    const mockProject = {
      id: 1,
      title: 'Event',
      geometries: [],
      teams: [{
        id: 1,
        name: 'Team A',
        eventId: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
        plannings: [{
          id: 1,
          teamId: 1,
          route: null,
          actions: [{
            id: 1,
            planningId: 1,
            equipmentId: 1,
            type: 'install',
            at: new Date(),
            equipment: {
              id: 1,
              name: 'Barrier',
              type: 'barrier',
              installAt: null,
              removeAt: null,
            }
          }]
        }]
      }]
    };
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify(mockProject));
    
    const { result } = renderHook(() => useProject());
    
    await waitFor(() => {
      expect(result.current.equipments).toHaveLength(1);
    });
    
    act(() => {
      result.current.setProject(null);
    });
    
    await waitFor(() => {
      expect(result.current.equipments).toHaveLength(0);
    });
  });
});
