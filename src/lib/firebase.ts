import { initializeApp, getApps } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import {
  connectFirestoreEmulator,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';

const defaultFirebaseConfig = {
  apiKey: 'AIzaSyBp7arK3VLEkEskBIwMyZozkFRrNrfufN0',
  authDomain: 'gamebox-gestor.firebaseapp.com',
  projectId: 'gamebox-gestor',
  storageBucket: 'gamebox-gestor.firebasestorage.app',
  messagingSenderId: '409105053840',
  appId: '1:409105053840:web:9f45b3d39b24db1071c015',
};

const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID || defaultFirebaseConfig.projectId;
const resolvedAuthDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || defaultFirebaseConfig.authDomain;

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || defaultFirebaseConfig.apiKey,
  authDomain: resolvedAuthDomain,
  projectId,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || defaultFirebaseConfig.storageBucket,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || defaultFirebaseConfig.messagingSenderId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || defaultFirebaseConfig.appId,
};

const app = getApps()[0] ?? initializeApp(firebaseConfig);

const auth = getAuth(app);
auth.languageCode = 'pt-BR';

// O cache local mantém o sistema funcionando sem internet e envia as alterações quando a conexão volta.
const db = initializeFirestore(app, {
  ignoreUndefinedProperties: true,
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});

// O simulador só vale em localhost, para nunca ser ativado no site publicado.
const isLocalhost = ['localhost', '127.0.0.1'].includes(window.location.hostname);
if (isLocalhost && import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true') {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}

export { auth, db };
