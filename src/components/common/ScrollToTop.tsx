import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";

// start each page at the top; only the path counts, so ?type= / ?item= changes on home don't jump
const ScrollToTop = () => {
    const { pathname } = useLocation();

    useLayoutEffect(() => {
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }, [pathname]);

    return null;
};

export default ScrollToTop;
