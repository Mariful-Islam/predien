import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]";
import Product from '../../../models/Product'

export default async function handler(req, res) {
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && !(await getServerSession(req, res, authOptions))) {
      return res.status(401).json({ message: "Administrator sign-in required" });
    }
    const {slug} = req.query
    if (req.method === 'GET') {
      console.log(slug)
      try {
        console.log('Connected to database');
        const product = await Product.get({slug: slug});
        console.log('Fetched product:', product);

        return res.status(200).json(product);
        
      } catch (error) {
        return res.status(500).json({ message: 'Failed to fetch projects', error: error.message });
      }
    } else if (req.method === 'PUT') {
      try {
        const updatedProduct = await Product.update({ slug: slug }, req.body);
  
        if (!updatedProduct) {
          return res.status(404).json({ message: 'Project not found' });
        }
  
        return res.status(200).json(updatedProduct);
      } catch (error) {
        return res.status(500).json({ message: 'Failed to update project', error: error.message });
      }
    } else if (req.method === 'DELETE') {
      try {
        const products = await Product.remove({slug: slug});

        return res.status(200).json(products);
      } catch (error) {
        return res.status(500).json({ message: 'Failed to delte projects', error: error.message });
      }
    } else {
      return res.status(405).json({ message: 'Method Not Allowed' });
    }
  }
  