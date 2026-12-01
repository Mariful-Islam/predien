import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]";
import Job from "../../../models/Job";

export default async function handler(req, res) {
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && !(await getServerSession(req, res, authOptions))) {
      return res.status(401).json({ message: "Administrator sign-in required" });
    }
    
    const {slug} = req.query
    if (req.method === 'GET') {
      try {
        const jobs = await Job.get({slug: slug});

        return res.status(200).json(jobs);
      } catch (error) {
        return res.status(500).json({ message: 'Failed to fetch blogs', error: error.message });
      }
    } else if (req.method === 'PUT') {
      try {
        const updatedJob = await Job.update({ slug: slug }, req.body);
  
        if (!updatedJob) {
          return res.status(404).json({ message: 'Job not found' });
        }
  
        return res.status(200).json(updatedJob);
      } catch (error) {
        return res.status(500).json({ message: 'Failed to update job', error: error.message });

      }} else if (req.method === 'DELETE') {
      try {
        const jobs = await Job.remove({slug: slug});

        return res.status(200).json(jobs);
      } catch (error) {
        return res.status(500).json({ message: 'Failed to delte blog', error: error.message });
      }
    } else {
      return res.status(405).json({ message: 'Method Not Allowed' });
    }
  }

  