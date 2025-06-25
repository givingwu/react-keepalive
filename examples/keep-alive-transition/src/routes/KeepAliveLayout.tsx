import { KeepAliveOutlet } from "@feoe/react-keepalive";
import { memo, Suspense, type ReactNode } from "react";

export default memo(function KeepAliveLayout() {
	return (
		<CustomSuspense>
			<KeepAliveOutlet maxCacheSize={5} />
		</CustomSuspense>
	);
});

function CustomSuspense(props: { children: ReactNode }) {
	const { children } = props;
	return (
		<Suspense
			fallback={
				<div className="text-center text-red-400 text-[12px] mt-[10px]">
					Loading...
				</div>
			}
		>
			{children}
		</Suspense>
	);
}
