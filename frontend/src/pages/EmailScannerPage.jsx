import { Mail } from "lucide-react";
import { useState } from "react";

import { scanEmail } from "@/api/sentinelApi";
import { ScanShell } from "@/components/scans/ScanShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { useToast } from "@/components/ui/ToastProvider";
import { demoEmails } from "@/demo/demoData";

export default function EmailScannerPage() {
  const [form, setForm] = useState({
    sender: "",
    subject: "",
    content: "",
    attachments: "",
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const { notify } = useToast();

  const update = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setResult(null);

    try {
      const response = await scanEmail({
        sender: form.sender || null,
        subject: form.subject || null,
        content: form.content,
        attachments: form.attachments
          .split(",")
          .map((attachment) => attachment.trim())
          .filter(Boolean),
      });
      setResult(response);
      notify({ title: "Email scan complete", message: response.threat_type, type: "success" });
    } catch (error) {
      notify({ title: "Email scan failed", message: error.message, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="NLP phishing detection"
        title="Email Scanner"
        description="Inspect sender identity, urgent language, malicious links, risky attachments, and investment-scam claims."
      />
      <ScanShell
        result={result}
        loading={loading}
        onDownload={() => notify({ title: "Report downloaded", type: "success" })}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-sky-400/10">
            <Mail className="h-6 w-6 text-sky-300" aria-hidden="true" />
          </div>
          <div className="flex flex-wrap gap-2">
            {demoEmails.slice(0, 4).map((sample) => (
              <button
                key={`${sample.sender}-${sample.subject}`}
                type="button"
                onClick={() =>
                  setForm({
                    sender: sample.sender,
                    subject: sample.subject,
                    content: sample.content,
                    attachments: sample.attachments.join(", "),
                  })
                }
                className="rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-sky-400/10 hover:text-sky-100"
              >
                {sample.label}
              </button>
            ))}
          </div>
          <Field label="Sender" value={form.sender} onChange={update("sender")} placeholder="alerts@example.com" />
          <Field label="Subject" value={form.subject} onChange={update("subject")} placeholder="Urgent account verification" />
          <div>
            <label htmlFor="content" className="text-sm font-medium text-slate-200">
              Email content
            </label>
            <textarea
              id="content"
              value={form.content}
              onChange={update("content")}
              required
              minLength={20}
              rows={8}
              className="mt-2 w-full resize-none rounded-lg border border-white/10 bg-white/[0.04] px-3 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-sky-300/60 focus:ring-2 focus:ring-sky-300/20"
              placeholder="Paste the suspicious email body..."
            />
          </div>
          <Field
            label="Attachments"
            value={form.attachments}
            onChange={update("attachments")}
            placeholder="invoice.zip, kyc_form.pdf"
          />
          <button type="submit" disabled={loading} className="primary-button w-full">
            {loading ? "Scanning email..." : "Scan email"}
          </button>
        </form>
      </ScanShell>
    </>
  );
}

function Field({ label, value, onChange, placeholder }) {
  const id = label.toLowerCase().replaceAll(" ", "-");
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium text-slate-200">
        {label}
      </label>
      <input
        id={id}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="mt-2 w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-sky-300/60 focus:ring-2 focus:ring-sky-300/20"
      />
    </div>
  );
}
