import { redirect } from "next/navigation";
import { requirePolicy } from "@/lib/require-role";

// The seeded repository-intelligence subpages were removed: they presented
// test-seed rows and invented health/Bhavya scores as live intelligence.
// Real own-account data lives at /os/github (read-only GitHub integration).
export default async function RepositoriesPage() {
  await requirePolicy("/os/github");
  redirect("/os/github");
}
