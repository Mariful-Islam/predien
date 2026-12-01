const { test } = require('node:test');
const assert = require('node:assert/strict');
const { hashPassword, verifyPassword } = require('../src/lib/admin-auth.cjs');
test('admin passwords use unique salts and reject incorrect passwords and malformed hashes', () => {
  const password = 'test-password-for-verification';
  const first = hashPassword(password);
  assert.notEqual(first, hashPassword(password));
  assert.ok(!first.includes(password));
  assert.equal(verifyPassword(password, first), true);
  assert.equal(verifyPassword('incorrect', first), false);
  for (const malformed of ['', 'salt:bad', 'salt:', undefined]) assert.equal(verifyPassword(password, malformed), false);
});
