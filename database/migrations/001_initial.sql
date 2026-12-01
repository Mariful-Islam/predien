CREATE TABLE categories (
  _id text PRIMARY KEY,
  name text NOT NULL UNIQUE CHECK (length(name) > 0),
  slug text NOT NULL UNIQUE CHECK (length(slug) > 0),
  description text,
  meta jsonb,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE topics (
  _id text PRIMARY KEY,
  name text NOT NULL UNIQUE CHECK (length(name) > 0),
  slug text NOT NULL UNIQUE CHECK (length(slug) > 0),
  short_description text,
  parent text REFERENCES topics(_id) ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED,
  meta jsonb,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX topics_parent_idx ON topics(parent);
CREATE TABLE keywords (
  _id text PRIMARY KEY,
  name text NOT NULL UNIQUE CHECK (length(name) > 0),
  slug text NOT NULL UNIQUE CHECK (length(slug) > 0),
  meta jsonb,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE blogs (
  _id text PRIMARY KEY,
  title text NOT NULL CHECK (length(title) > 0),
  slug text NOT NULL CHECK (length(slug) > 0),
  description text NOT NULL CHECK (length(description) > 0),
  meta jsonb,
  date timestamptz DEFAULT now(),
  category text REFERENCES categories(_id) ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED,
  topic text REFERENCES topics(_id) ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED,
  keywords text[] NOT NULL DEFAULT '{}',
  image text
);
CREATE INDEX blogs_slug_idx ON blogs(slug);
CREATE INDEX blogs_topic_idx ON blogs(topic);
CREATE INDEX blogs_category_idx ON blogs(category);
CREATE TABLE jobs (
  _id text PRIMARY KEY,
  job_title text NOT NULL CHECK (length(job_title) > 0),
  slug text NOT NULL UNIQUE CHECK (length(slug) > 0),
  description text NOT NULL CHECK (length(description) > 0),
  salary_range text NOT NULL CHECK (length(salary_range) > 0),
  vacancy double precision NOT NULL,
  duration text NOT NULL CHECK (length(duration) > 0),
  location text NOT NULL CHECK (length(location) > 0),
  post_date timestamptz DEFAULT now(),
  meta jsonb
);
CREATE TABLE projects (
  _id text PRIMARY KEY,
  project_name text NOT NULL CHECK (length(project_name) > 0),
  slug text NOT NULL UNIQUE CHECK (length(slug) > 0),
  brief text NOT NULL CHECK (length(brief) > 0),
  description text NOT NULL CHECK (length(description) > 0),
  type text NOT NULL CHECK (length(type) > 0),
  post_date timestamptz DEFAULT now(),
  meta jsonb
);
CREATE INDEX projects_type_idx ON projects(type);
CREATE TABLE products (
  _id text PRIMARY KEY,
  name text,
  slug text,
  description text,
  type text,
  meta jsonb
);
CREATE INDEX products_slug_idx ON products(slug);
CREATE TABLE reviews (
  _id text PRIMARY KEY,
  name text NOT NULL CHECK (length(name) > 0),
  position text NOT NULL CHECK (length(position) > 0),
  review text NOT NULL CHECK (length(review) > 0),
  star double precision NOT NULL CHECK (star >= 1 AND star <= 5),
  location text NOT NULL CHECK (length(location) > 0),
  meta jsonb,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE applications (
  _id text PRIMARY KEY,
  name text NOT NULL CHECK (length(name) > 0),
  slug text NOT NULL UNIQUE CHECK (length(slug) > 0),
  email text NOT NULL CHECK (length(email) > 0),
  phone text NOT NULL CHECK (length(phone) > 0),
  address text NOT NULL CHECK (length(address) > 0),
  department text NOT NULL CHECK (length(department) > 0),
  university text NOT NULL CHECK (length(university) > 0),
  cover_letter text NOT NULL CHECK (length(cover_letter) > 0),
  post_date timestamptz DEFAULT now()
);
