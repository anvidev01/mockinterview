import { StudioEngineProvider } from '@/app/StudioEngineProvider';
import { AppRouter } from '@/app/router';

export function App() {
  return (
    <StudioEngineProvider>
      <AppRouter />
    </StudioEngineProvider>
  );
}
