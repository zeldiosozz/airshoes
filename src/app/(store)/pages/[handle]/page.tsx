import { notFound } from "next/navigation";
import { ContactForm } from "@/components/sites/bovant/store-forms";

export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  return { title: `${handle === "contact" ? "Contact" : "Powered by Shopify"} – AiryShoes` };
}

export default async function ContentPage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  if (handle === "contact") return <main id="MainContent" className="bv-contact-page">
    <h1 className="bv-page-title">Contact</h1><ContactForm />
  </main>;
  if (handle === "shopify") return <main id="MainContent" className="bv-policy-page">
    <h1>Powered by Shopify</h1><div className="bv-rich-text"><p>The original AiryShoes storefront is powered by Shopify. This standalone storefront runs locally on Next.js.</p></div>
  </main>;
  notFound();
}
