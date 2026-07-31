import { ImageUp } from "lucide-react";
import { useState } from "react";

import { scanImage } from "@/api/sentinelApi";
import { ScanShell } from "@/components/scans/ScanShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { useToast } from "@/components/ui/ToastProvider";
import { demoAdvertisements } from "@/demo/demoData";

const transparentPng =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=";

export default function UploadPage() {
  const [file, setFile] = useState(null);
  const [ocrText, setOcrText] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const { notify } = useToast();

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!file) {
      notify({ title: "Select an image", message: "Upload a PNG or JPEG screenshot.", type: "error" });
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const response = await scanImage({ file, ocrText });
      setResult(response);
      notify({ title: "Image scan complete", message: response.threat_type, type: "success" });
    } catch (error) {
      notify({ title: "Image scan failed", message: error.message, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="OCR and image intelligence"
        title="Upload Scanner"
        description="Upload screenshots or suspicious investment creatives for OCR extraction and AI-assisted fraud analysis."
      />
      <ScanShell
        result={result}
        loading={loading}
        onDownload={() => notify({ title: "Report downloaded", type: "success" })}
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-sky-400/10">
            <ImageUp className="h-6 w-6 text-sky-300" aria-hidden="true" />
          </div>
          <div className="flex flex-wrap gap-2">
            {demoAdvertisements.slice(0, 4).map((sample) => (
              <button
                key={sample.fileName}
                type="button"
                onClick={() => {
                  setOcrText(sample.ocrText);
                  setFile(new File([base64ToBytes(transparentPng)], sample.fileName, { type: "image/png" }));
                }}
                className="rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-sky-400/10 hover:text-sky-100"
              >
                {sample.label}
              </button>
            ))}
          </div>
          <label className="block rounded-lg border border-dashed border-sky-300/30 bg-sky-400/5 p-5 text-center transition hover:bg-sky-400/10">
            <input
              type="file"
              accept="image/png,image/jpeg"
              className="sr-only"
              onChange={(event) => setFile(event.target.files?.[0] || null)}
            />
            <span className="text-sm font-medium text-sky-100">
              {file ? file.name : "Choose PNG or JPEG image"}
            </span>
            <span className="mt-1 block text-xs text-slate-500">Maximum upload size: 8 MB</span>
          </label>
          <div>
            <label htmlFor="ocrText" className="text-sm font-medium text-slate-200">
              Optional OCR text
            </label>
            <textarea
              id="ocrText"
              value={ocrText}
              onChange={(event) => setOcrText(event.target.value)}
              rows={6}
              placeholder="Paste text visible in the screenshot when available..."
              className="mt-2 w-full resize-none rounded-lg border border-white/10 bg-white/[0.04] px-3 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-sky-300/60 focus:ring-2 focus:ring-sky-300/20"
            />
          </div>
          <button type="submit" disabled={loading} className="primary-button w-full">
            {loading ? "Scanning image..." : "Scan image"}
          </button>
        </form>
      </ScanShell>
    </>
  );
}

function base64ToBytes(base64) {
  const binary = window.atob(base64);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}
