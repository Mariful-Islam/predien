# Predien

Next.js application using PostgreSQL through `pg`. MongoDB is used only by the optional one-time importer, not by application pages or APIs.

## Local setup

1. Install dependencies with `npm ci`.
2. Copy `.env.example` to `.env` if you do not already have local settings. Set `DATABASE_URL` to an existing PostgreSQL database. Keep existing email/authentication settings.
3. Run `npm run db:migrate` to create the tables.
4. Run `npm run dev` and open http://localhost:3000.

Use the database provider's PostgreSQL connection string and TLS settings for deployment. Configure `DATABASE_URL` on the host and run schema migrations before deploying the application. No credentials belong in source control.

## Transfer existing MongoDB data

The importer reads the source and never changes MongoDB. It requires development dependencies (`npm ci`, without `--omit=dev`) because the MongoDB driver is needed only for migration.

1. Set `MONGODB_URI` in your local `.env`. Include the source database name in the URI, or set `MONGODB_DATABASE` explicitly.
2. Keep a source backup and pause writes to the old application throughout the dry run, import, verification, and cutover. Run `npm run db:migrate` against an empty destination before importing. Do not create records in the new application yet.
3. Run `npm run db:import:mongo`. This performs an actual trial insert, validates every mapped field and count, checks foreign keys, and rolls everything back.
4. Run `npm run db:import:mongo -- --apply` to commit the transfer.
5. Run `npm run db:verify:mongo` while the source is still unchanged. Then start the PostgreSQL application and verify its public pages and admin flows.
6. Keep MongoDB available for rollback until satisfied with the cutover. Remove `MONGODB_URI` from the application's runtime configuration; it is not needed there.

The importer refuses nonempty target tables and repeated imports. A failure rolls back the entire import, including audit entries. It preserves existing `_id` values as text, slug URLs, rich HTML, SEO metadata, dates, topic/category references, keyword ID arrays, and topic hierarchy. The nine source collections are `applications`, `categories`, `topics`, `keywords`, `blogs`, `jobs`, `projects`, `products`, and `reviews`. Other collections are outside this application's migration.

All original fields for each imported document are also saved in `mongo_import_documents`, including source fields outside the former Mongoose schemas. Unmapped fields remain in that audit archive rather than becoming application columns. `data_migrations` records a completed transfer. Protect the archive with the same database access controls and retention policy as the application data.

Missing required fields, duplicate unique values, invalid ratings, or dangling category/topic references stop the import. Correct those source records and repeat the dry run. Verification after cutover can report expected differences once users start editing PostgreSQL data.

The importer uses one PostgreSQL client and one transaction for all inserts and verification, following the [node-postgres transaction guidance](https://node-postgres.com/features/transactions). It streams source documents rather than loading the entire database into memory.

## Database implementation

- `prisma/migrations/`: versioned SQL schema, indexes, constraints, and import audit tables.
- `scripts/migrate-postgres.cjs`: transactionally applies pending schema migrations; safe to rerun.
- `scripts/import-mongodb.cjs`: dry run, import, and source comparison.
- `src/lib/postgres.cjs`: lazy, reusable PostgreSQL connection pool.
- `src/lib/repository.cjs`: parameterized SQL repositories; query identifiers come from allowlists.
- `src/models/`: entity repositories used by the existing API routes.

API routes retain their paths and response conventions, including `_id`, populated blog topics, keyword pagination, and deletion counts. New record IDs are 24 hexadecimal characters to remain compatible with existing clients. Existing nonunique blog/product slugs remain nonunique; their detail/update/delete operations select one matching record.

## Checks

```sh
npx tsc --noEmit
npm run test:db
npm run build
```

Database integration tests require `DATABASE_URL` and permission to create schemas. Each test creates a randomly named isolated schema, runs the real PostgreSQL migrations and queries, then drops only its own schema. Tests cover CRUD, constraints, search, pagination, SQL injection handling, relationship cleanup, import rollback, source preservation, and verification drift. They do not modify application tables.

### Create an administrator

Set `DATABASE_URL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `NEXTAUTH_SECRET`, and `NEXTAUTH_URL` in `.env`. Optionally set `ADMIN_EMAIL` to allow email sign-in as well.

```sh
npm run admin:create
```

This applies pending database migrations and creates the admin with a salted scrypt password hash. It never prints the password or overwrites an existing admin. Sign in at `/admin/login` with the username or optional email. Keep `.env` private; configure the same authentication secret and database in your deployment.

### Form submissions (Prisma)

Set `DATABASE_URL` to your PostgreSQL connection string, then run `npm install`,
`npm run db:migrate`, and `npm run db:generate`. The Prisma-backed SQL migration runner
owns schema changes in `prisma/migrations/<version>/migration.sql` and preserves
the existing migration history. Run `npm run db:migrate` to apply them; do not use `prisma db push` against this database.

Contact enquiries and job applications are stored with Prisma in `form_submissions`.
Administrators can review them at `/admin/enquiries` and `/admin/applications`,
including CV/portfolio links, and mark submissions reviewed or archived. These
endpoints require the existing admin session. Forms use the current site's API.
If `EMAIL_USER`, `EMAIL_PASS`, and `EMAIL_TO` are configured, a notification is also
sent; email failure does not discard a saved submission.

Database setup commands (`admin:create` and `db:migrate`) use `DATABASE_URL_UNPOOLED` when configured, then `DIRECT_URL`, then `DATABASE_URL`. The web app uses `DATABASE_URL` (the pooled Neon URL). Keep TLS parameters from the database provider. Both completed Prisma migrations and the legacy `schema_migrations` history are recognized, so setup does not recreate tables already deployed with Prisma. Existing admin passwords are left unchanged on repeated creation commands.
