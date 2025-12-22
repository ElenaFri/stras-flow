import '@testing-library/jest-dom';
import { expect, afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// Cleanup après chaque test
afterEach(() => {
  cleanup();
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
