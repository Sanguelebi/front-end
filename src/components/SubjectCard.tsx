import { Icon } from '@iconify/react';

interface SubjectCardProps {
    title: string;
    credits: number;
    courseName?: string;
    facultyName?: string;
    image: string;
    onClick?: () => void;
    className?: string;
}

function SubjectCard({
    title,
    credits,
    courseName,
    facultyName,
    image,
    onClick,
    className = '',
}: SubjectCardProps) {
    const hierarchyLabel = [facultyName, courseName].filter(Boolean).join(' • ') || 'საგანი';

    return (
        <div
            className={`flex flex-col gap-2.5 cursor-pointer group w-full ${className}`}
            onClick={onClick}
        >
            <div className="relative rounded-2xl overflow-hidden aspect-[4/3] w-full bg-gray-100">
                <img
                    src={image}
                    alt={title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
            </div>

            <div className="flex flex-col gap-0.5 px-0.5">
                {/* 1. სასწავლო კურსი */}
                <h3 className="text-[#1a1a1a] font-semibold text-sm leading-snug line-clamp-2">
                    {title}
                </h3>

                {/* 2. პროგრამა / ფაკულტეტი */}
                <span className="text-[#888] text-xs line-clamp-1">{hierarchyLabel}</span>

                {/* 3. კრედიტები */}
                <div className="flex items-center gap-1.5 text-primary text-xs font-medium mt-0.5">
                    <Icon icon="mdi:school-outline" className="text-primary w-3.5 h-3.5 shrink-0" />
                    <span>{credits} კრედიტი</span>
                </div>
            </div>
        </div>
    );
}

export default SubjectCard;
