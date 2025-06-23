import { useKeepAlive } from "@feoe/react-keepalive";
import { Alert, Button, Card, Input, Space, Tag, Typography } from "antd";
import { useEffect, useRef, useState } from "react";

const { Text } = Typography;

// 测试页面组件 - 表单页面
const FormPage = ({ pageId }: { pageId: string }) => {
	const [formData, setFormData] = useState({ name: "", email: "", count: 0 });
	const [activatedCount, setActivatedCount] = useState(0);
	const [deactivatedCount, setDeactivatedCount] = useState(0);
	const [isFirstRender, setIsFirstRender] = useState(true);
	const timerRef = useRef<NodeJS.Timeout>(null);
	const {
		activeKey: currentActiveKey,
		isActive,
		isCached,
		refresh,
		destroy,
	} = useKeepAlive();
	const activeKey = `${pageId}`;
	const prevActiveKeyRef = useRef<string>("");

	// 模拟 useActivated 行为
	useEffect(() => {
		if (currentActiveKey === activeKey) {
			console.log(`🟢 FormPage ${pageId} 被激活`);
			setActivatedCount((prev) => prev + 1);

			// 开始计时器
			timerRef.current = setInterval(() => {
				setFormData((prev) => ({ ...prev, count: prev.count + 1 }));
			}, 1000);
		}
	}, [currentActiveKey, activeKey, pageId]);

	// 模拟 useDeactivated 行为
	useEffect(() => {
		if (
			prevActiveKeyRef.current === activeKey &&
			currentActiveKey !== activeKey &&
			!isFirstRender
		) {
			console.log(`🔴 FormPage ${pageId} 被缓存`);
			setDeactivatedCount((prev) => prev + 1);

			// 清理计时器
			if (timerRef.current) {
				clearInterval(timerRef.current);
			}
		}
		prevActiveKeyRef.current = currentActiveKey;
		setIsFirstRender(false);
	}, [currentActiveKey, activeKey, pageId, isFirstRender]);

	// 组件创建和销毁
	useEffect(() => {
		console.log(`📦 FormPage ${pageId} 组件被创建`);

		return () => {
			console.log(`🗑️ FormPage ${pageId} 组件被销毁`);
			if (timerRef.current) {
				clearInterval(timerRef.current);
			}
		};
	}, [pageId]);

	return (
		<Card
			title={`表单页面 ${pageId.toUpperCase()}`}
			style={{ margin: "16px 0" }}
		>
			<Space direction="vertical" style={{ width: "100%" }} size="middle">
				{/* 状态信息 */}
				<Alert
					message="生命周期状态"
					description={
						<div>
							<Tag color="green">激活次数: {activatedCount}</Tag>
							<Tag color="red">缓存次数: {deactivatedCount}</Tag>
							<Tag color="blue">是否活跃: {isActive() ? "是" : "否"}</Tag>
							<Tag color="purple">是否缓存: {isCached() ? "是" : "否"}</Tag>
						</div>
					}
					type="info"
				/>

				{/* 表单内容 */}
				<div>
					<Text strong>表单数据（会被自动缓存）：</Text>
					<div style={{ marginTop: 8 }}>
						<Input
							placeholder="姓名"
							value={formData.name}
							onChange={(e) =>
								setFormData((prev) => ({ ...prev, name: e.target.value }))
							}
							style={{ marginRight: 8, padding: "4px 8px" }}
						/>
						<Input
							placeholder="邮箱"
							value={formData.email}
							onChange={(e) =>
								setFormData((prev) => ({ ...prev, email: e.target.value }))
							}
							style={{ padding: "4px 8px" }}
						/>
					</div>
				</div>

				{/* 计数器 */}
				<div>
					<Text strong>自动计数器: </Text>
					<Tag color="orange">{formData.count}</Tag>
					<Text type="secondary"> (激活时自动递增，缓存时停止)</Text>
				</div>

				{/* 操作按钮 */}
				<Space>
					<Button onClick={() => refresh()} type="primary">
						刷新当前页面
					</Button>
					<Button onClick={() => destroy()} danger>
						销毁当前缓存
					</Button>
				</Space>

				{/* 调试信息 */}
				<div style={{ fontSize: "12px", color: "#666" }}>
					<Text code>activeKey: {activeKey}</Text>
					<br />
					<Text code>currentActiveKey: {currentActiveKey}</Text>
				</div>
			</Space>
		</Card>
	);
};

export default FormPage;
