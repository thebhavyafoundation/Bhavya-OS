import { redirect } from "next/navigation";
import { requirePolicy } from "@/lib/require-role";

// See ../page.tsx — seeded repository detail removed; real data at /os/github.
export default async function RepositoryDetailPage() {
  await requirePolicy("/os/github");
  redirect("/os/github");
}
