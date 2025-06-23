import { useKeepAlive } from "@feoe/react-keepalive";
import { Alert, Button, Card, Space, Tag, Typography } from "antd";
import { useEffect, useRef, useState } from "react";

const { Text } = Typography;

// 列表页面组件
export const ListPage = ({ pageId }: { pageId: string }) => {
	const [scrollTop, setScrollTop] = useState(0);
	const [items] = useState(() =>
		Array.from({ length: 100 }, (_, i) => `Item ${i + 1}`),
	);
	const scrollRef = useRef<HTMLDivElement>(null);
	const {
		activeKey: currentActiveKey,
		refresh,
		destroy,
		getCacheKeys,
		getCacheSize,
	} = useKeepAlive();
	const activeKey = `list-${pageId}`;
	const prevActiveKeyRef = useRef<string>("");
	const [isFirstRender, setIsFirstRender] = useState(true);

	// 模拟 useActivated 行为
	useEffect(() => {
		if (currentActiveKey === activeKey) {
			console.log(`🟢 ListPage ${pageId} 被激活，恢复滚动位置: ${scrollTop}`);
			// 恢复滚动位置
			if (scrollRef.current) {
				scrollRef.current.scrollTop = scrollTop;
			}
		}
	}, [currentActiveKey, activeKey, pageId, scrollTop]);

	// 模拟 useDeactivated 行为
	useEffect(() => {
		if (
			prevActiveKeyRef.current === activeKey &&
			currentActiveKey !== activeKey &&
			!isFirstRender
		) {
			console.log(`🔴 ListPage ${pageId} 被缓存，保存滚动位置: ${scrollTop}`);
		}
		prevActiveKeyRef.current = currentActiveKey;
		setIsFirstRender(false);
	}, [currentActiveKey, activeKey, pageId, scrollTop, isFirstRender]);

	const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
		setScrollTop(e.currentTarget.scrollTop);
	};

	return (
		<Card
			title={`列表页面 ${pageId.toUpperCase()}`}
			style={{ margin: "16px 0" }}
		>
			<Space direction="vertical" style={{ width: "100%" }} size="middle">
				<Alert
					message="滚动位置保持"
					description="滚动列表然后切换到其他页面，再回来时滚动位置会被保持"
					type="info"
				/>

				{/* 缓存信息 */}
				<div>
					<Text strong>缓存信息: </Text>
					<Tag color="blue">缓存数量: {getCacheSize()}</Tag>
					<Tag color="green">缓存列表: {getCacheKeys().join(", ")}</Tag>
				</div>

				{/* 滚动列表 */}
				<div
					ref={scrollRef}
					onScroll={handleScroll}
					style={{
						height: "200px",
						overflow: "auto",
						border: "1px solid #d9d9d9",
						padding: "8px",
					}}
				>
					{items.map((item) => (
						<div
							key={item}
							style={{ padding: "8px", borderBottom: "1px solid #f0f0f0" }}
						>
							{item} - 当前滚动位置: {Math.round(scrollTop)}px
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
