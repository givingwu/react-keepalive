import {
	useActivated,
	useDeactivated,
	useKeepAlive,
	useKeepAliveContext,
} from "@feoe/react-keepalive";
import { Alert, Button, Card, message, Space, Tag, Typography } from "antd";
import { memo, useCallback, useState } from "react";

const { Text } = Typography;

// 缓存管理页面
export default memo(function CachePage() {
	const { keepAliveRef } = useKeepAliveContext();
	const { activeKey, getCacheKeys, getCacheSize } = useKeepAlive();

	const [cacheKeys, setCacheKeys] = useState<string[]>([]);

	const destroy = useCallback(
		(key: string) => {
			keepAliveRef.current?.clearCache(key);
			message.success(`已销毁 ${key} 的缓存`);
		},
		[keepAliveRef],
	);
	const destroyAll = useCallback(() => {
		keepAliveRef.current?.clearAllCache();
		message.success("已清空所有缓存");
	}, [keepAliveRef]);

	const refreshCacheInfo = useCallback(() => {
		const keys = getCacheKeys();
		console.log("refresh cache info :", keys);
		setCacheKeys(keys);
	}, [getCacheKeys]);

	// 模拟 useActivated 行为
	useActivated(() => {
		console.log(`🟢 缓存管理页面被激活 from ${activeKey} by useActivated`);
		refreshCacheInfo();
	});

	// 模拟 useDeactivated 行为
	useDeactivated(() => {
		console.log(`🔴 缓存管理页面被缓存 from ${activeKey} by useDeactivated`);
	});

	return (
		<Card title="缓存管理中心" style={{ margin: "16px 0" }}>
			<Space direction="vertical" style={{ width: "100%" }} size="middle">
				<Alert
					message="缓存管理"
					description="在这里可以查看和管理所有的路由缓存"
					type="info"
				/>

				<div>
					<Text strong>总缓存数: </Text>
					<Tag color="blue">{getCacheSize()}</Tag>
					<Button
						size="small"
						onClick={refreshCacheInfo}
						style={{ marginLeft: 8 }}
					>
						刷新信息
					</Button>
				</div>

				<div>
					<Text strong>缓存列表:</Text>
					<div style={{ marginTop: 8 }}>
						{cacheKeys.length === 0 ? (
							<Text type="secondary">暂无缓存</Text>
						) : (
							cacheKeys.map((key) => (
								<div key={key} style={{ marginBottom: 8 }}>
									<Tag color="green">{key}</Tag>
									<Button
										size="small"
										danger
										onClick={() => {
											destroy(key);
											refreshCacheInfo();
										}}
									>
										删除
									</Button>
								</div>
							))
						)}
					</div>
				</div>

				<Space>
					<Button
						type="primary"
						danger
						onClick={() => {
							destroyAll();
							refreshCacheInfo();
						}}
					>
						清空所有缓存
					</Button>
				</Space>
			</Space>
		</Card>
	);
});
