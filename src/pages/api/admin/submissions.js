import { listQuery, PAGE_SIZE } from "@/lib/list-page";
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../auth/[...nextauth]';
import { getPrisma } from '@/lib/prisma.cjs';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!(await getServerSession(req, res, authOptions))) return res.status(401).json({ message: 'Administrator sign-in required' });
  try {
    const prisma = getPrisma();
    if (req.method === 'GET') {
      if (!['contact', 'application'].includes(req.query.kind)) return res.status(400).json({ message: 'Invalid submission type' });
      const { page, search, filter, order } = listQuery(req.query);
      const where = {
        kind: req.query.kind,
        ...(['new', 'reviewed', 'archived'].includes(filter) ? { status: filter } : {}),
        ...(search ? { OR: ['name', 'email', 'subject', 'message', 'jobTitle'].map(field => ({
          [field]: { contains: search.replace(/[\\%_]/g, '\\$&'), mode: 'insensitive' },
        })) } : {}),
      };
      const [items, total] = await prisma.$transaction([
        prisma.submission.findMany({ where, orderBy: [{ createdAt: order }, { id: 'asc' }], take: PAGE_SIZE, skip: (page - 1) * PAGE_SIZE }),
        prisma.submission.count({ where }),
      ]);
      return res.status(200).json({ items, total });
    }
    if (req.method === 'PATCH') {
      const { id, status } = req.body || {};
      if (typeof id !== 'string' || !['new', 'reviewed', 'archived'].includes(status)) return res.status(400).json({ message: 'Invalid submission status' });
      await prisma.submission.update({ where: { id }, data: { status } });
      return res.status(200).json({ message: 'Status updated' });
    }
    res.setHeader('Allow', 'GET, PATCH');
    return res.status(405).json({ message: 'Method not allowed' });
  } catch (error) {
    if (error.code === 'P2025') return res.status(404).json({ message: 'Submission not found' });
    console.error('Submission admin request failed', error.code || error.name);
    return res.status(500).json({ message: 'Unable to load or update submissions' });
  }
}
