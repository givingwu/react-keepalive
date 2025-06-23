import { memo, Suspense, PropsWithChildren } from "react";
import { Switcher } from "./Switcher";

export interface ActivityProps extends PropsWithChildren {
	mode: "visible" | "hidden";
}

export const Activity = memo(({ children, mode }: ActivityProps) => {
	return (
		<Suspense fallback={null}>
			<Switcher mode={mode}>{children}</Switcher>
		</Suspense>
	);
});

Activity.displayName = "Activity";
