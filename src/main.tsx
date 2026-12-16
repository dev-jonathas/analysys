import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/banri-tokens.css';
import { App } from './App';
import { createFraudeDataService, loadApiConfig } from './services/fraudeDataService';

async function bootstrap() {
  const config = await loadApiConfig();
  const dataService = createFraudeDataService(config);

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App dataService={dataService} />
    </StrictMode>
  );
}

void bootstrap();
