import { OfferDraftForm } from "@/components/OfferDraftForm";

export default async function EditOfferPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <OfferDraftForm offerId={id} />;
}
