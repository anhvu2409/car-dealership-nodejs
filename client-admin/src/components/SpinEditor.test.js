import { fireEvent, render, screen, waitFor, cleanup } from '@testing-library/react';
import SpinEditor from './SpinEditor';

test('rejects incomplete uploads and saves compressed images in numeric order', async () => {
  const original = { make: window.createImageBitmap, url: URL.createObjectURL, revoke: URL.revokeObjectURL };
  const send = jest.fn().mockResolvedValue(true);
  window.createImageBitmap = jest.fn(async (file) => ({
    width: 600, height: 400, close: jest.fn(), name: file.name,
  }));
  URL.createObjectURL = jest.fn(() => 'blob:preview');
  URL.revokeObjectURL = jest.fn();
  const drawImage = jest.fn();
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage, fillRect: jest.fn() });
  jest.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(() =>
    'data:image/jpeg;base64,' + drawImage.mock.calls.at(-1)[0].name);
  try {
    render(<SpinEditor car={{ _id: 'car', name: 'Demo' }} cars={{ send }} />);
    const input = screen.getByLabelText(/Chọn 8/);
    const files = [10, 2, 5, 7, 4, 6, 3, 1].map((i) => new File(['x'], i + '.jpg', { type: 'image/jpeg' }));
    fireEvent.change(input, { target: { files: files.slice(1) } });
    expect(screen.getByText('Lưu ảnh 360°')).toBeDisabled();
    fireEvent.change(input, { target: { files } });
    expect(screen.getByText(/1\/8 1.jpg/)).toBeInTheDocument();
    fireEvent.click(screen.getByText('Lưu ảnh 360°'));
    await waitFor(() => expect(send).toHaveBeenCalledWith('spin/car',
      { frames: ['1.jpg', '2.jpg', '3.jpg', '4.jpg', '5.jpg', '6.jpg', '7.jpg', '10.jpg'] }, 'put'));
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview');
  } finally {
    cleanup();
    window.createImageBitmap = original.make;
    URL.createObjectURL = original.url;
    URL.revokeObjectURL = original.revoke;
    jest.restoreAllMocks();
  }
});
