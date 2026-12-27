// components
import { Poster, RatingBadge } from "../ui/Display";

// utility
import { formatRating, type NestItem } from "../../utility/nest";


// poster tile in "the whole nest" grid
const NestCard = ({
    item,
    selected,
    onSelect,
}: {
    item: NestItem;
    selected: boolean;
    onSelect: (item: NestItem) => void;
}) => (
    <button
        type="button"
        onClick={() => onSelect(item)}
        aria-pressed={selected}
        className="group flex flex-col gap-3 text-left cursor-pointer focus:outline-none"
    >
        <Poster
            src={item.imgUrl}
            title={item.title}
            className={`aspect-[2/3] w-full transition-[outline-color,transform] duration-200 outline-3 outline-offset-[3px]
            group-hover:-translate-y-0.5 group-focus-visible:outline-nest-amber/60
            ${selected ? "outline-nest-amber" : "outline-transparent"}`}
        >
            <RatingBadge label={formatRating(item.rating)} />
        </Poster>
        <div className="flex flex-col gap-0.5 leading-snug">
            <p className="text-[17px] font-semibold text-nest-text line-clamp-2">{item.title}</p>
            <p className="text-[15px] text-nest-muted line-clamp-1">{item.subtitle}</p>
            <p className="text-[15px] text-nest-text/85">{item.statusLabel}</p>
        </div>
    </button>
);

export const NestCardSkeleton = () => (
    <div className="flex flex-col gap-3 animate-pulse">
        <div className="aspect-[2/3] w-full rounded-xl bg-nest-chip" />
        <div className="h-4 w-3/4 rounded bg-nest-chip" />
        <div className="h-3 w-1/2 rounded bg-nest-chip" />
    </div>
);

export default NestCard;
