import { memo, useRef } from "react";
import { ActivityProps } from "./Activity";

export const Switcher = memo<ActivityProps>(({ children, mode }) => {
	const defer = useRef<PromiseWithResolvers<void> | null>(null);

	if (mode === "hidden") {
		defer.current = Promise.withResolvers();
		throw defer.current.promise;
	}

	if (defer.current) {
		defer.current.resolve();
		defer.current = null;
	}

	return children;
});

Switcher.displayName = "Switcher";
