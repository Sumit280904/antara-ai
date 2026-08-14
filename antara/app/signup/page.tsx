"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import GlassContainer from "@/components/ui/GlassContainer";
import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Something went wrong");
      }

      router.push("/login?registered=true");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center w-full min-h-[85vh] animate-in fade-in duration-700">
      <div className="w-full max-w-md mt-10">
        
        <Link href="/" className="inline-flex items-center gap-2 text-neutral-400 hover:text-white transition-colors mb-8 text-sm font-medium">
          <ArrowLeft size={16} /> Back to home
        </Link>

        <GlassContainer className="p-8 md:p-10 flex flex-col gap-8 w-full border-t border-t-2 border-t-primary-orange">
          <div className="flex flex-col items-center text-center gap-2">
            <div className="w-12 h-12 rounded-full bg-primary-orange/10 border border-primary-orange/20 flex items-center justify-center mb-2">
              <Sparkles size={24} className="text-primary-orange" />
            </div>
            <h1 className="text-3xl font-heading font-bold text-white tracking-tight">Create Account</h1>
            <p className="text-sm text-neutral-400">Start discovering your behavioral patterns.</p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-5 w-full">
            {error && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-xl text-sm text-center">
                {error}
              </div>
            )}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-neutral-400 tracking-wider uppercase">Full Name</label>
              <input 
                type="text" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="John Doe"
                required
                className="bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-neutral-600 focus:outline-none focus:border-primary-orange transition-all"
              />
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-neutral-400 tracking-wider uppercase">Email address</label>
              <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                required
                className="bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-neutral-600 focus:outline-none focus:border-primary-orange transition-all"
              />
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-neutral-400 tracking-wider uppercase">Password</label>
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a strong password"
                required
                className="bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-neutral-600 focus:outline-none focus:border-primary-orange transition-all"
              />
            </div>
            
            <button 
              type="submit"
              disabled={isLoading}
              className="w-full bg-primary-orange text-white font-semibold rounded-xl py-3 hover:bg-primary-orange-light transition-colors mt-2 text-center disabled:opacity-50"
            >
              {isLoading ? "Signing up..." : "Sign up"}
            </button>
          </form>

          <p className="text-center text-sm text-neutral-400">
            Already have an account? <Link href="/login" className="text-white font-medium hover:underline">Sign in</Link>
          </p>
        </GlassContainer>
      </div>
    </div>
  );
}
