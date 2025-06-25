import {
	useActivated,
	useDeactivated,
	useKeepAlive,
} from "@feoe/react-keepalive";
import { Card, Typography, Divider, Alert } from "antd";

const { Text, Paragraph } = Typography;

// 主示例组件
export const KeepAliveExample = () => {
	console.log("into KeepAliveExample page render");
	const { activeKey } = useKeepAlive();

	useActivated(() => {
		console.log("🟢 useActivated 缓存管理页面激活", activeKey);
	});

	useDeactivated(() => {
		console.log("🔴 useDeactivated 缓存管理页面失活", activeKey);
	});

	return (
		<>
			<Alert
				message="功能说明"
				description={
					<ul style={{ marginBottom: 0 }}>
						<li>
							<strong>useActivated</strong>: 页面激活时触发（首次加载 +
							从缓存恢复）
						</li>
						<li>
							<strong>useDeactivated</strong>:
							页面缓存时触发（切换到其他页面时）
						</li>
						<li>
							<strong>useKeepAlive</strong>: 提供缓存控制方法
						</li>
						<li>打开控制台查看详细的生命周期日志</li>
					</ul>
				}
				type="info"
				style={{ marginBottom: 16 }}
			/>

			<Divider />

			<Card title="测试指南" size="small">
				<Paragraph>
					<Text strong>测试步骤：</Text>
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

			{/* 新增生命周期示例 */}
			<Divider />
		</>
	);
};

export default function Page() {
	return <KeepAliveExample />;
}
