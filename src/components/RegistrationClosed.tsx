import { Icon } from '@iconify/react';

interface RegistrationClosedProps {
    isRegistrationOpen?: boolean;
    status?: string;
    startsAt?: string | null;
}

const LABELS: Record<string, { title: string; subtitle: string }> = {
    NOT_STARTED: {
        title: 'რეგისტრაცია ჯერ არ დაწყებულა...',
        subtitle: 'საგნების არჩევა ხელმისაწვდომი გახდება დაწყების შემდეგ.',
    },
    ENDED: {
        title: 'რეგისტრაციის პერიოდი დასრულებულია...',
        subtitle: 'ამჟამად საგნების არჩევა აქტიური არ არის.',
    },
    NOT_SCHEDULED: {
        title: 'რეგისტრაცია დანიშნული არ არის...',
        subtitle: 'ამჟამად საგნების არჩევა აქტიური არ არის.',
    },
    SERVER_ERROR: {
        title: 'სერვერის შეცდომა...',
        subtitle: 'რეგისტრაციის სტატუსის შემოწმება ვერ მოხერხდა.',
    },
    UNAVAILABLE: {
        title: 'სერვისი დროებით მიუწვდომელია...',
        subtitle: 'გთხოვთ სცადოთ მოგვიანებით.',
    },
    CLOSED: {
        title: 'რეგისტრაცია ამჟამად დახურულია...',
        subtitle: 'ამჟამად საგნების არჩევა აქტიური არ არის.',
    },
};

export default function RegistrationClosed({
    isRegistrationOpen,
    status,
}: RegistrationClosedProps) {
    if (isRegistrationOpen) return null;

    const label = LABELS[(status ?? 'CLOSED').toUpperCase()] ?? LABELS.CLOSED;

    return (
        <div className="flex flex-col items-center justify-center py-10 text-center gap-3">
            <Icon icon="akar-icons:clock" className="text-primary size-20" />
            <h2 className="text-2xl md:text-3xl font-bold text-primary">{label.title}</h2>
            <p className="text-sm text-primary/80">{label.subtitle}</p>
        </div>
    );
}
