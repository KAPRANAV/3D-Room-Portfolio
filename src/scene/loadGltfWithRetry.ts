import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

let sharedLoader: GLTFLoader | null = null;
function getLoader(): GLTFLoader {
  if (!sharedLoader) {
    sharedLoader = new GLTFLoader();
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('/draco/');
    sharedLoader.setDRACOLoader(dracoLoader);
    sharedLoader.setMeshoptDecoder(MeshoptDecoder);
  }
  return sharedLoader;
}

/**
 * Loads a GLB/GLTF asset with MeshoptDecoder enabled and automatic retry
 * on transient CDN/network failures (e.g. net::ERR_CONNECTION_RESET).
 * Returns a cancel function to stop pending retries and ignore late callbacks.
 */
export function loadGltfWithRetry(
  url: string,
  onLoad: (gltf: GLTF) => void,
  onError?: (err: unknown) => void,
  maxRetries = 4
): () => void {
  const loader = getLoader();
  let cancelled = false;
  let retryTimer: number | null = null;

  const scheduleRetry = (retryIndex: number, err: unknown) => {
    if (cancelled) return;
    if (retryIndex < maxRetries) {
      const delayMs = 500 * Math.pow(2, retryIndex);
      retryTimer = window.setTimeout(() => {
        retryTimer = null;
        attempt(retryIndex + 1);
      }, delayMs);
    } else {
      onError?.(err);
    }
  };

  const attempt = (retryIndex: number) => {
    if (cancelled) return;
    MeshoptDecoder.ready
      .then(() => {
        if (cancelled) return;
        loader.load(
          url,
          (gltf) => {
            if (!cancelled) onLoad(gltf);
          },
          undefined,
          (err) => scheduleRetry(retryIndex, err)
        );
      })
      .catch((err) => scheduleRetry(retryIndex, err));
  };

  attempt(0);

  return () => {
    cancelled = true;
    if (retryTimer !== null) {
      window.clearTimeout(retryTimer);
      retryTimer = null;
    }
  };
}
