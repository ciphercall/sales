import { useId } from "react";
import { toast } from "react-toastify";
import { FiCopy, FiRefreshCw } from "react-icons/fi";
import { EggButton, EggField } from "@/components/egg";

/**
 * Editable preview of the SMS body that will be blasted to the selected
 * dealers. `maxLength` is optional - when the backend enforces a hard limit the
 * form can pass it down, otherwise the counter simply warns about multi-part
 * delivery.
 */

const SMS_PART_LENGTH = 160;

const TEXTAREA_CLASS =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm leading-6 text-slate-900 shadow-sm transition placeholder:text-slate-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/30 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-primary-400 dark:focus:ring-primary-500/30 dark:disabled:bg-slate-800 dark:disabled:text-slate-400";

export default function SmsPreviewCard({
  value = "",
  onChange,
  loading = false,
  onRegenerate,
  disabled = false,
  maxLength = null,
}) {
  const textareaId = useId();
  const text = typeof value === "string" ? value : "";
  const length = text.length;
  const parts = length > 0 ? Math.ceil(length / SMS_PART_LENGTH) : 0;
  const isMultiPart = length > SMS_PART_LENGTH;

  const handleCopy = async () => {
    if (!text.trim()) {
      toast.info("There is nothing to copy yet.");
      return;
    }

    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        toast.success("SMS text copied to clipboard.");
        return;
      }

      toast.error("Clipboard is not available in this browser.");
    } catch (err) {
      console.error("[SmsPreviewCard] copy failed:", err);
      toast.error("Could not copy the SMS text.");
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <EggButton
          variant="outline"
          onClick={disabled || loading ? undefined : onRegenerate}
          disabled={disabled || loading}
        >
          {loading ? (
            <span
              aria-hidden="true"
              className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary-500 border-t-transparent"
            />
          ) : (
            <FiRefreshCw className="h-3.5 w-3.5" />
          )}
          Regenerate
        </EggButton>
        <EggButton
          variant="subtle"
          onClick={disabled ? undefined : handleCopy}
          disabled={!text.trim()}
        >
          <FiCopy className="h-3.5 w-3.5" />
          Copy
        </EggButton>
      </div>

      <EggField label="Message Body" htmlFor={textareaId}>
        <textarea
          id={textareaId}
          className={TEXTAREA_CLASS}
          rows={6}
          value={text}
          maxLength={maxLength || undefined}
          disabled={disabled}
          placeholder="The generated SMS body will appear here..."
          onChange={(event) => onChange?.(event.target.value)}
        />
      </EggField>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-slate-500 dark:text-slate-400">
          {length} characters{maxLength ? ` / ${maxLength}` : ""}
        </span>
        <span className="text-slate-500 dark:text-slate-400">
          {parts} SMS part{parts === 1 ? "" : "s"}
        </span>
      </div>

      {isMultiPart ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
          This message will be sent as a multi-part SMS.
        </p>
      ) : null}

      <p className="text-[11px] leading-5 text-slate-400 dark:text-slate-500">
        Longer messages are split into {SMS_PART_LENGTH} character parts by the
        gateway, so multi-part SMS is expected for long tender bodies.
      </p>
    </div>
  );
}
