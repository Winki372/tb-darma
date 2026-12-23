import KelolaShell from "@/components/KelolaShell";

export default function KelolaLayout({ children }: { children: React.ReactNode }) {
  return <KelolaShell>{children}</KelolaShell>;
}