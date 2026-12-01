import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]";
import Blog from "../../../models/Blog";

export default async function handler(req, res) {
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && !(await getServerSession(req, res, authOptions))) {
      return res.status(401).json({ message: "Administrator sign-in required" });
    }
    if (req.method === 'GET') {
      try {
        const blogs = await Blog.list();
        return res.status(200).json(blogs);
      } catch (error) {
        return res.status(500).json({ message: 'Failed to fetch blogs', error: error.message });
      }
    } else if (req.method === 'POST') {
      try {
        const blog = await Blog.create(req.body);
        return res.status(201).json(blog);
      } catch (error) {
        return res.status(500).json({ message: 'Failed to create blog post', error: error.message });
      }
    } else {
      return res.status(405).json({ message: 'Method Not Allowed' });
    }
  }
  