import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CONTACT_EMAIL, SITE_NAME } from '../site';
import { LegalPage } from './legal-page';

@Component({
  selector: 'app-privacy-page',
  imports: [LegalPage, RouterLink],
  template: `
    <app-legal-page heading="Privacy policy" changed="18 December 2026">
      <p>
        {{ siteName }} is a free website for learning Angular, at steps.ngcameroon.com. It is made
        by <a href="https://www.ngcameroon.com">Angular Cameroon</a>, a community of Angular
        developers. This page explains what we collect, why, who can see it, and how you can have it
        deleted.
      </p>
      <p>
        For any question about your data, write to
        <a [href]="'mailto:' + email">{{ email }}</a>.
      </p>

      <h2>If you only read codelabs</h2>
      <p>You do not need an account to read codelabs, and we do not ask who you are.</p>
      <ul>
        <li>
          We do not use cookies for tracking, advertising or analytics, and we do not show
          advertisements.
        </li>
        <li>
          Your browser keeps two things on your own device: whether you chose the light or dark
          look, and which steps of each codelab you have finished. They are never sent to us.
        </li>
        <li>
          Like every website, our hosting provider receives your IP address and the pages you ask
          for, so that it can send them to you and protect the site from attacks.
        </li>
      </ul>

      <h2>If you sign in to write codelabs</h2>
      <p>
        You sign in with your Google or GitHub account. We never see or store your password. Google
        or GitHub then gives us:
      </p>
      <ul>
        <li>your name, which we show as the author of the codelabs you publish;</li>
        <li>
          your email address, which we use to recognise your account, and to tell you when a
          reviewer publishes your codelab, asks for changes, or takes it off the site. We never show
          it on the site, and we do not send newsletters;
        </li>
        <li>your profile picture, which we do not use;</li>
        <li>an account ID, which links your drafts to you.</li>
      </ul>
      <p>We also store what you write on the site:</p>
      <ul>
        <li>
          <strong>Drafts</strong>, with their text, your name, your account ID, when you last
          changed them, and the comments of reviewers. Only you can see a draft, until you send it
          for review. Then our reviewers can see it too, and they can see published ones. When you
          send one, it also keeps your email address, encrypted so that only our server can read it
          to send you the answer. Reviewers never see it.
        </li>
        <li>
          <strong>Published codelabs</strong>, which everyone can read, with your name as the
          author.
        </li>
      </ul>
      <p>
        To keep you signed in, your browser stores a sign-in token from Firebase on your device.
      </p>

      <h2>Information from Google</h2>
      <p>
        {{ siteName }}'s use and transfer of information received from Google APIs adheres to the
        <a href="https://developers.google.com/terms/api-services-user-data-policy"
          >Google API Services User Data Policy</a
        >, including the Limited Use requirements. We only ask Google for your name, email address
        and profile picture, and only use them as described above.
      </p>

      <h2>Who else handles your data</h2>
      <p>
        We never sell or rent your data, and we never share it for advertising. Three services do
        the work for us, and only for us:
      </p>
      <ul>
        <li>
          <strong>Google Firebase</strong> signs you in and stores accounts, drafts and published
          codelabs. The database is in the Netherlands.
          <a href="https://firebase.google.com/support/privacy">Firebase's privacy information</a>.
        </li>
        <li>
          <strong>Vercel</strong> hosts the website.
          <a href="https://vercel.com/legal/privacy-policy">Vercel's privacy policy</a>.
        </li>
        <li>
          <strong>Resend</strong> delivers our emails about reviews, so it receives your email
          address and the email itself.
          <a href="https://resend.com/legal/privacy-policy">Resend's privacy policy</a>.
        </li>
      </ul>
      <p>
        Some codelabs show a video or an example from another website, such as YouTube or
        StackBlitz. That website then receives your visit under its own privacy policy.
      </p>

      <h2>How long we keep it</h2>
      <ul>
        <li>Your account stays until you ask us to delete it.</li>
        <li>
          Drafts stay until you delete them. You can do that yourself, unless the draft is waiting
          for review or is published.
        </li>
        <li>
          Published codelabs stay online until you or a reviewer unpublish them. They then become
          drafts again.
        </li>
      </ul>

      <h2>Your choices</h2>
      <p>
        You can ask us to show you, correct, export or delete the data we hold about you. To delete
        your account and everything you wrote, write to
        <a [href]="'mailto:' + email">{{ email }}</a> from the email address of your account. We
        answer within 30 days.
      </p>
      <p>
        You can also remove {{ siteName }}'s access in your
        <a href="https://myaccount.google.com/connections">Google account</a> or your
        <a href="https://github.com/settings/applications">GitHub settings</a>.
      </p>

      <h2>Children</h2>
      <p>
        Writing codelabs is not meant for children under 13, and they should not create an account.
        Reading codelabs needs no account.
      </p>

      <h2>Changes</h2>
      <p>
        If this policy changes, we update this page and the date at the top. See also our
        <a routerLink="/terms">terms of use</a>.
      </p>
    </app-legal-page>
  `,
})
export class PrivacyPage {
  protected readonly siteName = SITE_NAME;
  protected readonly email = CONTACT_EMAIL;
}
