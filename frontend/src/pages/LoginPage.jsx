import { LockKeyhole } from "lucide-react";
import { useState } from "react";
import { useHistory } from "react-router-dom";

import { useToast } from "@/components/ui/ToastProvider";

export default function LoginPage() {
  const [form, setForm] = useState({ email: "", password: "" });
  const history = useHistory();
  const { notify } = useToast();

  const submit = (event) => {
    event.preventDefault();
    localStorage.setItem("sentinel:lastLogin", new Date().toISOString());
    notify({ title: "Session ready", message: "Analyst workspace opened.", type: "success" });
    history.push("/dashboard");
  };

  return (
    <div className="flex min-h-[calc(100vh-2.5rem)] items-center justify-center">
      <form onSubmit={submit} className="dashboard-card dashboard-enter w-full max-w-md space-y-5">
        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-sky-400/10">
          <LockKeyhole className="h-6 w-6 text-sky-300" aria-hidden="true" />
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-sky-300/80">Secure access</p>
          <h1 className="mt-2 text-2xl font-semibold text-white">Analyst login</h1>
          <p className="mt-2 text-sm text-slate-400">Open the SOC workspace for scan review and reporting.</p>
          <p className="mt-3 rounded-lg border border-sky-300/20 bg-sky-400/10 px-3 py-2 text-xs text-sky-100">
            Demo credentials: analyst@sebi.local / sentinel-demo
          </p>
        </div>
        <div>
          <label htmlFor="email" className="text-sm font-medium text-slate-200">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            value={form.email}
            onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
            className="mt-2 w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-3 text-sm text-white outline-none focus:border-sky-300/60"
          />
        </div>
        <div>
          <label htmlFor="password" className="text-sm font-medium text-slate-200">
            Password
          </label>
          <input
            id="password"
            type="password"
            required
            value={form.password}
            onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
            className="mt-2 w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-3 text-sm text-white outline-none focus:border-sky-300/60"
          />
        </div>
        <button type="submit" className="primary-button w-full">Sign in</button>
      </form>
    </div>
  );
}
