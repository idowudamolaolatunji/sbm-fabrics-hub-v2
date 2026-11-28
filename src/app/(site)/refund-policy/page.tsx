import { PolicyPage, policyMetadata } from "@/components/policy-page";
import { REFUNDS } from "@/lib/policies";

export const dynamic = "force-dynamic";

export const metadata = policyMetadata(REFUNDS);

export default function Page() {
  return <PolicyPage policy={REFUNDS} />;
}
