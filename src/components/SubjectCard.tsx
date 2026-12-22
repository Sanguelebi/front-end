import { useEffect, useState } from 'react';
import { Icon } from '@iconify/react';
import apiClient from '@/services/app.client';

interface SubjectCardProps {
    title: string;
    credits: number;
    courseName?: string;
    facultyName?: string;
    image?: string; // S3 key or direct path/URL (e.g. "/course.svg")
    onClick?: () => void;
    className?: string;
}

const isDirectUrl = (value?: string) =>
    Boolean(value && (value.startsWith('/') || value.startsWith('http')));

function SubjectCard({
    title,
    credits,
    courseName,
    facultyName,
    image,
    onClick,
    className = '',
}: SubjectCardProps) {
    const [src, setSrc] = useState<string | null>(() => (isDirectUrl(image) ? image! : null));
    const [isLoading, setIsLoading] = useState<boolean>(() =>
        Boolean(image && !isDirectUrl(image))
    );
    const [hasError, setHasError] = useState(false);

    useEffect(() => {
        setHasError(false);

        if (!image) {
            setSrc(null);
            setIsLoading(false);
            return;
        }

        if (isDirectUrl(image)) {
            setSrc(image);
            setIsLoading(false);
            return;
        }

        let cancelled = false;
        let objectUrl: string | null = null;

        setSrc(null);
        setIsLoading(true);

        apiClient
            .get<Blob>('/files/download', {
                params: { key: image },
                responseType: 'blob',
            })
            .then((res) => {
                if (cancelled) return;
                objectUrl = URL.createObjectURL(res.data);
                setSrc(objectUrl);
            })
            .catch(() => {
                if (!cancelled) {
                    setSrc(null);
                    setHasError(true);
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setIsLoading(false);
                }
            });

        return () => {
            cancelled = true;
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [image]);

    const hierarchyLabel = courseName;

    return (
        <div
            className={`flex flex-col gap-2.5 cursor-pointer group w-full ${className}`}
            onClick={onClick}
        >
            <div className="relative rounded-2xl overflow-hidden aspect-[4/3] w-full bg-gray-100">
                {isLoading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-gray-200 animate-pulse">
                        <Icon icon="mdi:loading" className="w-6 h-6 text-gray-400 animate-spin" />
                    </div>
                )}

                {!isLoading && src && !hasError && (
                    <img
                        src={src}
                        alt={title}
                        onError={() => {
                            setSrc(null);
                            setHasError(true);
                        }}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                )}

                {!isLoading && (!src || hasError) && (
                    <div className="w-full h-full flex items-center justify-center text-gray-400">
                        <Icon
                            icon={hasError ? 'mdi:image-off-outline' : 'mdi:image-outline'}
                            className="w-8 h-8"
                        />
                    </div>
                )}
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
