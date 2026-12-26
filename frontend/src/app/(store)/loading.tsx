import { Container, Skeleton } from "@/components/ui";
export default function Loading() {
  return <Container className="py-10" ><Skeleton className="mb-6 h-10 w-64" /><Skeleton className="h-72" /></Container>;
}
