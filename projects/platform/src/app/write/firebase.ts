import { makeEnvironmentProviders, type EnvironmentProviders } from '@angular/core';
import { initializeApp, provideFirebaseApp, type FirebaseOptions } from '@angular/fire/app';
import { connectAuthEmulator, getAuth, provideAuth } from '@angular/fire/auth';
import { connectFirestoreEmulator, getFirestore, provideFirestore } from '@angular/fire/firestore';

/**
 * Which Firebase project to use. These values are not secret: every visitor's browser gets them.
 * What people may read and write is decided by the security rules.
 *
 * A project whose ID starts with "demo-" does not exist online. The app then uses the emulators on
 * this computer; start them with `npm run emulators`.
 */
const config: FirebaseOptions = {
  apiKey: 'demo',
  authDomain: 'demo-ngsteps.firebaseapp.com',
  projectId: 'demo-ngsteps',
};

const usesEmulators = config.projectId!.startsWith('demo-');

export function provideFirebase(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideFirebaseApp(() => initializeApp(config)),
    provideAuth(() => {
      const auth = getAuth();
      if (usesEmulators) {
        connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
      }
      return auth;
    }),
    provideFirestore(() => {
      const firestore = getFirestore();
      if (usesEmulators) connectFirestoreEmulator(firestore, '127.0.0.1', 8085);
      return firestore;
    }),
  ]);
}
