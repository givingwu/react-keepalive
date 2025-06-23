import { KeepAliveContent } from "./KeepAliveContent";
import { KeepAliveProvider } from "./KeepAliveContext";
import { memo, useMemo } from "react";
import { useLocation } from "react-router-dom";

export const KeepAliveOutlet = memo(function KeepAliveOutlet() {
	const location = useLocation();
	const activeKey = useMemo(
		() => location.pathname + location.search,
		[location.pathname, location.search],
	);

	return (
		<KeepAliveProvider activeKey={activeKey}>
			<KeepAliveContent />
		</KeepAliveProvider>
	);
});

KeepAliveOutlet.displayName = "KeepAliveOutlet";
