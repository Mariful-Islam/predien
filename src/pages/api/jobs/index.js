import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]";
import Job from "../../../models/Job";

export default async function handler(req, res) {
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && !(await getServerSession(req, res, authOptions))) {
      return res.status(401).json({ message: "Administrator sign-in required" });
    }
    if (req.method === 'GET') {
      try {
        const jobs = await Job.list();
        return res.status(200).json(jobs);
      } catch (error) {
        return res.status(500).json({ message: 'Failed to fetch jobs', error: error.message });
      }
    } else if (req.method === 'POST') {
      try {
        const job = await Job.create(req.body);
        return res.status(201).json(job);
      } catch (error) {
        return res.status(500).json({ message: 'Failed to create blog job', error: error.message });
      }
    } else {
      return res.status(405).json({ message: 'Method Not Allowed' });
    }
  }
  