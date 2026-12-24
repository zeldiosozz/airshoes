import { notFound } from "next/navigation";
import policies from "@/components/sites/bovant/catalog/policies.json";

type Handle = keyof typeof policies;
type Props = { params: Promise<{ handle: string }> };
export async function generateMetadata({ params }: Props) {
  const { handle } = await params;
  return { title: `${policies[handle as Handle]?.title ?? "Policy"} – AiryShoes` };
}
export default async function PolicyPage({ params }: Props) {
  const { handle } = await params;
  if (!Object.hasOwn(policies, handle)) notFound();
  const policy = policies[handle as Handle];
  return <main id="MainContent" className="bv-policy-page">
    <h1>{policy.title}</h1>
    <div className="bv-rich-text" dangerouslySetInnerHTML={{ __html: policy.body }} />
  </main>;
}
