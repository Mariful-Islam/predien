// Shared by the API repositories and the one-time MongoDB importer.
const entities = {
  Application: { table: 'applications', fields: ['name', 'slug', 'email', 'phone', 'address', 'department', 'university', 'cover_letter', 'post_date'], required: ['name', 'slug', 'email', 'phone', 'address', 'department', 'university', 'cover_letter'] },
  Category: { table: 'categories', fields: ['name', 'slug', 'description', 'meta', 'createdAt', 'updatedAt'], required: ['name', 'slug'], timestamps: true },
  Topic: { table: 'topics', fields: ['name', 'slug', 'short_description', 'parent', 'meta', 'createdAt', 'updatedAt'], required: ['name', 'slug'], timestamps: true, refs: ['parent'] },
  Keyword: { table: 'keywords', fields: ['name', 'slug', 'meta', 'createdAt', 'updatedAt'], required: ['name', 'slug'], timestamps: true },
  Blog: { table: 'blogs', fields: ['title', 'slug', 'description', 'meta', 'date', 'category', 'topic', 'keywords', 'image'], required: ['title', 'slug', 'description'], refs: ['category', 'topic'] },
  Job: { table: 'jobs', fields: ['job_title', 'slug', 'description', 'salary_range', 'vacancy', 'duration', 'location', 'post_date', 'meta'], required: ['job_title', 'slug', 'description', 'salary_range', 'vacancy', 'duration', 'location'] },
  Project: { table: 'projects', fields: ['project_name', 'slug', 'brief', 'description', 'type', 'post_date', 'meta'], required: ['project_name', 'slug', 'brief', 'description', 'type'] },
  Product: { table: 'products', fields: ['name', 'slug', 'description', 'type', 'meta'] },
  Review: { table: 'reviews', fields: ['name', 'position', 'review', 'star', 'location', 'meta', 'createdAt', 'updatedAt'], required: ['name', 'position', 'review', 'star', 'location'], timestamps: true },
};
module.exports = { entities };
