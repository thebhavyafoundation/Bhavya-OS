import type { Metadata } from "next";
import { AuthProvider } from "@/components/AuthProvider";
import { OsSidebar } from "@/components/OsSidebar";

export const metadata: Metadata = {
  title: "Bhavya OS | Bhavya Foundation",
  description:
    "The institutional operating system for Nature, Knowledge, Heritage and Community.",
};

export default function OsLayout({ children }: { children: React.ReactNode }) {
  // OsSidebar reads the session from components/AuthProvider, whose context
  // is NOT supplied by the root AppProviders tree (it carries a different
  // auth context). Without this provider useAuth() degrades to user: null
  // and every visitor — including signed-in admins — is denied. This matches
  // the pattern used by the dashboard and login layouts.
  return (
    <AuthProvider>
      <div
        className="dark min-h-screen flex"
        style={{
          background: "var(--color-forest-950)",
          color: "var(--color-brand-ivory)",
        }}
      >
        <OsSidebar />
        <main
          id="main-content"
          className="flex-1 ml-0 lg:ml-64 pt-[140px] lg:pt-[72px] min-h-screen"
        >
          {children}
        </main>
      </div>
    </AuthProvider>
  );
}
