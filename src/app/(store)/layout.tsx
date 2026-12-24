import type { ReactNode } from "react";
import { StoreProvider } from "@/components/sites/bovant/store-context";
import { Storefront } from "@/components/sites/bovant/storefront";

export default function StoreLayout({ children }: { children: ReactNode }) {
  return <StoreProvider><Storefront>{children}</Storefront></StoreProvider>;
}
