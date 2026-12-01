import { signIn } from "next-auth/react";
import { useState } from "react";
import Link from "next/link";
import Head from "next/head";
import { useRouter } from "next/router";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { HiOutlineArrowRight, HiOutlineEye, HiOutlineEyeOff } from "react-icons/hi";

export default function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [show, setShow] = useState(false);
  const router = useRouter();
  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault(); setError(""); setPending(true);
    try {
      const result = await signIn("credentials", { email, password, redirect: false });
      if (!result?.ok || result.error) setError("We couldn’t sign you in. Check your username and password.");
      else await router.push("/admin");
    } catch { setError("Unable to connect. Please try again."); }
    finally { setPending(false); }
  };
  return <div className="admin-ui grid min-h-screen bg-[#f7f6f2] text-stone-900 lg:grid-cols-2">
    <Head><title>Sign in · Predien Studio</title></Head>
    <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#222b26] p-14 text-[#f6f5ed] lg:flex">
      <Link href="/" className="text-2xl font-semibold tracking-tighter">predien<span className="text-[#c8d7a4]">®</span></Link>
      <div className="relative z-10 max-w-lg"><p className="mb-7 text-xs uppercase tracking-[.25em] text-[#c8d7a4]">The studio workspace</p><h1 className="text-6xl font-medium leading-[1.08] tracking-[-.05em]">Good work.<br />Thoughtfully<br /><span className="font-serif italic text-[#c8d7a4]">managed.</span></h1><p className="mt-8 max-w-xs text-sm leading-7 text-stone-300">A considered space for your projects, stories, and everything you’re building next.</p></div>
      <div aria-hidden="true" className="absolute -right-40 bottom-16 h-96 w-96 rounded-full border-[60px] border-[#c8d7a4]/10" />
      <p className="text-xs tracking-wide text-stone-400">Predien / Content & operations</p>
    </aside>
    <div className="flex min-h-screen flex-col justify-between px-6 py-8 sm:px-16 lg:px-24">
      <Link href="/" className="text-sm text-stone-500">← Back to website</Link>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mx-auto w-full max-w-sm py-16">
        <div className="mb-10 flex h-12 w-12 items-center justify-center rounded-xl bg-stone-900 text-xl font-medium text-white">p.</div>
        <p className="mb-3 text-[11px] font-medium uppercase tracking-[.22em] text-stone-500">Administrator access</p>
        <h2 className="text-4xl font-medium tracking-[-.04em]">Welcome back.</h2>
        <p className="mb-9 mt-3 text-sm leading-6 text-stone-500">Sign in to your studio workspace.</p>
        <form onSubmit={handleSubmit} className="space-y-5" aria-busy={pending}>
          <div><label htmlFor="identity" className="mb-2 block text-sm font-medium">Email or username</label><Input id="identity" autoComplete="username" placeholder="Enter your email or username" value={email} onChange={e => setEmail(e.target.value)} required disabled={pending} /></div>
          <div><label htmlFor="password" className="mb-2 block text-sm font-medium">Password</label><div className="relative"><Input id="password" type={show ? "text" : "password"} autoComplete="current-password" placeholder="Enter your password" className="pr-12" value={password} onChange={e => setPassword(e.target.value)} required disabled={pending} /><Button type="button" variant="ghost" size="icon" className="absolute right-1 top-1" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)}>{show ? <HiOutlineEyeOff /> : <HiOutlineEye />}</Button></div></div>
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <Button type="submit" disabled={pending} className="w-full">{pending ? <><span className="spinner" /> Signing in…</> : <>Enter workspace <HiOutlineArrowRight /></>}</Button>
        </form>
        <p className="mt-6 text-center text-xs text-stone-400">Private workspace · Authorized team members only</p>
      </motion.div>
      <p className="text-xs text-stone-400">© {new Date().getFullYear()} Predien. Thoughtfully built.</p>
    </div>
  </div>;
}
