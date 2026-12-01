import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]";
import Topic from "../../../models/Topic";

export default async function handler(req, res) {
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && !(await getServerSession(req, res, authOptions))) {
      return res.status(401).json({ message: "Administrator sign-in required" });
    }
    if (req.method === 'GET') {
      try {
        const topics = await Topic.list();
        return res.status(200).json(topics);
      } catch (error) {
        return res.status(500).json({ message: 'Failed to fetch topics', error: error.message });
      }
    } else if (req.method === 'POST') {
      try {
        const topic = await Topic.create(req.body);
        return res.status(201).json(topic);
      } catch (error) {
        return res.status(500).json({ message: 'Failed to create blog topic', error: error.message });
      }
    } else {
      return res.status(405).json({ message: 'Method Not Allowed' });
    }
  }
  