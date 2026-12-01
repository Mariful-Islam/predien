import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]";
import Product from '../../../models/Product'

export default async function handler(req, res) {
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && !(await getServerSession(req, res, authOptions))) {
      return res.status(401).json({ message: "Administrator sign-in required" });
    }
    if (req.method === 'GET') {
      try {
        const {type} = req.query
        if(type){
          const products = await Product.list({type}, { exclude: ["description"] });
          return res.status(200).json(products);
        }else{
          const projects = await Product.list({}, { exclude: ["description"] });
          return res.status(200).json(projects);
        }
        
      } catch (error) {
        return res.status(500).json({ message: 'Failed to fetch products', error: error.message });
      }
    } else if (req.method === 'POST') {
      try {
        const product = await Product.create(req.body);
        return res.status(201).json(product);
      } catch (error) {
        return res.status(500).json({ message: 'Failed to create product', error: error.message });
      }
    } else {
      return res.status(405).json({ message: 'Method Not Allowed' });
    }
  }
  