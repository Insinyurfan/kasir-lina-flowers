import { RetailCartProvider } from "@/lib/RetailCartProvider";

export default function TokoLayout({ children }: { children: React.ReactNode }) {
  return <RetailCartProvider>{children}</RetailCartProvider>;
}
