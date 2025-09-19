import { useActiveEffect } from '@feoe/react-keepalive';
import { Card, Typography } from 'antd';

const { Paragraph } = Typography;

// 主示例组件
export const KeepAliveExample = () => {
  useActiveEffect(() => {
    console.log('🟢 useActiveEffect 缓存管理页面激活 from /keepalive');

    return () => {
      console.log('🔴 useActiveEffect 缓存管理页面失活 from /keepalive');
    };
  });

  return (
    <Card title="测试指南" size="small">
      <Paragraph>
        <ol>
          <li>在"表单页面1"中填写表单内容，观察计数器</li>
          <li>切换到"表单页面2"，再切换回"表单页面1"</li>
          <li>注意表单内容被保持，计数器从离开时的数字继续</li>
          <li>在"列表页面"中滚动到中间位置</li>
          <li>切换到其他页面再回来，滚动位置被保持</li>
          <li>在"缓存管理"页面查看和管理所有缓存</li>
          <li>使用"刷新"和"销毁"按钮测试缓存控制</li>
        </ol>
      </Paragraph>
    </Card>
  );
};

export default function Page() {
  return <KeepAliveExample />;
}
