import { PolicyPage, policyMetadata } from "@/components/policy-page";
import { TERMS } from "@/lib/policies";

export const dynamic = "force-dynamic";

export const metadata = policyMetadata(TERMS);

export default function Page() {
  return <PolicyPage policy={TERMS} />;
}
