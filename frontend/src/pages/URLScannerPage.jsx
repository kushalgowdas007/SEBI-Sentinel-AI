import { Link2 } from "lucide-react";
import { useState } from "react";

import { scanUrl } from "@/api/sentinelApi";
import { ScanShell } from "@/components/scans/ScanShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { useToast } from "@/components/ui/ToastProvider";
import { demoUrls } from "@/demo/demoData";

export default function URLScannerPage() {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const { notify } = useToast();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setResult(null);

    try {
      const response = await scanUrl(url);
      setResult(response);
      notify({ title: "URL scan complete", message: response.threat_type, type: "success" });
    } catch (error) {
      notify({ title: "URL scan failed", message: error.message, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Phishing detection"
        title="URL Scanner"
        description="Analyze suspicious links for credential theft, impersonation, obfuscation, and investor fraud indicators."
      />
      <ScanShell
        result={result}
        loading={loading}
        onDownload={() => notify({ title: "Report downloaded", type: "success" })}
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-sky-400/10">
            <Link2 className="h-6 w-6 text-sky-300" aria-hidden="true" />
          </div>
          <div>
            <label htmlFor="url" className="text-sm font-medium text-slate-200">
              Suspicious URL
            </label>
            <input
              id="url"
              type="url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://example.com/verify"
              required
              className="mt-2 w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-sky-300/60 focus:ring-2 focus:ring-sky-300/20"
            />
            <div className="mt-3 flex flex-wrap gap-2">
              {demoUrls.slice(0, 4).map((sample) => (
                <button
                  key={sample.url}
                  type="button"
                  onClick={() => setUrl(sample.url)}
                  className="rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-sky-400/10 hover:text-sky-100"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>
          <button type="submit" disabled={loading} className="primary-button w-full">
            {loading ? "Scanning URL..." : "Scan URL"}
          </button>
        </form>
      </ScanShell>
    </>
  );
}
