// Page-number pagination footer used by the Sales and Payment/Receipt
// tabs' flat transaction tables.
const Pagination = ({ page, totalPages, total, perPage, onPageChange }) => (
  <div className="mt-4 flex items-center justify-between">
    <div className="text-sm text-gray-500">
      Showing {total === 0 ? 0 : (page - 1) * perPage + 1}-
      {Math.min(page * perPage, total)} of {total}
    </div>

    <div className="flex items-center gap-2">
      <button
        onClick={() => onPageChange(page - 1)}
        disabled={page === 1}
        className="rounded border px-3 py-1 disabled:cursor-not-allowed disabled:opacity-50"
      >
        Previous
      </button>

      {Array.from({ length: totalPages }, (_, i) => (
        <button
          key={i}
          onClick={() => onPageChange(i + 1)}
          className={`h-9 w-9 rounded border ${page === i + 1 ? "bg-blue-600 text-white" : "hover:bg-gray-100"}`}
        >
          {i + 1}
        </button>
      ))}

      <button
        onClick={() => onPageChange(page + 1)}
        disabled={page === totalPages || totalPages === 0}
        className="rounded border px-3 py-1 disabled:cursor-not-allowed disabled:opacity-50"
      >
        Next
      </button>
    </div>
  </div>
);

export default Pagination;
