import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { PortfolioProvider } from './context/PortfolioContext';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import ProcessingScreen from './pages/ProcessingScreen';
import PortfolioDashboard from './pages/PortfolioDashboard';
import GeneratedPortfolio from './pages/GeneratedPortfolio';

export default function App() {
  return (
    <PortfolioProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/processing" element={<ProcessingScreen />} />
          <Route path="/dashboard" element={<PortfolioDashboard />} />
          <Route path="/portfolio" element={<GeneratedPortfolio />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </PortfolioProvider>
  );
}
