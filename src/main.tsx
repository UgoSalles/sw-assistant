import React from 'react';
import { createRoot } from 'react-dom/client';
import { readAccount } from './import/account';
import { saveAccount, saveBattles } from './storage/db';
import { App } from './ui/App';
import { onCapture } from './ui/capture';
import './ui/styles.css';

// Demande au navigateur de ne pas effacer les données locales.
navigator.storage?.persist?.().catch(() => undefined);

// L'appli Mac dépose ici l'export qu'elle vient de recevoir.
Object.assign(window, { importAccount: (text: string) => saveAccount(readAccount(text, new Date().toISOString())), importBattles: saveBattles, capture: onCapture });

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
