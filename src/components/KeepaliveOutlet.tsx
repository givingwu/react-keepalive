import { KeepAlive } from "@/components/KeepAlive";
import {
	KeepAliveProvider,
	useKeepAliveContext,
} from "@/components/KeepAliveContext";
import { memo, useMemo } from "react";
import { useLocation, useOutlet } from "react-router-dom";

const KeepAliveOutletContent = memo(function KeepAliveOutletContent() {
	const outlet = useOutlet();
	const { activeKey, keepAliveRef } = useKeepAliveContext();

	return (
		<KeepAlive ref={keepAliveRef} activeKey={activeKey}>
			{outlet}
		</KeepAlive>
	);
});

KeepAliveOutletContent.displayName = "KeepAliveOutletContent";

export const KeepAliveOutlet = memo(function KeepAliveOutlet() {
	const location = useLocation();
	const activeKey = useMemo(
		() => location.pathname + location.search,
		[location.pathname, location.search],
	);

	return (
		<KeepAliveProvider activeKey={activeKey}>
			<KeepAliveOutletContent />
		</KeepAliveProvider>
	);
});

KeepAliveOutlet.displayName = "KeepAliveOutlet";
