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

    it('should throw error on failed fetch', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        text: async () => 'Error message',
      });

      await expect(getEventForMobile('http://localhost:3001/api/events/1'))
        .rejects.toThrow();
    });

    it('should handle network errors', async () => {
      (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

      await expect(getEventForMobile('http://localhost:3001/api/events/1'))
        .rejects.toThrow('Network error');
    });
  });
});
