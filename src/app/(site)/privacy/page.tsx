import { PolicyPage, policyMetadata } from "@/components/policy-page";
import { PRIVACY } from "@/lib/policies";

export const dynamic = "force-dynamic";

export const metadata = policyMetadata(PRIVACY);

export default function Page() {
  return <PolicyPage policy={PRIVACY} />;
}
