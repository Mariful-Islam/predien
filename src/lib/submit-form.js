import nodemailer from 'nodemailer';
import { getPrisma } from './prisma.cjs';
import { submissionData, ValidationError } from './submissions.cjs';

export function submitForm(kind) {
  return async function handler(req, res) {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return res.status(405).json({ message: 'Method not allowed' });
    }
    try {
      const data = submissionData(req.body, kind);
      if (kind === 'application') {
        const Job = (await import('../models/Job')).default;
        const job = await Job.get({ slug: data.jobSlug });
        if (!job) return res.status(404).json({ message: 'This job is no longer available.' });
        data.jobTitle = job.job_title;
        data.subject = `Application for ${job.job_title}`;
      }
      await getPrisma().submission.create({ data });
      if (process.env.EMAIL_USER && process.env.EMAIL_PASS && process.env.EMAIL_TO) {
        try {
          await nodemailer.createTransport({ service: 'gmail', connectionTimeout: 5000, socketTimeout: 5000,
            auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS } }).sendMail({
            from: process.env.EMAIL_USER, to: process.env.EMAIL_TO, replyTo: data.email,
            subject: data.subject,
            text: [data.name, data.email, data.phone, data.message, data.resumeLink, data.portfolioLink].filter(Boolean).join('\n\n'),
          });
        } catch { console.error('Submission saved, but email notification failed'); }
      }
      return res.status(201).json({ message: kind === 'application' ? 'Application submitted successfully.' : 'Enquiry submitted successfully.' });
    } catch (error) {
      if (error instanceof ValidationError) return res.status(400).json({ message: error.message });
      console.error('Form submission failed', error.code || error.name);
      return res.status(500).json({ message: 'Unable to save your submission. Please try again.' });
    }
  };
}
