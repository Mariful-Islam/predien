import NextAuth, { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { getPrisma } from "@/lib/prisma.cjs";
import { verifyPassword } from "@/lib/admin-auth.cjs";

export const authOptions: NextAuthOptions = {
  providers: [CredentialsProvider({
    name: "Admin credentials",
    credentials: { email: { label: "Email or username", type: "text" }, password: { label: "Password", type: "password" } },
    async authorize(credentials) {
      if (!credentials?.email || !credentials.password || credentials.password.length > 256) return null;
      const identifier = credentials.email.trim().toLowerCase();
      const rows = await getPrisma().$queryRawUnsafe("SELECT id, username, email, password_hash FROM admins WHERE username = $1 OR email = $1 LIMIT 1", identifier);
      const admin = rows[0];
      if (!admin || !verifyPassword(credentials.password, admin.password_hash)) return null;
      return { id: String(admin.id), name: admin.username, email: admin.email };
    },
  })],
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  secret: process.env.NEXTAUTH_SECRET,
  pages: { signIn: "/admin/login" },
};
export default NextAuth(authOptions);
