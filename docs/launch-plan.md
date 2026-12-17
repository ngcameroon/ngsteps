# Launch plan

How ngSteps goes online, on Firebase App Hosting. Drafted 2026-12-17 and checked against Firebase's
documentation that day.

**You** means whoever owns the Firebase project. **Code** means a change in this repository.

## 1. Before paying for anything

These work on the free Spark plan.

- [ ] **You:** create the Firestore database. Standard edition, ID `(default)`, production mode, location
      **europe-west4 (Netherlands)**. It cannot be moved later. App Hosting's only European location is
      the same one, so the site and its data sit together.
- [ ] **You:** put the [security rules](../firestore.rules) online: `npm run deploy:rules`, or paste
      them in the console under Firestore, Rules.
- [ ] **You:** add `steps.ngcameroon.com` under Authentication, Settings, Authorized domains.
- [ ] **You:** sign in once with `npm run serve:production`, then add yourself to the `reviewers`
      collection. See the [development guide](development.md#reviewing).
- [ ] **Check:** write, send, publish and unpublish one codelab on the real project. Someone who is not
      signed in can read published codelabs, and nothing else.

## 2. Turn on the paid plan safely

App Hosting needs the Blaze plan, which is pay-as-you-go with a
[free amount each month](https://firebase.google.com/docs/app-hosting/costs). The free amount covers
2 million requests and 10 GB of traffic, among other limits.

- [ ] **You:** upgrade the project to Blaze.
- [ ] **You:** set a budget with email alerts in Google Cloud, for example at $1, $5 and $10. **An alert
      does not stop the spending.** The limit on servers in step 3 is what keeps it small.
- [ ] **You:** limit the API key in Google Cloud, under APIs & Services, Credentials. Allow only these
      websites: `steps.ngcameroon.com`, the project's `firebaseapp.com` address, the `hosted.app`
      address from step 4, and `localhost`.

## 3. Prepare the repository

- [ ] **Code:** add `apphosting.yaml` with our own build and start commands. App Hosting's automatic
      build does not document Angular workspaces with several projects, and ours has three that must be
      built in order.
- [ ] **Code:** in the same file, allow at most 2 servers at once. The default is 100. Keep the minimum
      at 0, so that a quiet site costs nothing. The first visitor after a quiet time then waits a few
      seconds longer.
- [ ] **Code:** allow the `hosted.app` address, or the server refuses to answer there.
- [ ] **Check:** build and start the site on a computer with exactly those commands.

## 4. First deployment

- [ ] **You:** in the console, open Hosting & Serverless, App Hosting, Get started.

  | It asks for | Answer |
  |---|---|
  | Region | europe-west4 |
  | Repository | `ngcameroon/ngsteps` |
  | Root directory | `/` |
  | Live branch | `main` |
  | Automatic rollouts | On. **Every push to `main` then goes live** |
  | Web app | The existing one, if it offers it. Otherwise set `FIREBASE_WEBAPP_CONFIG` by hand |

- [ ] **You:** add the new `hosted.app` address to Authorized domains, so that sign-in works there.
- [ ] **Check**, on the `hosted.app` address:
  - [ ] The home page, the list and a lesson open, also with JavaScript turned off.
  - [ ] Signing in works with Google and with GitHub.
  - [ ] A codelab can be written, reviewed, published and unpublished.
  - [ ] `/sitemap.xml` and `/previews/site.png` open.
  - [ ] A page that does not exist answers with 404.

## 5. Connect the domain

- [ ] **You:** in the backend's Settings, choose Add custom domain and enter `steps.ngcameroon.com`.
- [ ] **You:** add the DNS records it shows, where `ngcameroon.com` is managed, then press Verify.
      Never remove the `_acme-challenge` record: the certificate needs it.
- [ ] Wait. DNS and the certificate can each take up to 24 hours.
- [ ] **Check:** share a codelab in WhatsApp and LinkedIn, and look at the title and picture.

## 6. Before telling people

- [ ] At least five real codelabs. Two of the three that come with the site are about writing codelabs.
- [ ] A privacy page and simple terms: what is stored about creators, and who may use their text.
- [ ] Decide who reviews, and how creators hear about the answer. The site sends no email yet.
- [ ] Back up the database on a schedule.
- [ ] Add the site to Google Search Console and submit the sitemap.
- [ ] Link to the site from ngcameroon.com and from the GitHub page.

## Afterwards

- **Image uploads.** Firebase Storage needs the Blaze plan too, so this becomes possible after step 2.
- **Watch the costs** each week for the first month, then each month.

## If something goes wrong

| Problem | What to do |
|---|---|
| A bad version is live | In App Hosting, roll back to the previous rollout |
| Costs rise unexpectedly | Set the maximum number of servers to 1, then look for the cause in Usage |
| A published codelab must go | A reviewer unpublishes it at `/write/review` |
| The project owner cannot sign in | Make sure that a second person is an Owner before launch |
