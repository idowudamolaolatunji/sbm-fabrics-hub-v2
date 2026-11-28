import { PolicyPage, policyMetadata } from "@/components/policy-page";
import { DELIVERY } from "@/lib/policies";

export const dynamic = "force-dynamic";

export const metadata = policyMetadata(DELIVERY);

export default function Page() {
  return <PolicyPage policy={DELIVERY} />;
}
