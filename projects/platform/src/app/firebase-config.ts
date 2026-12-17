import type { FirebaseOptions } from '@angular/fire/app';

type Config = FirebaseOptions & { readonly projectId: string };

/** Filled in by the build. See `tools/ng-production.mjs`. */
declare const FIREBASE_CONFIG: Config | undefined;

/**
 * Without a project, the app uses the emulators on this computer, so that testing never touches
 * real codelabs. Start them with `npm run emulators`.
 */
export const usesEmulators = FIREBASE_CONFIG === undefined;

/**
 * Which Firebase project to use. These values are not secret: every visitor's browser gets them.
 * What people may read and write is decided by the security rules.
 */
export const firebaseConfig: Config = FIREBASE_CONFIG ?? {
  apiKey: 'demo',
  authDomain: 'demo-ngsteps.firebaseapp.com',
  // Project IDs that start with "demo-" do not exist online.
  projectId: 'demo-ngsteps',
};
