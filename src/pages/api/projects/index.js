import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]";
import Project from "../../../models/Project"

export default async function handler(req, res) {
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && !(await getServerSession(req, res, authOptions))) {
      return res.status(401).json({ message: "Administrator sign-in required" });
    }
    if (req.method === 'GET') {
      try {
        const {type} = req.query
        if(type){
          const projects = await Project.list({type}, { exclude: ["description"] });
          return res.status(200).json(projects);
        }else{
          const projects = await Project.list({}, { exclude: ["description"] });
          return res.status(200).json(projects);
        }
        
      } catch (error) {
        return res.status(500).json({ message: 'Failed to fetch projects', error: error.message });
      }
    } else if (req.method === 'POST') {
      try {
        const project = await Project.create(req.body);
        return res.status(201).json(project);
      } catch (error) {
        return res.status(500).json({ message: 'Failed to create project', error: error.message });
      }
    } else {
      return res.status(405).json({ message: 'Method Not Allowed' });
    }
  }
  