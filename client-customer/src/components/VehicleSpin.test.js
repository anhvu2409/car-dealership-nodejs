import { act, fireEvent, render, screen } from '@testing-library/react';
import VehicleSpin, { spinSources } from './VehicleSpin';
import sources from './spinSources.json';

const sample = { name: 'Mazda CX-5', sample: true };
const car = { ...sample, spinFrames: Array.from({ length: 8 }, (_, i) => String(i)) };

test('only demo models may use manufacturer frames and uploaded photos take priority', () => {
  expect(spinSources(sample)).toHaveLength(24);
  expect(spinSources({ ...sample, condition: 'used' })).toEqual([]);
  expect(spinSources({ name: sample.name })).toEqual([]);
  expect(spinSources(car)[0]).toBe('/api/customer/gallery/0');
  for (const urls of Object.values(sources)) {
    expect(urls.length).toBeGreaterThanOrEqual(8);
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls.every((url) => /^https:\/\/(mazdamotors\.vn|cdn\.honda\.com\.vn)\//.test(url))).toBe(true);
  }
});

test('viewer loads on demand, loops, pauses on manual input and returns to gallery', () => {
  jest.useFakeTimers();
  const images = [];
  jest.spyOn(window, 'Image').mockImplementation(() => {
    const image = { naturalWidth: 600, naturalHeight: 300, removeAttribute: jest.fn() };
    images.push(image);
    return image;
  });
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage: jest.fn() });
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.dispatchEvent(new Event('close')); };
  try {
    render(<VehicleSpin car={car} />);
    expect(images).toHaveLength(0);
    fireEvent.click(screen.getByText('Xem 360°'));
    expect(images).toHaveLength(3);
    act(() => { for (const img of images) img.onload(); });
    const slider = screen.getByRole('slider');
    act(() => { jest.advanceTimersByTime(675); });
    expect(slider.value).toBe('1');
    fireEvent.click(screen.getByLabelText('Góc trước'));
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'ArrowLeft' });
    act(() => { jest.advanceTimersByTime(675); });
    expect(slider.value).toBe('7');
    fireEvent.click(screen.getByLabelText('Góc sau'));
    expect(slider.value).toBe('0');
    fireEvent.click(screen.getByLabelText('Đóng'));
    expect(screen.queryByRole('dialog')).toBeNull();
  } finally {
    jest.restoreAllMocks();
    jest.useRealTimers();
  }
});
