-- Preserve every source field, including fields not represented in the old Mongoose schemas.
CREATE TABLE mongo_import_documents (
  collection text NOT NULL,
  source_id text NOT NULL,
  document jsonb NOT NULL,
  PRIMARY KEY (collection, source_id)
);
CREATE TABLE data_migrations (
  name text PRIMARY KEY,
  counts jsonb NOT NULL,
  applied_at timestamptz NOT NULL DEFAULT now()
);
