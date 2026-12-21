import { useState, useEffect } from 'react';
import { Icon } from '@iconify/react';

interface SubjectCardProps {
    title: string;
    credits: number;
    courseName?: string;
    facultyName?: string;
    description?: string;
    image: string;
    onClick?: () => void;
    className?: string;
}

function SubjectCard({
    title,
    credits,
    courseName,
    facultyName,
    description,
    image,
    onClick,
    className = '',
}: SubjectCardProps) {
    const [isModalOpen, setIsModalOpen] = useState(false);

    const hierarchyLabel = [facultyName, courseName].filter(Boolean).join(' • ') || 'საგანი';

    useEffect(() => {
        if (!isModalOpen) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setIsModalOpen(false);
        };

        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', handleKeyDown);

        return () => {
            document.body.style.overflow = '';
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isModalOpen]);

    const handleCardClick = () => {
        setIsModalOpen(true);
        onClick?.();
    };

    return (
        <>
            <div
                className={`flex flex-col gap-2.5 cursor-pointer group w-full ${className}`}
                onClick={handleCardClick}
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
                        <Icon
                            icon="mdi:school-outline"
                            className="text-primary w-3.5 h-3.5 shrink-0"
                        />
                        <span>{credits} კრედიტი</span>
                    </div>
                </div>
            </div>

            {/* მოდალი */}
            {isModalOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
                    onClick={() => setIsModalOpen(false)}
                >
                    <div
                        className="relative bg-background rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto shadow-xl p-5 flex flex-col gap-4"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* დახურვის ღილაკი */}
                        <button
                            type="button"
                            onClick={() => setIsModalOpen(false)}
                            aria-label="დახურვა"
                            className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white/90 hover:bg-gray-100 shadow-sm flex items-center justify-center text-[#1a1a1a] transition-colors cursor-pointer"
                        >
                            <Icon icon="mdi:close" className="w-5 h-5" />
                        </button>

                        {/* სურათი */}
                        <div className="rounded-xl overflow-hidden aspect-[4/3] w-full bg-gray-100 shrink-0">
                            <img src={image} alt={title} className="w-full h-full object-cover" />
                        </div>

                        {/* ინფორმაცია */}
                        <div className="flex flex-col items-center text-center gap-1.5">
                            <h2 className="text-[#1a1a1a] font-bold text-lg leading-snug">
                                {title}
                            </h2>

                            <p className="text-[#666] text-sm">{hierarchyLabel}</p>

                            <div className="flex items-center gap-1.5 text-primary text-sm font-medium mt-0.5">
                                <Icon
                                    icon="mdi:school-outline"
                                    className="text-primary w-4 h-4 shrink-0"
                                />
                                <span>{credits} კრედიტი</span>
                            </div>
                        </div>

                        {/* გამყოფი ხაზი */}
                        <hr className="border-dashed border-gray-300" />

                        {/* აღწერა */}
                        <p className="text-[#444] text-sm leading-relaxed">
                            {description ||
                                'ამ სასწავლო კურსის დეტალური აღწერა ჯერ არ არის დამატებული.'}
                        </p>
                    </div>
                </div>
            )}
        </>
    );
}

export default SubjectCard;
