function RegistrationClosed() {
    return (
        <div className="min-h-[65vh] flex flex-col items-center justify-center px-4 py-20 text-center">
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
                რეგისტრაციის პერიოდი დასრულებულია...
            </h2>
            <p className="mt-2 text-base font-medium text-primary/80">
                ამჟამად საგნების არჩევა აქტიური არ არის.
            </p>
        </div>
    );
}

export default RegistrationClosed;
