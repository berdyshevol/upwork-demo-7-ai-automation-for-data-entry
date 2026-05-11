"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function MockPortalLogin() {
  const router = useRouter();
  const [user, setUser] = useState("demo");
  const [pass, setPass] = useState("demo");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/mock-portal/api/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ user, pass }),
    });
    setBusy(false);
    if (!res.ok) {
      setError("Invalid credentials. Use demo / demo.");
      return;
    }
    const { challenge } = (await res.json()) as { challenge: string };
    router.push(`/mock-portal/2fa?c=${encodeURIComponent(challenge)}`);
  }

  return (
    <div className="max-w-md mx-auto card mt-6">
      <div className="mb-4">
        <div className="text-xs uppercase tracking-wider text-slate-400">
          County Records Portal · STAGING
        </div>
        <h1 className="text-xl font-semibold mt-1">Sign in</h1>
        <p className="text-sm text-slate-400 mt-1">
          This is a self-contained mock of the target portal. Hard-coded
          credentials below.
        </p>
      </div>
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label className="label">Username</label>
          <input
            className="input"
            value={user}
            onChange={(e) => setUser(e.target.value)}
          />
        </div>
        <div>
          <label className="label">Password</label>
          <input
            type="password"
            className="input"
            value={pass}
            onChange={(e) => setPass(e.target.value)}
          />
        </div>
        {error && <div className="text-sm text-rose-400">{error}</div>}
        <button className="btn-primary w-full" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
        <div className="text-xs text-slate-500 pt-2">
          Hint: <code className="text-slate-300">demo / demo</code>
        </div>
      </form>
    </div>
  );
}
