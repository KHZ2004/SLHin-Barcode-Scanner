import { useLayoutEffect, useRef, useState } from 'react';
import { createSearchParams, Link, useNavigate } from 'react-router-dom';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { BarcodeFormat, DecodeHintType } from '@zxing/library';
import { ArrowLeft, Camera, Flashlight, RefreshCw, ScanBarcode } from 'lucide-react';
import { Notice } from '../components/Feedback';
import { cameraError, createCameraSession } from '../features/scanner/cameraSession';

type Range = { min: number; max: number; step?: number };
type VideoCapabilities = MediaTrackCapabilities & { focusMode?: string[]; zoom?: Range; torch?: boolean };
type VideoSettings = MediaTrackSettings & { zoom?: number };
type CameraControl = { focusMode?: string; torch?: boolean; zoom?: number };
const formats = [
  BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E,
  BarcodeFormat.CODE_128, BarcodeFormat.CODE_39, BarcodeFormat.ITF,
];

export default function ScannerPage() {
  const navigate = useNavigate();
  const video = useRef<HTMLVideoElement>(null);
  const track = useRef<MediaStreamTrack | null>(null);
  const [device, setDevice] = useState('');
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [attempt, setAttempt] = useState(0);
  const [paused, setPaused] = useState(() => document.hidden);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [hint, setHint] = useState(false);
  const [settingsError, setSettingsError] = useState('');
  const [torch, setTorch] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [capabilities, setCapabilities] = useState<VideoCapabilities>({});

  useLayoutEffect(() => {
    setReady(false);
    setError('');
    setSettingsError('');
    setTorch(false);
    setHint(false);
    setCapabilities({});
    if (paused) return;
    if (!window.isSecureContext) {
      setError('Camera access requires trusted HTTPS. You can also use localhost on this device.');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('This browser does not support camera access.');
      return;
    }
    const element = video.current;
    if (!element) return;

    const session = createCameraSession();
    let reminder: number | undefined;
    async function start(preview: HTMLVideoElement) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { ...(device ? { deviceId: { exact: device } } : { facingMode: { ideal: 'environment' } }),
            width: { ideal: 1280 }, height: { ideal: 720 } },
        });
        session.keepStream(stream, () => { if (preview.srcObject === stream) preview.srcObject = null; });
        if (session.closed) return;
        const currentTrack = stream.getVideoTracks()[0];
        if (!currentTrack) throw new DOMException('No video track', 'NotFoundError');
        track.current = currentTrack;
        currentTrack.addEventListener('ended', () => {
          if (session.closed) return;
          session.close();
          setReady(false);
          setError('The camera disconnected. Reconnect it and try again.');
        }, { once: true });
        const available = (currentTrack.getCapabilities?.() ?? {}) as VideoCapabilities;
        setCapabilities(available);
        setZoom((currentTrack.getSettings() as VideoSettings).zoom ?? available.zoom?.min ?? 1);
        if (available.focusMode?.includes('continuous')) {
          void currentTrack.applyConstraints({ advanced: [{ focusMode: 'continuous' } as MediaTrackConstraintSet] }).catch(() => {});
        }
        preview.srcObject = stream;
        await preview.play();
        if (session.closed) return;
        setReady(true);
        reminder = window.setTimeout(() => setHint(true), 9_000);
        void navigator.mediaDevices.enumerateDevices().then(list => {
          if (!session.closed) setDevices(list.filter(item => item.kind === 'videoinput'));
        }).catch(() => {});

        const reader = new BrowserMultiFormatReader(new Map<DecodeHintType, unknown>([
          [DecodeHintType.POSSIBLE_FORMATS, formats],
          [DecodeHintType.TRY_HARDER, true],
        ]), { delayBetweenScanAttempts: 120 });
        const controls = reader.scan(preview, (result, _error, scanner) => {
          if (!result || session.closed) return;
          const barcode = result.getText();
          if (!barcode) return;
          session.keepDecoder(() => scanner.stop());
          session.close();
          navigator.vibrate?.(65);
          navigate({ pathname: '/', search: '?' + createSearchParams({ barcode }).toString() }, { replace: true });
        });
        if (!session.closed) session.keepDecoder(() => controls.stop());
      } catch (failure) {
        if (!session.closed) {
          session.close();
          setReady(false);
          setError(cameraError(failure));
        }
      }
    }
    function pause() {
      session.close();
      setPaused(true);
    }
    function pauseHidden() {
      if (document.hidden) pause();
    }
    document.addEventListener('visibilitychange', pauseHidden);
    window.addEventListener('pagehide', pause);
    const startup = window.setTimeout(() => {
      if (!session.closed) void start(element);
    }, 0);
    return () => {
      document.removeEventListener('visibilitychange', pauseHidden);
      window.removeEventListener('pagehide', pause);
      window.clearTimeout(startup);
      session.close();
      track.current = null;
      window.clearTimeout(reminder);
    };
  }, [attempt, device, navigate, paused]);

  async function apply(control: CameraControl) {
    const current = track.current;
    if (!current) return;
    try {
      await current.applyConstraints({ advanced: [control as MediaTrackConstraintSet] });
      if (track.current !== current) return;
      setSettingsError('');
      if (control.torch !== undefined) setTorch(control.torch);
      if (control.zoom !== undefined) setZoom(control.zoom);
    } catch {
      if (track.current === current) setSettingsError('This camera did not accept the requested setting.');
    }
  }

  return <div className="narrow scanner">
    <Link className="back-link" to="/"><ArrowLeft size={17} /> Manual search</Link>
    <div className="page-heading"><div><h1>Barcode Scanner</h1><p>Align the barcode inside the frame.</p></div></div>
    <section className="card scanner-card" aria-label="Camera scanner">
      <div className="preview">
        <video ref={video} playsInline muted autoPlay aria-label="Live camera preview" />
        {ready && !paused ? <div className="scan-target" aria-hidden="true"><span /></div> :
          <div className="camera-state" role="status"><Camera size={32} />{paused ? 'Camera paused' : error ? 'Camera unavailable' : 'Starting camera…'}</div>}
      </div>
      {error && <Notice>{error}</Notice>}
      {hint && ready && <Notice warning={false}>No barcode detected yet. Hold steady and try moving closer or improving the light.</Notice>}
      {settingsError && <Notice>{settingsError}</Notice>}
      <div className="camera-controls">
        {devices.length > 1 && <label>Camera <select value={device} onChange={event => setDevice(event.target.value)}>
          <option value="">Auto (rear preferred)</option>
          {devices.map((item, index) => <option key={item.deviceId} value={item.deviceId}>{item.label || 'Camera ' + (index + 1)}</option>)}
        </select></label>}
        {ready && capabilities.torch && <button className="btn secondary" aria-pressed={torch} onClick={() => void apply({ torch: !torch })}><Flashlight size={17} /> Torch</button>}
        {ready && capabilities.zoom && <label>Zoom
          <input type="range" min={capabilities.zoom.min} max={capabilities.zoom.max}
            step={capabilities.zoom.step || 'any'} value={zoom} onChange={event => void apply({ zoom: Number(event.target.value) })} />
        </label>}
        {ready && <button className="btn secondary" onClick={() => setPaused(true)}>Pause camera</button>}
        {paused && <button className="btn primary" onClick={() => setPaused(false)}><ScanBarcode size={17} /> Resume scanning</button>}
        {error && !paused && <button className="btn secondary" onClick={() => setAttempt(count => count + 1)}><RefreshCw size={16} /> Try again</button>}
      </div>
    </section>
  </div>;
}
