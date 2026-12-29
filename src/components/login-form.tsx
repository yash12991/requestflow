"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error?.message ?? "Unable to sign in");
      router.replace("/dashboard");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to sign in");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="login-layout">
      <section className="login-panel">
        <Link className="brand" href="/">
          {" "}
          <span className="brand-mark">R</span> RequestFlow
        </Link>
        <div className="login-content">
          <p className="eyebrow">YOUR WORKPLACE, IN FLOW</p>
          <h1>Welcome back</h1>
          <p className="muted">
            Sign in to manage requests and keep work moving.
          </p>
          <form onSubmit={submit} className="form-stack">
            <label>
              Email address
              <input
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>
            <label>
              Password
              <div className="password-field">
                <input
                  type={show ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="text-button"
                  onClick={() => setShow(!show)}
                >
                  {show ? "Hide" : "Show"}
                </button>
              </div>
            </label>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <Button disabled={busy}>{busy ? "Signing in…" : "Sign in"}</Button>
          </form>
          <div className="demo">
            <strong>Developer note — Demo credentials</strong>
            <p>
              <strong>Creator:</strong> <code>employee@example.com</code> /{" "}
              <code>employee2@example.com</code>
            </p>
            <p>
              <strong>Reviewer:</strong> <code>manager@example.com</code>
            </p>
            <p>
              <strong>Password:</strong> <code>RequestFlow@123</code>
            </p>
            <p>Public evaluation accounts only — not for real data.</p>
          </div>
        </div>
        <p className="login-footer">Internal requests, handled clearly.</p>
      </section>
      <aside className="login-aside">
        <div>
          <span className="aside-icon">↗</span>
          <p className="eyebrow">ONE PLACE FOR REQUESTS</p>
          <h2>
            Less chasing.
            <br />
            More clarity.
          </h2>
          <p>
            From a new laptop to a leave request, keep every decision moving in
            the right direction.
          </p>
          <div className="aside-line" />
          <small>REQUESTFLOW / INTERNAL WORKSPACE</small>
        </div>
      </aside>
    </main>
  );
}
