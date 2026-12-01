import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]";
import Keyword from "../../../models/Keyword";

export default async function handler(req, res) {
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && !(await getServerSession(req, res, authOptions))) {
      return res.status(401).json({ message: "Administrator sign-in required" });
    }
    
    const {slug} = req.query
    if (req.method === 'GET') {
      try {
        const keywords = await Keyword.get({slug: slug});

        return res.status(200).json(keywords);
      } catch (error) {
        return res.status(500).json({ message: 'Failed to fetch blogs', error: error.message });
      }
    } else if (req.method === 'PUT') {
      try {
        const updatedKeyword = await Keyword.update({ slug: slug }, req.body);
  
        if (!updatedKeyword) {
          return res.status(404).json({ message: 'Keyword not found' });
        }
  
        return res.status(200).json(updatedKeyword);
      } catch (error) {
        return res.status(500).json({ message: 'Failed to update Keyword', error: error.message });

      }} else if (req.method === 'DELETE') {
      try {
        const keywords = await Keyword.remove({slug: slug});

        return res.status(200).json(keywords);
      } catch (error) {
        return res.status(500).json({ message: 'Failed to delete Keyword', error: error.message });
      }
    } else {
      return res.status(405).json({ message: 'Method Not Allowed' });
    }
  }

  




// Do the same things for keyword
