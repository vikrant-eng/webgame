import * as THREE from 'three';

type GLTF = {
  scene: THREE.Group;
};

export class AssetLoader {
  private gltfLoader: { load: (url: string, onLoad: (gltf: GLTF) => void, onProgress?: () => void, onError?: (error: unknown) => void) => void } | null = null;
  private cache = new Map<string, Promise<GLTF>>();

  private async ensureLoader() {
    if (this.gltfLoader) {
      return this.gltfLoader;
    }
    const [{ GLTFLoader }, { DRACOLoader }] = await Promise.all([
      import('three/examples/jsm/loaders/GLTFLoader.js'),
      import('three/examples/jsm/loaders/DRACOLoader.js'),
    ]);
    const loader = new GLTFLoader();
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/v1/decoders/');
    loader.setDRACOLoader(dracoLoader);
    this.gltfLoader = loader;
    return loader;
  }

  loadGLTF(key: string, url: string): Promise<GLTF> {
    if (!this.cache.has(key)) {
      this.cache.set(
        key,
        new Promise(async (resolve, reject) => {
          const loader = await this.ensureLoader();
          loader.load(url, resolve, undefined, reject);
        }),
      );
    }
    return this.cache.get(key)!;
  }

  async instantiate(key: string, url: string): Promise<THREE.Group> {
    const gltf = await this.loadGLTF(key, url);
    return gltf.scene.clone(true);
  }
}
