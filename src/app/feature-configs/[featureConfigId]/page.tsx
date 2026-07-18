import { FeatureConfigDetailView } from "@/components/feature-configs/feature-config-detail-view";

interface PageProps {
  params: Promise<{ featureConfigId: string }>;
}

export default async function FeatureConfigDetailPage({ params }: PageProps) {
  const { featureConfigId } = await params;

  return <FeatureConfigDetailView featureConfigId={featureConfigId} />;
}
