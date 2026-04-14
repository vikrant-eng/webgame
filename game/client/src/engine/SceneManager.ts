import * as THREE from 'three';

type FrameHandler = (delta: number) => void;

export class SceneManager {
  scene: THREE.Scene | null = null;
  colliders = new Set<THREE.Object3D>();
  private frameHandlers = new Set<FrameHandler>();

  attachScene(scene: THREE.Scene) {
    this.scene = scene;
  }

  registerCollider(object: THREE.Object3D) {
    this.colliders.add(object);
    return () => {
      this.colliders.delete(object);
    };
  }

  onFrame(handler: FrameHandler) {
    this.frameHandlers.add(handler);
    return () => this.frameHandlers.delete(handler);
  }

  tick(delta: number) {
    this.frameHandlers.forEach((handler) => handler(delta));
  }
}
