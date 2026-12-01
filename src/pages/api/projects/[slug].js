import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]";
import Project from "../../../models/Project"

export default async function handler(req, res) {
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && !(await getServerSession(req, res, authOptions))) {
      return res.status(401).json({ message: "Administrator sign-in required" });
    }

    const {slug} = req.query
    if (req.method === 'GET') {
      try {
        const projects = await Project.get({slug: slug});

        return res.status(200).json(projects);
      } catch (error) {
        return res.status(500).json({ message: 'Failed to fetch projects', error: error.message });
      }
    } else if (req.method === 'PUT') {
      try {
        const updatedProject = await Project.update({ slug: slug }, req.body);
  
        if (!updatedProject) {
          return res.status(404).json({ message: 'Project not found' });
        }
  
        return res.status(200).json(updatedProject);
      } catch (error) {
        return res.status(500).json({ message: 'Failed to update project', error: error.message });
      }
    } else if (req.method === 'DELETE') {
      try {
        const projects = await Project.remove({slug: slug});

        return res.status(200).json(projects);
      } catch (error) {
        return res.status(500).json({ message: 'Failed to delte projects', error: error.message });
      }
    } else {
      return res.status(405).json({ message: 'Method Not Allowed' });
    }
  }
  