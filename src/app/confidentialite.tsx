import { PageLegale } from '@/components/PageLegale';
import { CONFIDENTIALITE } from '@/data/legal';

export default function Confidentialite() {
  return <PageLegale surtitre="VOS DONNÉES" titre="Confidentialité" sections={CONFIDENTIALITE} />;
}
