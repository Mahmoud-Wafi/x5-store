"use client";
import { ErrorView } from "@/components/store/States";
export default function Error(p: { error: Error & { digest?: string }; reset: () => void }) { return <ErrorView {...p} />; }
