import { describe, expect, it, vi } from 'vitest';
import { cameraError, createCameraSession } from '../src/features/scanner/cameraSession';

describe('camera cleanup', () => {
  it('stops the decoder, all tracks and the preview once', () => {
    const stop = vi.fn();
    const detach = vi.fn();
    const stopDecoder = vi.fn();
    const session = createCameraSession();
    session.keepStream({ getTracks: () => [{ stop }, { stop }] as unknown as MediaStreamTrack[] }, detach);
    session.keepDecoder(stopDecoder);
    session.close();
    session.close();
    expect(stop).toHaveBeenCalledTimes(2);
    expect(detach).toHaveBeenCalledTimes(1);
    expect(stopDecoder).toHaveBeenCalledTimes(1);
    expect(session.closed).toBe(true);
  });

  it('releases resources that arrive after navigation or unmount', () => {
    const stop = vi.fn();
    const detach = vi.fn();
    const stopDecoder = vi.fn();
    const session = createCameraSession();
    session.close();
    session.keepStream({ getTracks: () => [{ stop }] as unknown as MediaStreamTrack[] }, detach);
    session.keepDecoder(stopDecoder);
    expect(stop).toHaveBeenCalledOnce();
    expect(detach).toHaveBeenCalledOnce();
    expect(stopDecoder).toHaveBeenCalledOnce();
  });

  it('gives actionable messages for denied access and camera contention', () => {
    expect(cameraError(new DOMException('', 'NotAllowedError'))).toContain('denied');
    expect(cameraError(new DOMException('', 'NotReadableError'))).toContain('in use');
    expect(cameraError(new DOMException('', 'NotFoundError'))).toContain('No compatible camera');
  });
});
