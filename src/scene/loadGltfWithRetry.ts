import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

/**
 * Loads a GLB/GLTF asset with MeshoptDecoder enabled and automatic retry
 * on transient CDN/network failures (e.g. net::ERR_CONNECTION_RESET).
 */
export function loadGltfWithRetry(
  url: string,
  onLoad: (gltf: GLTF) => void,
  onError?: (err: unknown) => void,
  maxRetries = 4
): void {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);

  const attempt = (retryIndex: number) => {
    MeshoptDecoder.ready
      .then(() => {
        loader.load(
          url,
          onLoad,
          undefined,
          (err) => {
            if (retryIndex < maxRetries) {
              const delayMs = 500 * Math.pow(2, retryIndex);
              window.setTimeout(() => attempt(retryIndex + 1), delayMs);
            } else {
              onError?.(err);
            }
          }
        );
      })
      .catch((err) => {
        if (retryIndex < maxRetries) {
          const delayMs = 500 * Math.pow(2, retryIndex);
          window.setTimeout(() => attempt(retryIndex + 1), delayMs);
        } else {
          onError?.(err);
        }
      });
  };

  attempt(0);
}
