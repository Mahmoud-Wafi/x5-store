"use client";
import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";
import { ToastProvider } from "@/components/ui/Toast";

/** reducedMotion="user": أي حركة transform/layout بتتلغي لو الجهاز طالب تقليل الحركة، والـopacity بتفضل. */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>{children}</ToastProvider>
    </MotionConfig>
  );
}
