import { registerRootComponent } from 'expo';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import App from './App';

function Root() {
  return (
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
}

registerRootComponent(Root);
