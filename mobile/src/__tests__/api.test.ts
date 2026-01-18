import { getOneProject, getEventForMobile } from '../api';

global.fetch = jest.fn();

describe('API Functions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getOneProject', () => {
    it('should fetch and return project data', async () => {
      const mockData = { id: 1, name: 'Test Project' };
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockData,
      });

      const result = await getOneProject('http://localhost:3001/api/events/1');
      
      expect(result).toEqual(mockData);
      expect(global.fetch).toHaveBeenCalledWith('http://localhost:3001/api/events/1');
    });

    it('should throw error on failed fetch', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        text: async () => 'Error message',
      });

      await expect(getOneProject('http://localhost:3001/api/events/1'))
        .rejects.toThrow();
    });

    it('should handle network errors', async () => {
      (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

      await expect(getOneProject('http://localhost:3001/api/events/1'))
        .rejects.toThrow('Network error');
    });
  });

  describe('getEventForMobile', () => {
    it('should transform event to Project format', async () => {
      const mockEvent = {
        id: 1,
        title: 'Test Event',
        startDate: '2026-01-01',
        endDate: '2026-01-02',
        description: 'Test description',
        geometries: [],
        teams: [],
      };
      
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEvent,
      });

      const result = await getEventForMobile('http://localhost:3001/api/events/1');
      
      expect(result.id).toBe(1);
      expect(result.title).toBe('Test Event');
      expect(result.geometries).toEqual([]);
    });

    it('should parse string coordinates in geometries', async () => {
      const mockEvent = {
        id: 1,
        title: 'Test Event',
        startDate: '2026-01-01',
        endDate: '2026-01-02',
        description: 'Test description',
        geometries: [
          {
            id: 1,
            type: 'zone',
            coordinates: '{"type":"Polygon","coordinates":[[[7.75,48.58],[7.76,48.58],[7.76,48.59],[7.75,48.58]]]}',
          }
        ],
        teams: [],
      };
      
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEvent,
      });

      const result = await getEventForMobile('http://localhost:3001/api/events/1');
      
      expect(result.geometries).toHaveLength(1);
      expect(result.geometries[0].data.type).toBe('Polygon');
      expect(result.geometries[0].data.coordinates).toBeDefined();
    });

    it('should handle object coordinates in geometries', async () => {
      const mockEvent = {
        id: 1,
        title: 'Test Event',
        startDate: '2026-01-01',
        endDate: '2026-01-02',
        description: 'Test description',
        geometries: [
          {
            id: 2,
            type: 'parcours',
            coordinates: {
              type: 'LineString',
              coordinates: [[7.75, 48.58], [7.76, 48.59]]
            },
          }
        ],
        teams: [],
      };
      
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEvent,
      });

      const result = await getEventForMobile('http://localhost:3001/api/events/1');
      
      expect(result.geometries).toHaveLength(1);
      expect(result.geometries[0].data.type).toBe('LineString');
    });

    it('should map teams with plannings and actions', async () => {
      const mockEvent = {
        id: 1,
        title: 'Test Event',
        startDate: '2026-01-01',
        endDate: '2026-01-02',
        description: 'Test description',
        geometries: [],
        teams: [
          {
            id: 1,
            name: 'Team A',
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
            plannings: [
              {
                id: 1,
                teamId: 1,
                route: null,
                actions: [
                  {
                    id: 1,
                    planningId: 1,
                    equipmentId: 1,
                    type: 'install',
                    at: '2026-01-01T10:00:00.000Z',
                    equipment: {
                      id: 1,
                      name: 'Barrier',
                      type: 'barrier',
                      installAt: '2026-01-01T10:00:00.000Z',
                      removeAt: null,
                    }
                  }
                ]
              }
            ]
          }
        ],
      };
      
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEvent,
      });

      const result = await getEventForMobile('http://localhost:3001/api/events/1');
      
      expect(result.teams).toHaveLength(1);
      expect(result.teams[0].name).toBe('Team A');
      expect(result.teams[0].plannings).toHaveLength(1);
      expect(result.teams[0].plannings[0].actions).toHaveLength(1);
      expect(result.teams[0].plannings[0].actions[0].type).toBe('install');
      expect(result.teams[0].plannings[0].actions[0].equipment).toBeDefined();
    });

    it('should throw error with status code on failed fetch', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 404,
        text: async () => 'Not found',
      });

      await expect(getEventForMobile('http://localhost:3001/api/events/1'))
        .rejects.toThrow('Impossible de télécharger l\'événement (404): Not found');
    });

    it('should handle network errors', async () => {
      (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

      await expect(getEventForMobile('http://localhost:3001/api/events/1'))
        .rejects.toThrow('Network error');
    });
  });
});
