type Stop = () => void;

export function createCameraSession() {
  let closed = false;
  let stopStream: Stop | undefined;
  let stopDecoder: Stop | undefined;
  return {
    get closed() { return closed; },
    keepStream(stream: Pick<MediaStream, 'getTracks'>, detach: Stop) {
      const stop = () => {
        stream.getTracks().forEach(track => track.stop());
        detach();
      };
      if (closed) stop();
      else stopStream = stop;
    },
    keepDecoder(stop: Stop) {
      if (closed) stop();
      else stopDecoder = stop;
    },
    close() {
      if (closed) return;
      closed = true;
      try { stopDecoder?.(); } finally { stopStream?.(); }
    },
  };
}

export function cameraError(error: unknown) {
  const name = error instanceof Error ? error.name : '';
  switch (name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Camera access was denied. Allow camera access in your browser settings, then try again.';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'No compatible camera was found. Select another camera or use manual search.';
    case 'NotReadableError':
    case 'AbortError':
      return 'The camera is unavailable or in use. Close other apps using it and try again.';
    default:
      return 'The camera could not start. Try again or return to manual search.';
  }
}
