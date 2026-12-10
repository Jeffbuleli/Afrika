import { notFound } from "next/navigation";
import { SupportPaymentStatus } from "@/components/support/SupportPaymentStatus";
import { isLocale, type Locale } from "@/lib/i18n";

type Props = { params: Promise<{ locale: string; depositId: string }> };

export default async function SupportPaymentPage({ params }: Props) {
  const { locale: raw, depositId } = await params;
  if (!isLocale(raw) || !depositId) notFound();
  const locale = raw as Locale;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <SupportPaymentStatus locale={locale} depositId={depositId} />
    </div>
  );
}