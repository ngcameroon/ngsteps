// Vercel runs this function for every address that is not a file of the site, so that pages are made
// on a server. The server itself is projects/platform/src/server.ts. See docs/launch-plan.md.
export { reqHandler as default } from '../dist/platform/server/server.mjs';
