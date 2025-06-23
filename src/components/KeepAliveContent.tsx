import { KeepAlive, KeepAliveProps } from "./KeepAlive";
import { useKeepAliveContext } from "./KeepAliveContext";
import { memo } from "react";
import { useOutlet } from "react-router-dom";

export const KeepAliveContent = memo(function KeepAliveContent(
	props: Omit<KeepAliveProps, "activeKey">,
) {
	const outlet = useOutlet();
	const { activeKey, keepAliveRef } = useKeepAliveContext();

	return (
		<KeepAlive ref={keepAliveRef} activeKey={activeKey} {...props}>
			{outlet}
		</KeepAlive>
	);
});

KeepAliveContent.displayName = "KeepAliveContent";