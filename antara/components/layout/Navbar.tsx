"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { BrainCircuit, Activity, BookOpen, Settings, Home, Info, LogIn, MessageSquare, LogOut, User, Gamepad2 } from "lucide-react";

export default function Navbar() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  
  const isAuthenticated = status === "authenticated";

  const appLinks = [
    { name: "Dashboard", url: "/dashboard", icon: Activity },
    { name: "Journal", url: "/journal", icon: BookOpen },
    { name: "Insights", url: "/insights", icon: BrainCircuit },
    { name: "Games", url: "/games", icon: Gamepad2 },
    { name: "Partner", url: "/chat", icon: MessageSquare },
  ];

  const publicLinks = [
    { name: "Home", url: "/", icon: Home },
    { name: "About", url: "/about", icon: Info },
  ];

  // If user is authenticated, we generally want to show appLinks across all pages
  const activeLinks = isAuthenticated ? appLinks : publicLinks;

  return (
    <motion.nav 
      initial={{ y: -50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="fixed top-6 left-1/2 -translate-x-1/2 z-50 glass-pill px-2 py-2 flex items-center gap-2 w-max"
    >
      <div className="flex items-center space-x-1 border-r border-white/10 pr-2 mr-2">
        {activeLinks.map((link) => {
          const isActive = pathname === link.url;
          const Icon = link.icon;
          
          return (
            <Link
              key={link.name}
              href={link.url}
              className={`relative px-4 py-2 rounded-full text-sm font-medium transition-colors flex items-center gap-2
                ${isActive ? "text-white" : "text-neutral-400 hover:text-white"}`}
            >
              {isActive && (
                <motion.div
                  layoutId="navbar-indicator"
                  className="absolute inset-0 bg-white/10 rounded-full"
                  transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                />
              )}
              <Icon size={16} className={isActive ? "text-primary-orange" : "text-neutral-500"} />
              <span className="relative z-10 hidden sm:block">{link.name}</span>
            </Link>
          );
        })}
      </div>

      <div className="flex items-center space-x-2 px-1">
        {!isAuthenticated && status !== "loading" ? (
          <>
            <Link href="/login" className="px-4 py-2 text-sm font-medium text-neutral-300 hover:text-white transition-colors">
              Log in
            </Link>
            <Link href="/signup" className="px-4 py-2 text-sm font-bold bg-white text-black rounded-full hover:bg-neutral-200 transition-colors hidden sm:block">
              Get Started
            </Link>
          </>
        ) : isAuthenticated ? (
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-primary-orange hidden md:flex items-center gap-1.5">
              <User size={14} className="text-neutral-500" />
              {session?.user?.name?.split(' ')[0]}
            </span>
            <button 
              onClick={() => signOut({ callbackUrl: '/' })}
              className="px-4 py-2 text-sm font-medium text-neutral-300 hover:text-white transition-colors flex items-center gap-2"
            >
               <LogOut size={16} className="text-neutral-500" />
               <span className="hidden sm:block">Sign out</span>
            </button>
          </div>
        ) : null}
      </div>
    </motion.nav>
  );
}
