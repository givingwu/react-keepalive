import { PageContainer, ProSkeleton } from '@ant-design/pro-components';

export default function Loading() {
  return (
    <PageContainer>
      <ProSkeleton type="descriptions" />
    </PageContainer>
  );
}
