import { useCallback, useEffect, useState } from 'react';
import { QuantumSimulationPage } from './pages/QuantumSimulationPage';
import { ExitLandingView } from './components/PlatformOverviewModal';

function isOverviewPath(pathname: string): boolean {
  return pathname === '/overview';
}

export default function App() {
  const [inSimulation, setInSimulation] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const p = window.location.pathname;
    if (isOverviewPath(p)) return false;
    if (p !== '/quantum-simulation') {
      window.history.replaceState(null, '', '/quantum-simulation');
    }
    return true;
  });

  useEffect(() => {
    const onPop = () => {
      setInSimulation(!isOverviewPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const enterSimulation = useCallback(() => {
    window.history.pushState(null, '', '/quantum-simulation');
    setInSimulation(true);
  }, []);

  const exitSimulation = useCallback(() => {
    window.history.pushState(null, '', '/overview');
    setInSimulation(false);
  }, []);

  if (!inSimulation) {
    return <ExitLandingView onEnterSimulation={enterSimulation} />;
  }

  return <QuantumSimulationPage onExit={exitSimulation} />;
}
