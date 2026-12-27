import { useState } from "react";
import { Check, Copy } from "lucide-react";

interface Props {
  text: string;
  label?: string;
}

export default function CopyCodeButton({ text, label = "Copy" }: Props) {
  const [copied, setCopied] = useState(false);

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <button
      type="button"
      onClick={onCopy}
      className="inline-flex items-center gap-1.5 rounded-md border border-ds-border bg-ds-surface px-2.5 py-1 text-xs font-medium text-ds-fg transition hover:bg-ds-surface-hover"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-ds-success" />
          <span>Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5 text-ds-muted" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
