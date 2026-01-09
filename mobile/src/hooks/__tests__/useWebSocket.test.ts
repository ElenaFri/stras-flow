import { renderHook, waitFor } from '@testing-library/react-native';
import { useWebSocket } from '../useWebSocket';

// Mock WebSocket
class MockWebSocket {
  url: string;
  onopen: (() => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: ((error: any) => void) | null = null;
  onmessage: ((event: any) => void) | null = null;
  readyState: number = 0;

  constructor(url: string) {
    this.url = url;
    // Simuler une connexion immédiate
    setTimeout(() => {
      this.readyState = 1;
      if (this.onopen) this.onopen();
    }, 0);
  }

  send(data: string) {
    // Mock send
  }

  close() {
    this.readyState = 3;
    if (this.onclose) this.onclose();
  }
}

global.WebSocket = MockWebSocket as any;

describe('useWebSocket', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should initialize with disconnected state', () => {
    const { result } = renderHook(() => useWebSocket('ws://localhost:8081'));
    
    expect(result.current.connected).toBe(false);
  });

  it('should connect to WebSocket server', async () => {
    const { result } = renderHook(() => useWebSocket('ws://localhost:8081'));
    
    await waitFor(() => expect(result.current.connected).toBe(true));
  });

  it('should include token in URL when provided', async () => {
    const { result } = renderHook(() => 
      useWebSocket('ws://localhost:8081', 'test-token')
    );
    
    await waitFor(() => expect(result.current.connected).toBe(true));
    expect(result.current.wsRef.current?.url).toContain('token=test-token');
  });

  it('should provide send function', () => {
    const { result } = renderHook(() => useWebSocket('ws://localhost:8081'));
    
    expect(typeof result.current.send).toBe('function');
  });

  it('should disconnect on unmount', async () => {
    const { result, unmount } = renderHook(() => 
      useWebSocket('ws://localhost:8081')
    );
    
    await waitFor(() => expect(result.current.connected).toBe(true));
    
    const closeSpy = jest.spyOn(result.current.wsRef.current!, 'close');
    unmount();
    
    expect(closeSpy).toHaveBeenCalled();
  });
});
