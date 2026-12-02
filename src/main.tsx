import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {initAppUpdater} from './hooks/useAppUpdater';
import './index.css';

initAppUpdater();

createRoot(document.getElementById('root')!).render(<App />);
