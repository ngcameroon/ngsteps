import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CONTACT_EMAIL, SITE_NAME } from '../site';
import { LegalPage } from './legal-page';

@Component({
  selector: 'app-terms-page',
  imports: [LegalPage, RouterLink],
  template: `
    <app-legal-page heading="Terms of use" changed="18 December 2026">
      <p>
        {{ siteName }} is a free website for learning Angular, made by
        <a href="https://www.ngcameroon.com">Angular Cameroon</a>. By using it, you agree to these
        terms. Questions go to <a [href]="'mailto:' + email">{{ email }}</a>.
      </p>

      <h2>Reading codelabs</h2>
      <p>
        Everyone may read the codelabs for free, and copy their code into their own projects. The
        text of a codelab belongs to its author: do not republish it elsewhere without their
        permission.
      </p>

      <h2>Writing codelabs</h2>
      <ul>
        <li>You need a Google or GitHub account, and you are responsible for what you write.</li>
        <li>
          You keep the rights to your codelabs. When you publish one, you allow {{ siteName }} to
          store it, show it to everyone for free, and make pictures of it for shared links.
        </li>
        <li>
          Only publish what you have the right to publish. Do not copy other people's work without
          their permission.
        </li>
        <li>
          Do not publish anything illegal, hateful, misleading or harmful, advertising, or anything
          that is not about learning to build with Angular.
        </li>
        <li>
          Reviewers read every codelab before it is published. They may ask for changes, refuse it,
          or unpublish it later.
        </li>
        <li>You can unpublish your own codelab at any time, unless it is waiting for review.</li>
      </ul>

      <h2>No guarantee</h2>
      <p>
        {{ siteName }} is run by volunteers and offered as it is. We do our best, but we cannot
        promise that the site is always available, or that every codelab is correct or up to date.
        We are not responsible for losses caused by using the site or its code.
      </p>

      <h2>Not Google</h2>
      <p>
        {{ siteName }} is a community project. It is not run or endorsed by Google or the Angular
        team. Angular is a trademark of Google.
      </p>

      <h2>Changes</h2>
      <p>
        If these terms change, we update this page and the date at the top. How we handle your data
        is described in our <a routerLink="/privacy">privacy policy</a>.
      </p>
    </app-legal-page>
  `,
})
export class TermsPage {
  protected readonly siteName = SITE_NAME;
  protected readonly email = CONTACT_EMAIL;
}
