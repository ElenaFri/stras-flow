import '@testing-library/jest-dom';
import { expect, afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

// Cleanup après chaque test
afterEach(() => {
  cleanup();
});

// Mock de leaflet pour vitest
vi.mock("leaflet", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    map: vi.fn(() => ({
      setView: vi.fn().mockReturnThis(),
      addLayer: vi.fn().mockReturnThis(),
      removeLayer: vi.fn().mockReturnThis(),
      on: vi.fn().mockReturnThis(),
      off: vi.fn().mockReturnThis(),
      eachLayer: vi.fn(),
      getZoom: vi.fn(() => 15),
      getBounds: vi.fn(() => ({ contains: vi.fn(() => false) })),
      invalidateSize: vi.fn(),
      remove: vi.fn(),
    })),
    latLngBounds: vi.fn(() => ({
      extend: vi.fn().mockReturnThis(),
      isValid: vi.fn(() => true),
    })),
    marker: vi.fn(() => ({
      addTo: vi.fn().mockReturnThis(),
      bindPopup: vi.fn().mockReturnThis(),
      bindTooltip: vi.fn().mockReturnThis(),
      on: vi.fn().mockReturnThis(),
      off: vi.fn().mockReturnThis(),
      setLatLng: vi.fn().mockReturnThis(),
      getLatLng: vi.fn(() => ({ lat: 0, lng: 0 })),
    })),
    divIcon: vi.fn(() => ({})),
    tileLayer: vi.fn(() => ({
      addTo: vi.fn().mockReturnThis(),
    })),
    polyline: vi.fn(() => ({
      addTo: vi.fn().mockReturnThis(),
      on: vi.fn().mockReturnThis(),
      off: vi.fn().mockReturnThis(),
    })),
    control: {
      zoom: vi.fn(() => ({
        addTo: vi.fn(),
      })),
    },
  };
});

// Mock de Leaflet pour les tests (pas de rendu réel de carte)
global.L = {
  map: () => ({
    setView: () => ({}),
    on: () => ({}),
    off: () => ({}),
    remove: () => ({}),
  }),
  tileLayer: () => ({
    addTo: () => ({}),
  }),
  marker: () => ({
    addTo: () => ({}),
    bindPopup: () => ({}),
    on: () => ({}),
  }),
  divIcon: () => ({}),
  Icon: class {},
  latLngBounds: () => ({
    extend: () => ({}),
    isValid: () => true,
  }),
  control: {
    zoom: () => ({
      addTo: () => ({}),
    }),
  },
  layerGroup: () => ({
    addTo: () => ({}),
    clearLayers: () => ({}),
  }),
  geoJSON: () => ({
    addTo: () => ({}),
  }),
  DomEvent: {
    disableClickPropagation: () => {},
    disableScrollPropagation: () => {},
    stopPropagation: () => {},
  },
} as any;

// Mock de fetch pour les tests
global.fetch = async (url: string | URL | Request) => {
  return {
    ok: true,
    status: 200,
    json: async () => ({}),
    text: async () => '',
    body: null,
    headers: new Headers(),
  } as Response;
};

// Mock IntersectionObserver pour jsdom
global.IntersectionObserver = class IntersectionObserver {
  constructor() {}
  disconnect() {}
  observe() {}
  takeRecords() {
    return [];
  }
  unobserve() {}
} as any;
