import { parseCodelab } from './parse-codelab';

describe('parseCodelab', () => {
  it('is a placeholder until the claat fixtures are ported', () => {
    expect(() => parseCodelab('# Title')).toThrowError(/not implemented/);
  });
});
