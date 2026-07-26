import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';

const SCANNER_ELEMENT_ID = 'mq-qr-reader';

/**
 * Live camera QR scanner. Calls onScan(decodedText) once per successful read,
 * then pauses briefly so the same code is not spammed.
 */
export default function QrCameraScanner({ onScan, active = true }) {
  const scannerRef = useRef(null);
  const lastScanRef = useRef({ text: '', at: 0 });
  const [running, setRunning] = useState(false);
  const [starting, setStarting] = useState(false);
  const [cameraError, setCameraError] = useState('');

  const stopScanner = async () => {
    const scanner = scannerRef.current;
    if (!scanner) return;
    try {
      if (scanner.isScanning) {
        await scanner.stop();
      }
      await scanner.clear();
    } catch {
      // ignore teardown races
    } finally {
      scannerRef.current = null;
      setRunning(false);
    }
  };

  const startScanner = async () => {
    setCameraError('');
    setStarting(true);
    try {
      await stopScanner();
      const scanner = new Html5Qrcode(SCANNER_ELEMENT_ID, { verbose: false });
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: 'environment' },
        {
          fps: 8,
          qrbox: { width: 200, height: 200 },
          aspectRatio: 1.333,
        },
        (decodedText) => {
          const now = Date.now();
          // Debounce identical scans for 3 seconds
          if (
            decodedText === lastScanRef.current.text &&
            now - lastScanRef.current.at < 3000
          ) {
            return;
          }
          lastScanRef.current = { text: decodedText, at: now };
          onScan?.(decodedText.trim());
        },
        () => {
          // frame with no QR — ignore
        }
      );
      setRunning(true);
    } catch (err) {
      console.error('Camera scanner failed:', err);
      setCameraError(
        err?.message?.includes('Permission')
          ? 'Camera permission denied. Allow camera access, or enter the token manually.'
          : 'Unable to start camera. Check permissions, or enter the token manually.'
      );
      setRunning(false);
      scannerRef.current = null;
    } finally {
      setStarting(false);
    }
  };

  // Tear down when tab becomes inactive or component unmounts
  useEffect(() => {
    if (!active) {
      stopScanner();
    }
    return () => {
      stopScanner();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  return (
    <div>
      <div
        className={`scanner-container mb-3 position-relative mx-auto rounded border shadow overflow-hidden ${
          running ? 'scanner-container-live' : 'bg-dark border-secondary'
        }`}
      >
        <div id={SCANNER_ELEMENT_ID} className="w-100 h-100" />
        {!running && (
          <>
            <div className="scanner-laser" />
            <div className="scanner-target position-absolute start-50 top-50 translate-middle rounded" />
            <div className="text-white-50 position-absolute start-50 top-50 translate-middle">
              <i className="bi bi-qr-code-scan display-1 opacity-25" />
            </div>
          </>
        )}
      </div>

      <div className="d-flex gap-2 justify-content-center flex-wrap">
        {!running ? (
          <button
            type="button"
            className="btn btn-outline-teal px-4"
            onClick={startScanner}
            disabled={starting || !active}
          >
            <i className="bi bi-camera me-1" />
            {starting ? 'Starting Camera…' : 'Start Camera Scan'}
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-outline-danger px-4"
            onClick={stopScanner}
          >
            <i className="bi bi-camera-video-off me-1" />
            Stop Camera
          </button>
        )}
      </div>

      {running && (
        <p className="small text-teal mt-2 mb-0">
          <span
            className="spinner-grow spinner-grow-sm me-1"
            style={{ width: '0.55rem', height: '0.55rem' }}
            role="status"
          />
          Point the camera at the patient&apos;s token QR code
        </p>
      )}

      {cameraError && (
        <div className="alert alert-warning mt-3 small py-2 mb-0" role="alert">
          <i className="bi bi-exclamation-triangle-fill me-1" />
          {cameraError}
        </div>
      )}
    </div>
  );
}
