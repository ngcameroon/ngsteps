# Development guide

To get the site running, follow [the README](../README.md#run-it-on-your-computer) first.

## Commands

| To do this                                 | Run                                                   |
| ------------------------------------------ | ----------------------------------------------------- |
| Serve the site                             | `npx ng serve platform`                               |
| Start the emulators                        | `npm run emulators`                                   |
| Test the site                              | `npx ng test platform`                                |
| Test a package                             | `npx ng test @ngx-codelabs/core`                      |
| Test the security rules                    | `npm run test:rules` (stop `npm run emulators` first) |
| Build the site for a real Firebase project | `npm run build:platform`                              |
| Save the published codelabs                | `npm run backup:codelabs`                             |

After changing a package, build it again. The site uses what is in `dist/`.

## The writing area

Creators sign in at `/write`, through Firebase, and write one step at a time. The editor is
[Tiptap](https://tiptap.dev), but what is saved is Markdown. Text that the editor cannot show without
losing something is edited as Markdown.

The emulators make pretend accounts and keep everything on your own computer. They forget it all when
they stop.

## Emails to creators

When a reviewer answers, the server emails the creator: see
[server/notify.ts](../projects/platform/src/server/notify.ts). With the emulators, the server prints the
emails in the terminal instead of sending them. Online, it needs `RESEND_API_KEY` and `NOTIFY_SECRET`,
as the [launch plan](launch-plan.md#emails-to-creators) explains.

## Reviewing

Reviewers read what creators send, at `/write/review`. To become one on the emulators, sign in once,
then run:

```bash
npm run emulators:reviewer
```

On a real project, add reviewers in the Firebase console. Copy the person's **User UID** from
Authentication, then make a document with that ID in the Firestore collection `reviewers`. It can be
empty.

## Your own Firebase project

The site uses the emulators unless a build is given a real project.

1. In the Firebase console, add a web app, turn on Google and GitHub sign-in, and create a Firestore
   database in production mode.
2. Copy [.env.example](../.env.example) to `.env.local` and fill it in.
3. Put the [security rules](../firestore.rules) online. They decide who may read and change what:

   ```bash
   npx firebase-tools@16 login
   npx firebase-tools@16 use --add
   npm run deploy:rules
   ```

4. Run `npm run serve:production` to try it, or `npm run build:platform` to build it.

On a host, set the environment variable `FIREBASE_WEBAPP_CONFIG` instead of using `.env.local`.

Published codelabs are read from Firestore's web address, so that learners do not download Firebase.

## Backups

`npm run backup:codelabs` saves every published codelab in `backups/<date>/`, which is not in Git:

- `codelabs.json`: everything as Firestore stores it.
- One `.md` file per codelab, with its author, summary, level and topics.

To bring one back, sign in, start a new codelab and import its `.md` file. Check the Angular version,
send it for review, and publish it at the same address. It needs no password, because published
codelabs are public. Drafts are private, so only Firebase's own backups, on its paid plan, can save
them.

Keep the copies somewhere other than this computer too, such as a private drive.

## Search engines and shared links

The pages that learners see are made on a server
([server.ts](../projects/platform/src/server.ts)), so that search engines can read them. The server
also draws the picture of each shared link at `/previews/<codelab>.png`, and lists every step in
`/sitemap.xml`. The writing area only runs in the browser.

`ng serve` does all of this too. To try the finished server:

```bash
npm run build:platform
npm run serve:ssr:platform
```

The server only answers for the addresses in `allowedHosts` in [angular.json](../angular.json). Add
an address there, or in the environment variable `NG_ALLOWED_HOSTS`, when the site moves.
