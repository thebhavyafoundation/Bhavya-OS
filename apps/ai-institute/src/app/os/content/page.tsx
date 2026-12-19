import { requirePolicy } from "@/lib/require-role";
import { listContentItems } from "@/lib/content-register-repository";
import { ContentRegisterClient } from "./content-register-client";

export const metadata = {
  title: "Content Register | Bhavya Foundation",
  description:
    "Content OS register: ideas, platform variants, published URLs and audit history",
};

/**
 * /os/content — Content OS slice 1 register (draft PR #95 spec).
 * Role-gated server-side via route policy (admin/trustee/staff).
 * Read-mostly: manual state changes and published-URL entry only.
 * No scheduler, no posting API.
 */
export default async function ContentRegisterPage() {
  const user = await requirePolicy("/os/content");
  const items = await listContentItems();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-text-primary tracking-tight">
          Content Register
        </h1>
        <p className="text-sm text-text-tertiary mt-2">
          One idea → platform variants → published URL. States: IDEA →
          RESEARCH → DRAFT → REVIEW → APPROVED → PUBLISHED. Publishing is
          manual; record the URL here after posting. An item counts as
          published only with a real URL on a variant.
        </p>
      </div>
      <ContentRegisterClient initialItems={items} role={user.role} />
    </div>
  );
}
