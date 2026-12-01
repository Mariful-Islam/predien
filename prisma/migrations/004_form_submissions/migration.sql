CREATE TABLE form_submissions (
  id text PRIMARY KEY,
  kind text NOT NULL CHECK (kind IN ('contact', 'application')),
  email text NOT NULL,
  phone text NOT NULL,
  name text,
  subject text NOT NULL,
  message text NOT NULL,
  "jobSlug" text,
  "jobTitle" text,
  "resumeLink" text,
  "portfolioLink" text,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewed', 'archived')),
  "createdAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX "form_submissions_kind_createdAt_idx" ON form_submissions(kind, "createdAt");
