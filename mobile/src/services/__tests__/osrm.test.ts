import { fetchRoute } from '../osrm';

global.fetch = jest.fn();

describe('OSRM Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('fetchRoute', () => {
    it('should return empty array for less than 2 points', async () => {
      const result = await fetchRoute([{ latitude: 48.5, longitude: 7.7 }]);
      expect(result).toEqual([]);
    });

    it('should fetch route from OSRM API', async () => {
      const mockResponse = {
        routes: [{
          geometry: {
            coordinates: [
              [7.7, 48.5],
              [7.75, 48.55],
              [7.8, 48.6]
            ]
          }
        }]
      };

      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const points = [
        { latitude: 48.5, longitude: 7.7 },
        { latitude: 48.6, longitude: 7.8 }
      ];

      const result = await fetchRoute(points);

      expect(result).toHaveLength(3);
      expect(result[0]).toEqual({ latitude: 48.5, longitude: 7.7 });
      expect(result[2]).toEqual({ latitude: 48.6, longitude: 7.8 });
    });

    it('should handle API errors gracefully', async () => {
      (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

      const points = [
        { latitude: 48.5, longitude: 7.7 },
        { latitude: 48.6, longitude: 7.8 }
      ];

      const result = await fetchRoute(points);

      expect(result).toEqual([]);
    });

    it('should return empty array when no routes in response', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ routes: [] }),
      });

      const points = [
        { latitude: 48.5, longitude: 7.7 },
        { latitude: 48.6, longitude: 7.8 }
      ];

      const result = await fetchRoute(points);

      expect(result).toEqual([]);
    });

    it('should build correct OSRM URL', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ routes: [] }),
      });

      const points = [
        { latitude: 48.5, longitude: 7.7 },
        { latitude: 48.6, longitude: 7.8 }
      ];

      await fetchRoute(points);

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('7.7,48.5;7.8,48.6'),
        expect.any(Object)
      );
    });

    it('should handle response with no geometry', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ routes: [{}] }),
      });

      const points = [
        { latitude: 48.5, longitude: 7.7 },
        { latitude: 48.6, longitude: 7.8 }
      ];

      const result = await fetchRoute(points);
      expect(result).toEqual([]);
    });
  });
});
