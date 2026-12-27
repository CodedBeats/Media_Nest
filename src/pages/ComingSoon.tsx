// dependencies
import { Link } from "react-router-dom";
// components
import NestHero from "../components/common/NestHero";
import { buttonClasses } from "../components/ui/styles";

// simple coming soon page
const ComingSoon = () => {
    return (
        <div className="min-h-svh bg-nest-bg pb-24">
            <NestHero title="Coming soon" size="sm" />

            <main className="mx-auto max-w-[90rem] px-5 pt-10 sm:px-10 lg:px-14">
                <div className="flex max-w-xl flex-col items-start gap-4 rounded-3xl bg-nest-panel p-8">
                    <p className="font-display text-2xl font-bold">This corner of the nest is still being built</p>
                    <p className="text-nest-muted">Books are on their way. Check back later!</p>
                    <Link to="/" className={buttonClasses("amber", "md")}>Back to the nest</Link>
                </div>
            </main>
        </div>
    );
};

export default ComingSoon;
