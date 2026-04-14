import { AppErrorBoundary } from './components/AppErrorBoundary';
import { EngineProvider } from './engine/EngineProvider';
import { GameCanvas } from './components/GameCanvas';
import { ComponentLabPage } from './dev/ComponentLabPage';

export default function App() {
  const isComponentLab = window.location.pathname === '/dev/components';

  return (
    <AppErrorBoundary>
      <EngineProvider>
        {isComponentLab ? <ComponentLabPage /> : <GameCanvas />}
      </EngineProvider>
    </AppErrorBoundary>
  );
}
