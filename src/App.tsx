import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { AppProvider } from './context/AppContext';
import { FilaDetalhePage } from './pages/FilaDetalhePage';
import { FilasPage } from './pages/FilasPage';
import type { IFraudeDataService } from './services/fraudeDataService';

export function App({ dataService }: { dataService: IFraudeDataService }) {
  return (
    <AppProvider dataService={dataService}>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<FilasPage />} />
            <Route path="/fila/:merchantId" element={<FilaDetalhePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AppProvider>
  );
}
