import { useActiveEffect, useKeepAliveRef } from '@feoe/react-keepalive';
import { Alert, Button, Card, Space, Tag, Typography } from 'antd';
import { useEffect, useState } from 'react';

const { Text } = Typography;

// 列表页面组件
export const ListPage = ({ pageId }: { pageId: string }) => {
  const [items] = useState(() =>
    Array.from({ length: 100 }, (_, i) => `Item ${i + 1}`),
  );
  const { refresh, destroy, getCacheKeys, getCacheSize } = useKeepAliveRef();

  // 组件创建和销毁
  useEffect(() => {
    console.log(`📦 ListPage ${pageId} 组件被创建`);

    return () => {
      console.log(`🗑️ ListPage ${pageId} 组件被销毁`);
    };
  }, [pageId]);

  useActiveEffect(() => {
    console.log(`🟢 into ListPage ${pageId}`);

    return () => {
      console.log(`🔴 into ListPage ${pageId}`);
    };
  });

  return (
    <Card
      title={`列表页面 ${pageId.toUpperCase()}`}
      style={{ margin: '16px 0' }}
    >
      <Space direction="vertical" style={{ width: '100%' }} size="middle">
        <Alert
          message="滚动位置保持"
          description="滚动列表然后切换到其他页面，再回来时滚动位置会被保持"
          type="info"
        />

        {/* 缓存信息 */}
        <div>
          <Text strong>缓存信息: </Text>
          <Tag color="blue">缓存数量: {getCacheSize()}</Tag>
          <Tag color="green">缓存列表: {getCacheKeys().join(', ')}</Tag>
        </div>

        {/* 滚动列表 */}
        <div
          style={{
            height: '200px',
            overflow: 'auto',
            border: '1px solid #d9d9d9',
            padding: '8px',
          }}
        >
          {items.map(item => (
            <div
              key={item}
              style={{ padding: '8px', borderBottom: '1px solid #f0f0f0' }}
            >
              {item}
            </div>
          ))}
        </div>

        <Space>
          <Button onClick={() => refresh()} type="primary">
            刷新当前页面
          </Button>
          <Button onClick={() => destroy()} danger>
            销毁当前缓存
          </Button>
        </Space>
      </Space>
    </Card>
  );
};
