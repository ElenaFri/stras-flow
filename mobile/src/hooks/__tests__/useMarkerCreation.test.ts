import { createMarker } from '../useMarkerCreation';
import { MarkersType } from '../useMarkers';
import { EditionFormType } from '../useEditionForm';

describe('createMarker', () => {
  it('should create a new marker with given data', () => {
    const setMarkersMock = jest.fn();
    const resetEditionMock = jest.fn();
    
    const markers: MarkersType = {
      markers: [],
      setMarkers: setMarkersMock,
      addPoint: false,
      setAddPoint: jest.fn(),
      showToast: jest.fn(),
    };
    
    const editions: EditionFormType = {
      markerId: null,
      setMarkerId: jest.fn(),
      title: 'Test Point',
      setTitle: jest.fn(),
      description: 'Test Description',
      setDescription: jest.fn(),
      image: 'data:image/jpeg;base64,test',
      setImage: jest.fn(),
      resetEdition: resetEditionMock,
      openEditModal: jest.fn(),
      saveEdit: jest.fn(),
      deleteMarker: jest.fn(),
    };
    
    const tempCoordinate = { latitude: 48.5, longitude: 7.5 };
    const location = { latitude: 48.5, longitude: 7.5 };
    
    createMarker({ markers, tempCoordinate, editions, location });
    
    expect(setMarkersMock).toHaveBeenCalled();
    expect(resetEditionMock).toHaveBeenCalled();
  });

  it('should not create marker if tempCoordinate is null', () => {
    const setMarkersMock = jest.fn();
    const resetEditionMock = jest.fn();
    
    const markers: MarkersType = {
      markers: [],
      setMarkers: setMarkersMock,
      addPoint: false,
      setAddPoint: jest.fn(),
      showToast: jest.fn(),
    };
    
    const editions: EditionFormType = {
      markerId: null,
      setMarkerId: jest.fn(),
      title: 'Test',
      setTitle: jest.fn(),
      description: 'Desc',
      setDescription: jest.fn(),
      image: null,
      setImage: jest.fn(),
      resetEdition: resetEditionMock,
      openEditModal: jest.fn(),
      saveEdit: jest.fn(),
      deleteMarker: jest.fn(),
    };
    
    const location = { latitude: 48.5, longitude: 7.5 };
    
    createMarker({ markers, tempCoordinate: null, editions, location });
    
    expect(setMarkersMock).not.toHaveBeenCalled();
    expect(resetEditionMock).not.toHaveBeenCalled();
  });

  it('should not create marker if location is null', () => {
    const setMarkersMock = jest.fn();
    const resetEditionMock = jest.fn();
    
    const markers: MarkersType = {
      markers: [],
      setMarkers: setMarkersMock,
      addPoint: false,
      setAddPoint: jest.fn(),
      showToast: jest.fn(),
    };
    
    const editions: EditionFormType = {
      markerId: null,
      setMarkerId: jest.fn(),
      title: 'Test',
      setTitle: jest.fn(),
      description: 'Desc',
      setDescription: jest.fn(),
      image: null,
      setImage: jest.fn(),
      resetEdition: resetEditionMock,
      openEditModal: jest.fn(),
      saveEdit: jest.fn(),
      deleteMarker: jest.fn(),
    };
    
    const tempCoordinate = { latitude: 48.5, longitude: 7.5 };
    
    createMarker({ markers, tempCoordinate, editions, location: null as any });
    
    expect(setMarkersMock).not.toHaveBeenCalled();
    expect(resetEditionMock).not.toHaveBeenCalled();
  });
});
