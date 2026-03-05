import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
    currentPage: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    total?: number;
    limit?: number;
}

export function Pagination({ currentPage, totalPages, onPageChange, total, limit }: PaginationProps) {
    if (totalPages <= 1) return null;

    const pages: (number | '...')[] = [];
    if (totalPages <= 7) {
        for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
        pages.push(1);
        if (currentPage > 3) pages.push('...');
        for (let i = Math.max(2, currentPage - 1); i <= Math.min(totalPages - 1, currentPage + 1); i++) pages.push(i);
        if (currentPage < totalPages - 2) pages.push('...');
        pages.push(totalPages);
    }

    return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 0' }}>
            {total != null && limit != null && (
                <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                    Menampilkan {Math.min((currentPage - 1) * limit + 1, total)}–{Math.min(currentPage * limit, total)} dari {total} data
                </span>
            )}
            <div className="pagination" style={{ marginLeft: 'auto' }}>
                <button
                    className="page-btn"
                    onClick={() => onPageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                >
                    <ChevronLeft size={14} />
                </button>
                {pages.map((p, i) =>
                    p === '...' ? (
                        <span key={`ellipsis-${i}`} style={{ padding: '0 8px', color: 'var(--text-secondary)', fontSize: 14 }}>…</span>
                    ) : (
                        <button
                            key={p}
                            className={`page-btn ${p === currentPage ? 'active' : ''}`}
                            onClick={() => onPageChange(p as number)}
                        >
                            {p}
                        </button>
                    )
                )}
                <button
                    className="page-btn"
                    onClick={() => onPageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                >
                    <ChevronRight size={14} />
                </button>
            </div>
        </div>
    );
}
