import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import './hooks/usePWAInstall';
import App from './App.tsx';
import './index.css';

registerSW({
  immediate: true,
  onRegisterError(error) {
    console.error('PWA service worker registration error:', error);
  },
});

createRoot(document.getElementById('root')!).render(<App />);
