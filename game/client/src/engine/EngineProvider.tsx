import { createContext, useContext, useRef } from 'react';

import { AssetLoader } from './AssetLoader';
import { ECSWorld } from './ecs';
import { ObjectPool } from './ObjectPool';
import { PhysicsWorld } from './PhysicsWorld';
import { SceneManager } from './SceneManager';

type EngineRuntime = {
  assetLoader: AssetLoader;
  ecs: ECSWorld;
  sceneManager: SceneManager;
  physics: PhysicsWorld;
  tracerPool: ObjectPool<{ life: number }>;
};

const EngineContext = createContext<EngineRuntime | null>(null);

export function EngineProvider({ children }: { children: React.ReactNode }) {
  const runtimeRef = useRef<EngineRuntime>();

  if (!runtimeRef.current) {
    runtimeRef.current = {
      assetLoader: new AssetLoader(),
      ecs: new ECSWorld(),
      sceneManager: new SceneManager(),
      physics: new PhysicsWorld(),
      tracerPool: new ObjectPool(() => ({ life: 0 }), (item) => {
        item.life = 0;
      }, 12),
    };
  }

  return <EngineContext.Provider value={runtimeRef.current}>{children}</EngineContext.Provider>;
}

export function useEngine() {
  const context = useContext(EngineContext);
  if (!context) {
    throw new Error('EngineProvider missing.');
  }
  return context;
}
