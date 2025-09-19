import { Button, Card, Space, Typography } from 'antd';
import { Outlet, useNavigate } from 'react-router-dom';

export default function KeepAlivePageLayout() {
  console.log('into KeepAliveLayout render');

  const navigate = useNavigate();
  const routes = [
    { key: '/keepalive', label: '首页', color: '#678678' },
    { key: '/keepalive/form1', label: '表单页面1', color: '#1890ff' },
    { key: '/keepalive/form2', label: '表单页面2', color: '#52c41a' },
    { key: '/keepalive/list1', label: '列表页面1', color: '#faad14' },
    { key: '/keepalive/list2', label: '列表页面2', color: '#f759ab' },
    { key: '/keepalive/cache', label: '缓存管理', color: '#722ed1' },
  ];

  return (
    <div className="flex flex-col gap-2">
      <Typography.Title level={2}>KeepAlive Hooks 集成示例</Typography.Title>
      <Card style={{ marginBottom: 16 }}>
        <Space wrap>
          {routes.map(route => (
            <Button key={route.key} onClick={() => navigate(route.key)}>
              {route.label}
            </Button>
          ))}
        </Space>
      </Card>

      <Outlet />
    </div>
  );
}
