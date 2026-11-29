"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui";
import { loadSample } from "@/lib/store";
import { cn } from "@/lib/format";

export function SampleButton({ className, size = "lg", dark }: { className?: string; size?: "md" | "lg"; dark?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="ghost"
      size={size}
      loading={busy}
      className={cn("h-auto min-h-12 flex-wrap py-2", dark && "bg-white/5 text-white ring-white/15 hover:bg-white/10", className)}
      onClick={() => {
        setBusy(true);
        loadSample();
        router.push("/dashboard");
      }}
    >
      {!busy && <Sparkles className="size-4 text-save" />}
      Load sample company data <span className={cn("num text-xs", dark ? "text-white/60" : "text-slate-500")}>($42,800/yr waste demo)</span>
    </Button>
  );
}
