// dependencies
import type { ReactNode } from "react";


// leafy nest banner with a big heading on the left
const NestHero = ({
    title,
    subtitle,
    size = "lg",
}: {
    title: ReactNode;
    subtitle?: ReactNode;
    size?: "lg" | "sm";
}) => {
    const isLarge = size === "lg";

    return (
        <section
            className={`relative w-full overflow-hidden bg-nest-bg ${
                isLarge ? "h-[26rem] sm:h-[30rem] lg:h-[36rem]" : "h-[13rem] sm:h-[15rem] lg:h-[18rem]"
            }`}
        >
            <picture>
                <source media="(max-width: 900px)" srcSet="/imgs/nest-banner-sm.jpg" />
                <img
                    src="/imgs/nest-banner.jpg"
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover object-[72%_center] md:object-right"
                />
            </picture>

            {/* keep text readable on small screens + fade into the page */}
            <div className="absolute inset-0 bg-gradient-to-r from-nest-bg via-nest-bg/70 to-transparent md:via-nest-bg/20" />
            <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-nest-bg to-transparent" />

            <div className="relative mx-auto flex h-full max-w-[90rem] flex-col justify-end px-5 sm:px-10 lg:px-14 pb-8 sm:pb-10">
                <div className={isLarge ? "pb-6 sm:pb-16 lg:pb-24" : ""}>
                    <h1
                        className={`font-display font-extrabold text-nest-text leading-[0.95] tracking-[-0.035em] ${
                            isLarge ? "text-[2.6rem] sm:text-6xl lg:text-7xl" : "text-4xl sm:text-5xl lg:text-6xl"
                        }`}
                    >
                        {title}
                    </h1>
                    {subtitle && <p className="mt-5 text-lg sm:text-xl text-nest-text/85">{subtitle}</p>}
                </div>
            </div>
        </section>
    );
};

export default NestHero;
