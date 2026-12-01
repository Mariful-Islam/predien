class ValidationError extends Error {}
function submissionData(body, kind) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new ValidationError('Invalid form data');
  function field(key, required = true, max = 500) {
    const value = body[key];
    if (value === undefined && !required) return null;
    if (typeof value !== 'string' || value.trim().length > max || (required && !value.trim())) throw new ValidationError(`Please provide a valid ${key.replaceAll('_', ' ')}.`);
    return value.trim() || null;
  }
  function link(key, required) {
    const value = field(key, required, 2000);
    if (!value) return null;
    try { if (!['https:', 'http:'].includes(new URL(value).protocol)) throw new Error(); }
    catch { throw new ValidationError(`Please provide a valid ${key.replaceAll('_', ' ')} URL.`); }
    return value;
  }
  const application = kind === 'application';
  const email = field(application ? 'candidate_email' : 'client_email', true, 254);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ValidationError('Please provide a valid email address.');
  return {
    kind, email,
    phone: field(application ? 'candidate_phone' : 'client_phone', true, 100),
    name: application ? field('candidate_name', true, 200) : null,
    subject: application ? `Application for ${field('job_title', true, 200)}` : field('subject', true, 300),
    message: field('text', true, 20000),
    ...(application ? { jobSlug: field('job_slug', true, 200), jobTitle: field('job_title', true, 200), resumeLink: link('resume_link', true), portfolioLink: link('portfolio_link', false) } : {}),
  };
}
module.exports = { submissionData, ValidationError };
