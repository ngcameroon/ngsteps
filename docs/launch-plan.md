# Launch plan

How ngSteps goes online without paying anything. Drafted 2026-12-17, moved to Vercel's free plan on
2026-12-18.

**You** means whoever owns the Firebase project and the Vercel account. **Code** means a change in
this repository.

| Part                    | Where                             | Cost                                                  |
| ----------------------- | --------------------------------- | ----------------------------------------------------- |
| The site and its server | Vercel, free Hobby plan           | Free. Past a limit, it stops until the next month     |
| Sign-in and database    | Firebase, free Spark plan         | Free. Past a daily limit, it stops until the next day |
| The domain              | Namecheap, with its DNS at Vercel | Already paid                                          |

Vercel's free plan is for "personal or non-commercial use". ngSteps is free for everyone, so it fits.
Its monthly limits include 1 million function calls and 100 GB of traffic.

## 1. Firebase (free)

- [x] **You:** create the Firestore database. Standard edition, ID `(default)`, production mode,
      location europe-west4. It cannot be moved later.
- [x] **You:** put the [security rules](../firestore.rules) online: `npm run deploy:rules`.
- [x] **You:** turn on deletion protection for the database.
- [x] **You:** add `steps.ngcameroon.com` under Authentication, Settings, Authorized domains.
- [x] **You:** sign in once with `npm run serve:production`, then add yourself to the `reviewers`
      collection. See the [development guide](development.md#reviewing).
- [x] **Check:** write, send, publish and unpublish one codelab on the real project. Someone who is not
      signed in can read published codelabs, and nothing else.

## 2. Prepare the repository

- [x] **Code:** [vercel.json](../vercel.json) builds the two libraries, then the site. Files of the
      site are served as they are, and every other address goes to the server in
      [api/index.mjs](../api/index.mjs).
- [x] **Code:** the server answers on `*.vercel.app` and `steps.ngcameroon.com`, and refuses other
      addresses.
- [x] **Check:** build it, and run it the way Vercel does, on a computer.
- [x] **Code:** push to GitHub. Vercel builds from there.

## 3. First deployment

- [x] **You:** at vercel.com, in the same account that has `ngcameroon.com`, choose **Add New**,
      **Project**, and import `ngcameroon/ngsteps` from GitHub. Allow Vercel to see that repository if
      it asks.
- [x] **You:** before pressing Deploy:

  | Setting                    | Value                                                       |
  | -------------------------- | ----------------------------------------------------------- |
  | Project name               | `ngsteps`                                                   |
  | Framework preset           | Other. `vercel.json` sets the rest                          |
  | Root directory             | `./`                                                        |
  | Environment variable name  | `FIREBASE_WEBAPP_CONFIG`                                    |
  | Environment variable value | The text after `=` in your `.env.local`, without the quotes |

  The value names our Firebase project. It is not secret, but it stays out of Git.

- [x] **You:** press Deploy. The first build takes a few minutes. If it fails, copy the error from the
      build log.
- [x] **You:** add the new `.vercel.app` address to Firebase's Authorized domains, so that sign-in works
      there.
- [x] **Check**, on the `.vercel.app` address:
  - [x] The home page, the list and a lesson open, also with JavaScript turned off.
  - [x] A lesson that comes with the site opens directly, without going through the list. The server
        fetches the site's own files from the page's address, so this can only be tried online.
  - [x] Signing in works with Google and with GitHub.
  - [x] A codelab can be written, reviewed, published and unpublished.
  - [x] `/sitemap.xml` and `/previews/site.png` open.
  - [x] A page that does not exist answers with 404.

From then on, **every push to `main` goes live**, and every other branch gets a preview address.

## 4. Connect the domain

- [x] **You:** in the `ngsteps` project, open **Settings**, **Domains**, and add `steps.ngcameroon.com`.
      Because Vercel already runs the DNS of `ngcameroon.com`, it usually needs nothing else.
  - If it asks for a DNS record, add it under the team's Domains, `ngcameroon.com`, DNS Records. Type
    only `steps` as the name.
  - The existing `*` record stays. Never change the nameservers at Namecheap: ngcameroon.com would go
    offline.
- [x] Wait for the certificate, usually a few minutes.
- [x] **You:** limit the Firebase API key in Google Cloud, under APIs & Services, Credentials, Browser
      key. Allow only these websites: `https://steps.ngcameroon.com/*`,
      `https://<project>.firebaseapp.com/*`, `https://ngsteps.vercel.app/*` and `http://localhost:4200/*`.
- [ ] **Check:** share a codelab in WhatsApp and LinkedIn, and look at the title and picture.

### Sign in under the site's address

Google and GitHub name the address that receives the sign-in. The server passes
`steps.ngcameroon.com/__/auth/…` on to Firebase, so that it can be the site's own. In this order:

- [x] **You:** in Google Cloud, APIs & Services, Credentials, open the OAuth client called "Web client
      (auto created by Google Service)". Add `https://steps.ngcameroon.com/__/auth/handler` to its
      Authorized redirect URIs, and keep the one that is there.
- [x] **You:** in GitHub, Settings, Developer settings, OAuth Apps, open the app of ngSteps. Set its
      Authorization callback URL to `https://steps.ngcameroon.com/__/auth/handler`. GitHub accepts
      several, so keep the old one too.
- [x] **You:** in `FIREBASE_WEBAPP_CONFIG`, in Vercel and in `.env.local`, change `authDomain` to
      `steps.ngcameroon.com`. Then redeploy in Vercel.
- [x] **Check:** sign in with Google and with GitHub on the site. Google names ngcameroon.com.
- [ ] **Check:** the same with `npm run serve:production`.
- [x] **You:** fill in Branding in Google Cloud, with the privacy and terms pages, and verify the
      domain in Search Console. Google verified the brand on 2026-12-18, so it shows ngSteps.

Firebase keeps one account per email address. When someone has a Google and a GitHub account with the
same address, the second button they use is refused once, then added to the account of the first, so
that both open the same account.

- [x] **Check:** with an account that already signed in with Google, sign in with GitHub, then with
      Google. Afterwards, both buttons open the same drafts.

### Emails to creators

When a reviewer publishes a codelab, asks for changes, or takes it off the site, the creator gets an
email from `steps@ngcameroon.com`, sent by [Resend](https://resend.com) for free (3,000 a month). See
[server/notify.ts](../projects/platform/src/server/notify.ts). Until this is set up, reviews work
without emails.

- [ ] **You:** create a free account at resend.com. Under Domains, add `ngcameroon.com`.
- [ ] **You:** add the records it shows in Vercel, under the team's Domains, `ngcameroon.com`, DNS
      Records. Type each name without `.ngcameroon.com`, for example `send` or `resend._domainkey`.
      Then press Verify in Resend.
- [ ] **You:** in Resend, under API Keys, create a key with sending access only.
- [ ] **You:** in Vercel, Settings, Environment Variables, add for Production:
  - `RESEND_API_KEY`: the key from Resend.
  - `NOTIFY_SECRET`: a long random text. Make one with
    `node -e "console.log(crypto.randomBytes(32).toString('base64url'))"`. **Never change it**: drafts
    already in review would lose their email address.
- [ ] **You:** redeploy in Vercel.
- [ ] **Check:** send a codelab for review with your own account, then send it back with a comment, and
      look in your inbox. Also look in the spam folder.

## 5. Before telling people

- [ ] At least five real codelabs. Two of the three that come with the site are about writing codelabs.
- [x] A privacy page and simple terms: what is stored about creators, and who may use their text.
- [ ] Decide who reviews, and how creators hear about the answer. The site sends no email yet.
- [ ] A second person with access to the Firebase project, Google Cloud and the Vercel account.
- [x] Add the site to Google Search Console and submit the sitemap.
- [ ] Link to the site from ngcameroon.com and from the GitHub page.

## What the free plans cannot do

- **Backups.** Firebase's scheduled backups need its paid plan. Until then, `npm run backup:codelabs`
  saves the published codelabs. Run it each week, and after publishing. Drafts cannot be saved this
  way. See the [development guide](development.md#backups).
- **Image uploads.** Firebase Storage needs the paid plan too. Images can still be linked from other
  addresses.
- **Large traffic.** Past Vercel's or Firebase's limits, the site or the database stops until the limit
  resets. Nothing is ever charged.

## If something goes wrong

| Problem                     | What to do                                               |
| --------------------------- | -------------------------------------------------------- |
| A bad version is live       | In Vercel, Deployments, promote the previous one again   |
| The site stops near a limit | Look at Usage in Vercel and in Firebase to see which one |
| A published codelab must go | A reviewer unpublishes it at `/write/review`             |
| The owner cannot sign in    | Make sure that a second person has access before launch  |
