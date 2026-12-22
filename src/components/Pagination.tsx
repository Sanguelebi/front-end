interface PaginationProps {
    currentPage: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    disabled?: boolean;
}

function Pagination({ currentPage, totalPages, onPageChange, disabled = false }: PaginationProps) {
    if (totalPages <= 1) return null;

    const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

    return (
        <nav
            aria-label="Pagination"
            className="mt-8 flex flex-wrap items-center justify-center gap-2"
        >
            <button
                type="button"
                disabled={disabled || currentPage <= 1}
                onClick={() => onPageChange(currentPage - 1)}
                className="rounded-lg border border-primary/30 px-3.5 py-1.5 text-sm font-semibold text-primary hover:bg-primary/10 disabled:opacity-40 cursor-pointer"
            >
                წინა
            </button>

            {pages.map((pageNum) => (
                <button
                    key={pageNum}
                    type="button"
                    disabled={disabled}
                    onClick={() => onPageChange(pageNum)}
                    aria-current={pageNum === currentPage ? 'page' : undefined}
                    className={`rounded-lg border px-3.5 py-1.5 text-sm font-semibold cursor-pointer ${
                        pageNum === currentPage
                            ? 'border-primary bg-primary text-white'
                            : 'border-primary/30 text-primary hover:bg-primary/10'
                    }`}
                >
                    {pageNum}
                </button>
            ))}

            <button
                type="button"
                disabled={disabled || currentPage >= totalPages}
                onClick={() => onPageChange(currentPage + 1)}
                className="rounded-lg border border-primary/30 px-3.5 py-1.5 text-sm font-semibold text-primary hover:bg-primary/10 disabled:opacity-40 cursor-pointer"
            >
                შემდეგი
            </button>
        </nav>
    );
}

export default Pagination;
