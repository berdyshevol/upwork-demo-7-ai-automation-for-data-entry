"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function TwoFAInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const challenge = sp.get("c") ?? "";
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/mock-portal/api/2fa", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ challenge, code }),
    });
    setBusy(false);
    if (!res.ok) {
      setError("Invalid code. The static demo code is 123456.");
      return;
    }
    router.push("/mock-portal/case/1001");
  }

  return (
    <div className="max-w-md mx-auto card mt-6">
      <div className="mb-4">
        <div className="text-xs uppercase tracking-wider text-slate-400">
          Two-factor authentication
        </div>
        <h1 className="text-xl font-semibold mt-1">Enter code</h1>
        <p className="text-sm text-slate-400 mt-1">
          A 6-digit code would normally be SMS-delivered. For the demo it is
          static.
        </p>
      </div>
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label className="label">Verification code</label>
          <input
            className="input tracking-[0.5em] text-center"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="••••••"
            maxLength={6}
          />
        </div>
        {error && <div className="text-sm text-rose-400">{error}</div>}
        <button className="btn-primary w-full" disabled={busy}>
          {busy ? "Verifying…" : "Verify"}
        </button>
        <div className="text-xs text-slate-500 pt-2">
          Hint: <code className="text-slate-300">123456</code>
        </div>
      </form>
    </div>
  );
}

export default function TwoFA() {
  return (
    <Suspense fallback={<div className="card max-w-md mx-auto mt-6">Loading…</div>}>
      <TwoFAInner />
    </Suspense>
  );
}
