import { signOut, useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { HiOutlineLogout } from "react-icons/hi";
export default function AdminHeader() {
  const { data } = useSession();
  return <header className="flex min-h-20 items-center justify-between gap-4 border-b border-stone-200">
    <p className="text-xs text-stone-400">Workspace <span className="mx-3">/</span><span className="text-stone-700">Content management</span></p>
    <div className="flex items-center gap-3"><span className="hidden text-xs text-stone-500 sm:block">{data?.user?.name}</span><Button variant="ghost" size="sm" onClick={() => signOut({ callbackUrl: "/admin/login" })}><HiOutlineLogout /><span className="hidden sm:inline">Sign out</span></Button></div>
  </header>;
}
