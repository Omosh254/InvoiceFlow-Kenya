// src/app/page.jsx
"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";
import { PageLoader } from "@/components/ui";

export default function RootPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    router.replace(user ? "/dashboard" : "/");
  }, [user, loading]);

  // Show landing page directly for unauthenticated users (handled by Next.js static render)
  if (!loading && !user) {
    // Import and render landing inline
    const Landing = require("./landing/page").default;
    return <Landing />;
  }

  return <PageLoader />;
}
