import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Updates, isMissingFile } from './updates';

describe('updates', () => {
  const missing = new TypeError('Failed to fetch dynamically imported module: /chunk-old.js');

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it('recognises a script of an older version that is gone', () => {
    expect(isMissingFile(missing)).toBe(true);
    expect(isMissingFile(new TypeError('Importing a module script failed.'))).toBe(true);
    expect(isMissingFile(new Error('Cannot read properties of undefined'))).toBe(false);
  });

  it('loads the page in full once, and not again for the same page', () => {
    const updates = TestBed.inject(Updates);
    const load = vi.spyOn(updates as unknown as { load(url: string): void }, 'load');
    load.mockImplementation(() => undefined);

    expect(updates.recover(missing, '/write')).toBe(true);
    expect(load).toHaveBeenCalledWith('/write');
    expect(updates.recover(missing, '/write')).toBe(false);
    expect(updates.recover(missing, '/codelabs')).toBe(true);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('leaves other navigation errors alone', () => {
    const updates = TestBed.inject(Updates);
    expect(updates.recover(new Error('Guard failed'), '/write')).toBe(false);
  });
});
