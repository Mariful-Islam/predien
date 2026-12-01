import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]";
import Blog from "../../../models/Blog";

export default async function handler(req, res) {
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && !(await getServerSession(req, res, authOptions))) {
      return res.status(401).json({ message: "Administrator sign-in required" });
    }
    const {slug} = req.query
    if (req.method === 'GET') {
      try {
        const blogs = await Blog.get({slug: slug}, { populateTopic: true }); // Populate the topic field with its title

        return res.status(200).json(blogs);
      } catch (error) {
        return res.status(500).json({ message: 'Failed to fetch blogs', error: error.message });
      }
    }else if (req.method === 'PUT') {
      try {
        const updatedBlog = await Blog.update({ slug: slug }, req.body);
  
        if (!updatedBlog) {
          return res.status(404).json({ message: 'Blog not found' });
        }
  
        return res.status(200).json(updatedBlog);
      } catch (error) {
        return res.status(500).json({ message: 'Failed to update project', error: error.message });
      }
    } else if (req.method === 'DELETE') {
      try {
        const blogs = await Blog.remove({slug: slug});

        return res.status(200).json(blogs);
      } catch (error) {
        return res.status(500).json({ message: 'Failed to delte blog', error: error.message });
      }
    } else {
      return res.status(405).json({ message: 'Method Not Allowed' });
    }
  }
  