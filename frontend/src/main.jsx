import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Clear old cached demo data and old shared token keys once
const DATA_VERSION = 'tn_v2';
if (localStorage.getItem('smarthr_data_version') !== DATA_VERSION) {
  localStorage.removeItem('smarthr_candidates');
  localStorage.removeItem('smarthr_jobs');
  localStorage.removeItem('smarthr_cached_candidates');
  localStorage.removeItem('smarthr_token');
  localStorage.removeItem('smarthr_user');
  sessionStorage.removeItem('smarthr_token');
  sessionStorage.removeItem('smarthr_user');
  localStorage.setItem('smarthr_data_version', DATA_VERSION);
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
