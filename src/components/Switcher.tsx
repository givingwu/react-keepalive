import React, { memo, useCallback, useEffect, useRef } from "react";
import { ActivityProps } from "./Activity";

export const Switcher = memo<ActivityProps>(({ children, mode }) => {
		// refs
		const promiseRef = useRef<Promise<void> | null>(null);
		const resolveRef = useRef<(() => void) | null>(null);
		// methods
		const resolvePromise = (ignore?: boolean) => {
			if (
				(ignore || mode === "visible") &&
				typeof resolveRef.current === "function"
			) {
				resolveRef.current();
				resolveRef.current = null;
				promiseRef.current = null;
			}
		};
		// effect
		useEffect(() => () => resolvePromise(true), []);

		if (mode === "hidden") {
			if (resolveRef.current === null) {
				promiseRef.current = new Promise<void>(
					(resolve) => (resolveRef.current = resolve),
				);
			}

			const promise = promiseRef.current!;
			if ("use" in React && typeof React.use === "function") {
				(React.use as <T>(primise: Promise<T>) => T)(promise);
			} else {
				throw promise;
			}
		}

		resolvePromise();

		return children;
});

Switcher.displayName = "Switcher";
