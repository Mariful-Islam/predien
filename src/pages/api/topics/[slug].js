import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]";
import Topic from "../../../models/Topic";

export default async function handler(req, res) {
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && !(await getServerSession(req, res, authOptions))) {
      return res.status(401).json({ message: "Administrator sign-in required" });
    }
    
    const {slug} = req.query
    if (req.method === 'GET') {
      try {
        const topic = await Topic.get({slug: slug});

        return res.status(200).json(topic);
      } catch (error) {
        return res.status(500).json({ message: 'Failed to fetch topic', error: error.message });
      }
    } else if (req.method === 'PUT') {
      try {
        const updatedTopic = await Topic.update({ slug: slug }, req.body);
  
        if (!updatedTopic) {
          return res.status(404).json({ message: 'Topic not found' });
        }
  
        return res.status(200).json(updatedTopic);
      } catch (error) {
        if (error.meta?.code === "23514") return res.status(400).json({ message: "Choose a parent that keeps the category tree within three levels and creates no cycle." });
        return res.status(500).json({ message: "Unable to save category" });
      }
    } else if (req.method === 'DELETE') {
      try {
        const result = await Topic.remove({slug: slug});

        return res.status(200).json(result);
      } catch (error) {
        return res.status(500).json({ message: 'Failed to delete topic', error: error.message });
      }
    } else {
      return res.status(405).json({ message: 'Method Not Allowed' });
    }
  }

  