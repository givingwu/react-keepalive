import { TabsKeepAlive } from "../../../../src";
import { useLocation, useOutlet } from 'react-router';
import Header from "./header";
import { memo, useEffect } from 'react';
import type { ReactNode } from "react";
import { useMemo, useRef } from "react";
import { Suspense } from 'react';

let count = 0

export default memo(function ReactPortalKeepAliveLayout() {
	const location = useLocation();
	const outlet = useOutlet();
	const activeCacheKey = useMemo(() => {
			return location.pathname + location.search;
	}, [location.pathname, location.search]);

	console.log(`ReactPortalKeepAliveLayout render`, count += 1)

	return (
		<CustomSuspense>
			<TabsKeepAlive
				activeKey={activeCacheKey}
			>
				<MemoScrollTopWrapper>
					{outlet}
				</MemoScrollTopWrapper>
			</TabsKeepAlive>
		</CustomSuspense>
	)
});

// remember the scroll position of the page when switching routes
function MemoScrollTopWrapper(props: { children?: ReactNode }) {
	const { children } = props;
	const domRef = useRef<HTMLDivElement>(null);
	const location = useLocation();
	const scrollHistoryMap = useRef<Map<string, number>>(new Map());

	const activeKey = useMemo(() => {
		return location.pathname + location.search;
	}, [location.pathname, location.search]);

	useEffect(() => {
		const divDom = domRef.current;
		if (!divDom) return;

		setTimeout(() => {
			divDom.scrollTo(0, scrollHistoryMap.current.get(activeKey) || 0);
		}, 300); // 300 milliseconds to wait for the animation transition ending

		const onScroll = (e: Event) => {
			const target = e.target as HTMLDivElement;
			if (!target) return;
			scrollHistoryMap.current.set(activeKey, target?.scrollTop || 0);
		};

		divDom?.addEventListener("scroll", onScroll, {
			passive: true,
		});

		return () => {
			divDom?.removeEventListener("scroll", onScroll);
		};
	}, [activeKey]);

	return (
		<div
			className="animation-wrapper scrollbar w-full overflow-auto"
			style={{
				height: "calc(100vh - 82px)",
			}}
			ref={domRef}
		>
			{children}
		</div>
	);
}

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
