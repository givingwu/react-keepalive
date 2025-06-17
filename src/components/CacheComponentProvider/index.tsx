import { memo, ReactNode, useMemo } from "react";
import { CacheComponentContext, KeepAliveContext } from "../CacheContext";

interface CacheComponentProviderProps extends KeepAliveContext {
    children?: ReactNode;
    isPending: boolean
}

const CacheComponentProvider = memo(function (props: CacheComponentProviderProps) {
    const { children, isPending, active, refresh, destroy, destroyAll, destroyOther, getCacheNodes } = props;
    const value = useMemo(() => {
        return { isPending, active, refresh, destroy, destroyAll, destroyOther, getCacheNodes };
    }, [isPending, active, refresh, destroy, destroyAll, destroyOther, getCacheNodes]);
    return <CacheComponentContext.Provider value={value}>{children}</CacheComponentContext.Provider>;
});

export default CacheComponentProvider;
