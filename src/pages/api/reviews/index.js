import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]";
import Review from "../../../models/Review";

export default async function handler(req, res) {
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && !(await getServerSession(req, res, authOptions))) {
      return res.status(401).json({ message: "Administrator sign-in required" });
    }
    if (req.method === 'GET') {
      try {
        const reviews = await Review.list();
        return res.status(200).json(reviews);
      } catch (error) {
        return res.status(500).json({ message: 'Failed to fetch reviews', error: error.message });
      }
    } else if (req.method === 'POST') {
      try {
        const review = await Review.create(req.body);
        return res.status(201).json(review);
      } catch (error) {
        return res.status(500).json({ message: 'Failed to create review post', error: error.message });
      }
    } else {
      return res.status(405).json({ message: 'Method Not Allowed' });
    }
  }
  