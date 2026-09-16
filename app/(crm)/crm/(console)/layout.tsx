import { CrmChrome } from "@/components/crm-chrome";

export default function CrmAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <CrmChrome>{children}</CrmChrome>;
}
