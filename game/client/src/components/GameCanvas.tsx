import { Canvas } from '@react-three/fiber';
import { useEffect } from 'react';

import { WorldScene } from './WorldScene';
import { socketClient } from '../network/socketClient';
import { useInputController } from '../systems/useInputController';
import { useWorldWorkers } from '../systems/workerBridge';
import { HUD } from '../ui/HUD';

export function GameCanvas() {
  useInputController();
  useWorldWorkers();

  useEffect(() => {
    socketClient.connect();
    return () => socketClient.disconnect();
  }, []);

  return (
    <div className="game-shell">
      <Canvas
        shadows
        camera={{ fov: 60, position: [0, 7, 12] }}
        fallback={
          <div className="startup-fallback">
            <div className="startup-card">
              <h1>WebGL unavailable</h1>
              <p>This browser could not initialize the 3D renderer.</p>
            </div>
          </div>
        }
      >
        <WorldScene />
      </Canvas>
      <HUD />
    </div>
  );
}
