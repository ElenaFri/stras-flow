import { renderHook, act } from '@testing-library/react-native';
import { useImage } from '../useImage';
import * as ImagePicker from 'expo-image-picker';

describe('useImage', () => {
  let setImageMock: jest.Mock;

  beforeEach(() => {
    setImageMock = jest.fn();
    jest.clearAllMocks();
  });

  it('should pick image from library successfully', async () => {
    const mockBase64 = 'mockbase64data';
    (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValue({
      canceled: false,
      assets: [{ base64: mockBase64 }],
    });

    const { result } = renderHook(() => useImage(setImageMock));

    await act(async () => {
      await result.current.pickImage();
    });

    expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalledWith({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
      base64: true,
    });
    expect(setImageMock).toHaveBeenCalledWith(`data:image/jpeg;base64,${mockBase64}`);
  });

  it('should not set image if image picking is canceled', async () => {
    (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValue({
      canceled: true,
      assets: [],
    });

    const { result } = renderHook(() => useImage(setImageMock));

    await act(async () => {
      await result.current.pickImage();
    });

    expect(setImageMock).not.toHaveBeenCalled();
  });

  it('should take photo with camera successfully', async () => {
    const mockBase64 = 'camerabase64data';
    (ImagePicker.requestCameraPermissionsAsync as jest.Mock).mockResolvedValue({
      status: 'granted',
    });
    (ImagePicker.launchCameraAsync as jest.Mock).mockResolvedValue({
      canceled: false,
      assets: [{ base64: mockBase64 }],
    });

    const { result } = renderHook(() => useImage(setImageMock));

    await act(async () => {
      await result.current.takePhoto();
    });

    expect(ImagePicker.requestCameraPermissionsAsync).toHaveBeenCalled();
    expect(ImagePicker.launchCameraAsync).toHaveBeenCalledWith({
      quality: 0.7,
      base64: true,
    });
    expect(setImageMock).toHaveBeenCalledWith(`data:image/jpeg;base64,${mockBase64}`);
  });

  it('should handle camera permission denied', async () => {
    const alertSpy = jest.spyOn(global, 'alert').mockImplementation(() => {});
    (ImagePicker.requestCameraPermissionsAsync as jest.Mock).mockResolvedValue({
      status: 'denied',
    });

    const { result } = renderHook(() => useImage(setImageMock));

    await act(async () => {
      await result.current.takePhoto();
    });

    expect(alertSpy).toHaveBeenCalledWith('Permission caméra refusée !');
    expect(ImagePicker.launchCameraAsync).not.toHaveBeenCalled();
    expect(setImageMock).not.toHaveBeenCalled();

    alertSpy.mockRestore();
  });

  it('should not set image if camera capture is canceled', async () => {
    (ImagePicker.requestCameraPermissionsAsync as jest.Mock).mockResolvedValue({
      status: 'granted',
    });
    (ImagePicker.launchCameraAsync as jest.Mock).mockResolvedValue({
      canceled: true,
      assets: [],
    });

    const { result } = renderHook(() => useImage(setImageMock));

    await act(async () => {
      await result.current.takePhoto();
    });

    expect(setImageMock).not.toHaveBeenCalled();
  });
});
