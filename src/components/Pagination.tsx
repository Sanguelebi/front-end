interface PaginationProps {
    currentPage: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    disabled?: boolean;
}

function Pagination({ currentPage, totalPages, onPageChange, disabled = false }: PaginationProps) {
    if (totalPages <= 1) return null;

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
