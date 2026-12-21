import { PageLegale } from '@/components/PageLegale';
import { CGU } from '@/data/legal';

export default function Cgu() {
  return <PageLegale surtitre="GORETROC" titre="Conditions générales" sections={CGU} />;
}
