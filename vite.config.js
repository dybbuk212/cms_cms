import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ plugins:[react()], define:{'import.meta.env.VITE_UI_PREVIEW':'false'}, server:{host:'0.0.0.0',allowedHosts:true}, build:{rollupOptions:{input:{main:'index.html',arabic:'ar.html',admin:'admin.html',legal:'legal-shell.html'}}} });
