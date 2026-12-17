import { isDevMode } from '@angular/core';
import type { FirebaseOptions } from '@angular/fire/app';

/**
 * While developing, the app uses the emulators on this computer, so that testing never touches real
 * codelabs. Start them with `npm run emulators`. Production builds use the real project.
 */
export const usesEmulators = isDevMode();

/**
 * Which Firebase project to use. These values are not secret: every visitor's browser gets them.
 * What people may read and write is decided by the security rules.
 */
export const firebaseConfig: FirebaseOptions & { projectId: string } = usesEmulators
  ? {
      apiKey: 'demo',
      authDomain: 'demo-ngsteps.firebaseapp.com',
      // Project IDs that start with "demo-" do not exist online.
      projectId: 'demo-ngsteps',
    }
  : {
      apiKey: 'your-api-key',
      authDomain: 'your-project.firebaseapp.com',
      projectId: 'your-project',
      storageBucket: 'your-project.firebasestorage.app',
      messagingSenderId: 'your-sender-id',
      appId: 'your-app-id',
    };
