import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Account, explainSignInError, type Person } from './account';
import { writePages } from './write.routes';

class FakeAccount {
  readonly person = signal<Person | null>(null);
  readonly ready = Promise.resolve();
  /** What the next attempt to sign in returns. */
  problem?: string;
  succeeds = true;

  async signIn(): Promise<string | undefined> {
    if (this.succeeds) this.person.set({ id: '1', name: 'Ada' });
    return this.problem;
  }

  async signOut(): Promise<void> {
    this.person.set(null);
  }
}

describe('writing area', () => {
  let account: FakeAccount;

  beforeEach(() => {
    account = new FakeAccount();
    TestBed.configureTestingModule({
      providers: [
        // The pages without Firebase.
        provideRouter([{ path: 'write', children: writePages }], withComponentInputBinding()),
        { provide: Account, useValue: account },
      ],
    });
  });

  async function press(harness: RouterTestingHarness, name: string) {
    const buttons = [...harness.routeNativeElement!.querySelectorAll('button')];
    buttons.find((button) => button.textContent?.includes(name))!.click();
    await harness.fixture.whenStable();
  }

  it('asks visitors to sign in, then takes them where they were going', async () => {
    const harness = await RouterTestingHarness.create('/write');
    const router = TestBed.inject(Router);
    expect(router.url).toBe('/write/sign-in?next=%2Fwrite');
    await press(harness, 'Google');
    expect(router.url).toBe('/write');
    expect(harness.routeNativeElement!.textContent).toContain('Ada');
  });

  it('explains a problem and stays on the page', async () => {
    account.succeeds = false;
    account.problem = 'It did not work.';
    const harness = await RouterTestingHarness.create('/write/sign-in');
    await press(harness, 'GitHub');
    const alert = harness.routeNativeElement!.querySelector('[role=alert]');
    expect(alert?.textContent).toBe('It did not work.');
  });

  it('closes the area again after signing out', async () => {
    account.person.set({ id: '1', name: 'Ada' });
    const harness = await RouterTestingHarness.create('/write');
    await account.signOut();
    await harness.navigateByUrl('/write/sign-in');
    await harness.navigateByUrl('/write');
    expect(TestBed.inject(Router).url).toBe('/write/sign-in?next=%2Fwrite');
  });

  it('says nothing when the visitor closes the sign-in window', () => {
    expect(explainSignInError('auth/popup-closed-by-user')).toBeUndefined();
    expect(explainSignInError('auth/popup-blocked')).toContain('pop-ups');
    expect(explainSignInError('something new')).toContain('Try again');
  });
});
