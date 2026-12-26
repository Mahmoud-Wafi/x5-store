"use client";
import { Button } from "@/components/ui/Button";
export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-md p-10 text-center" role="alert">
      <h2 className="mb-2 text-xl">حصلت مشكلة في لوحة التحكم</h2>
      <p className="mb-5 text-sm text-ink-muted">{error.message}</p>
      <Button onClick={reset}>حاول تاني</Button>
    </div>
  );
}
