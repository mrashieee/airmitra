import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-paper" aria-hidden="true" />}>
      <AppShell />
    </Suspense>
  );
}
