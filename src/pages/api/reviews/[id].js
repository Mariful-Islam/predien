import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]";
import Review from "../../../models/Review";



export default async function handler(req, res) {
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && !(await getServerSession(req, res, authOptions))) {
      return res.status(401).json({ message: "Administrator sign-in required" });
    }
    const {id} = req.query

    console.log(id)
    if (req.method === 'GET') {
      try {
        const reviews = await Review.get({ _id: id });

        return res.status(200).json(reviews);
      } catch (error) {
        return res.status(500).json({ message: 'Failed to fetch reviews', error: error.message });
      }
    }else if (req.method === 'PUT') {
      try {
        const updatedreview = await Review.update({ _id: id }, req.body);
  
        if (!updatedreview) {
          return res.status(404).json({ message: 'review not found' });
        }
  
        return res.status(200).json(updatedreview);
      } catch (error) {
        return res.status(500).json({ message: 'Failed to update project', error: error.message });
      }
    } else if (req.method === 'DELETE') {
      try {
        const reviews = await Review.remove({_id: id});

        return res.status(200).json(reviews);
      } catch (error) {
        return res.status(500).json({ message: 'Failed to delte review', error: error.message });
      }
    } else {
      return res.status(405).json({ message: 'Method Not Allowed' });
    }
  }
  