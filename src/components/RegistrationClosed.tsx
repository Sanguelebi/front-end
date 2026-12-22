export type RegistrationStatus = 'OPEN' | 'CLOSED' | 'UPCOMING' | 'SCHEDULED' | 'INACTIVE';

interface RegistrationClosedProps {
    status?: string;
    startsAt?: string | null;
    isRegistrationOpen?: boolean;
}

function formatDateTime(value?: string | null): string | null {
    if (!value) return null;
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return null;

    return new Intl.DateTimeFormat('ka-GE', {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(parsed);
}

function RegistrationClosed({
    status,
    startsAt = null,
    isRegistrationOpen,
}: RegistrationClosedProps) {
    const normalizedStatus = status?.toUpperCase();
    const formattedStart = formatDateTime(startsAt);

    let title = 'რეგისტრაციის პერიოდი დასრულებულია...';
    let description = 'ამჟამად საგნების არჩევა აქტიური არ არის.';

    if (normalizedStatus === 'UPCOMING' || normalizedStatus === 'SCHEDULED') {
        title = 'რეგისტრაცია მალე დაიწყება...';
        description = formattedStart
            ? `რეგისტრაცია დაიწყება: ${formattedStart}.`
            : 'რეგისტრაციის დაწყების დრო და თარიღი მალე განახლდება.';
    } else if (normalizedStatus === 'INACTIVE' || isRegistrationOpen === false) {
        title = 'რეგისტრაციის პერიოდი დასრულებულია...';
        description = 'ამჟამად საგნების არჩევა აქტიური არ არის.';
    }

    return (
        <div className="min-h-[10vh] flex flex-col items-center justify-center px-4 py-20 text-center">
            <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-24 w-24 text-primary"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.2}
            >
                <circle cx="12" cy="12" r="9" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 7v5l3.5 2" />
            </svg>

            <h2 className="mt-6 max-w-md text-2xl md:text-3xl font-bold leading-snug text-primary">
                {title}
            </h2>
            <p className="mt-2 text-base font-medium text-primary/80">{description}</p>
        </div>
    );
}

export default RegistrationClosed;
