import type { FirebaseOptions } from '@angular/fire/app';

/**
 * Which Firebase project to use. These values are not secret: every visitor's browser gets them.
 * What people may read and write is decided by the security rules.
 *
 * A project whose ID starts with "demo-" does not exist online. The app then uses the emulators on
 * this computer; start them with `npm run emulators`.
 */
export const firebaseConfig = {
  apiKey: 'demo',
  authDomain: 'demo-ngsteps.firebaseapp.com',
  projectId: 'demo-ngsteps',
} satisfies FirebaseOptions;

export const usesEmulators = firebaseConfig.projectId.startsWith('demo-');
