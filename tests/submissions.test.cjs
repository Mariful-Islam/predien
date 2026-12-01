const { test } = require('node:test');
const assert = require('node:assert/strict');
const { submissionData, ValidationError } = require('../src/lib/submissions.cjs');
const application = { candidate_name: ' Candidate ', candidate_email: 'person@example.com', candidate_phone: '12345', job_slug: 'developer', job_title: 'Developer', text: 'Cover letter', resume_link: 'https://example.com/cv', portfolio_link: '' };
test('contact submission preserves structured contact details', () => {
  const data = submissionData({ client_email: 'person@example.com', client_phone: '123', subject: 'Project', text: 'Message' }, 'contact');
  assert.equal(data.kind, 'contact'); assert.equal(data.message, 'Message'); assert.equal(data.email, 'person@example.com');
});
test('applications preserve job, candidate and CV details', () => {
  const data = submissionData(application, 'application');
  assert.equal(data.name, 'Candidate'); assert.equal(data.jobSlug, 'developer'); assert.equal(data.message, 'Cover letter'); assert.equal(data.portfolioLink, null);
});
test('reject invalid email, oversized text, missing fields, and unsafe URLs', () => {
  for (const patch of [{ candidate_email: 'invalid' }, { candidate_name: '' }, { text: 'a'.repeat(20001) }, { resume_link: 'javascript:alert(1)' }, { portfolio_link: 'file:///etc/passwd' }, { candidate_phone: {} }]) {
    assert.throws(() => submissionData({ ...application, ...patch }, 'application'), ValidationError);
  }
});
