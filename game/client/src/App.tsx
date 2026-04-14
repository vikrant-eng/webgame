import { AppErrorBoundary } from './components/AppErrorBoundary';
import { EngineProvider } from './engine/EngineProvider';
import { GameCanvas } from './components/GameCanvas';

export default function App() {
  return (
    <AppErrorBoundary>
      <EngineProvider>
        <GameCanvas />
      </EngineProvider>
    </AppErrorBoundary>
  );
}
