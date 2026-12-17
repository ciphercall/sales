const Paginate = ({ page, setPage, getter }) => {
  const nextPage = async () => {
    getter(page + 1);
    setPage((prev) => prev + 1);
  };

  const prevPage = async () => {
    getter(page - 1 > 0 ? page - 1 : 1);
    setPage((prev) => (prev - 1 > 0 ? prev - 1 : 1));
  };

  return (
    <div className="my-2 flex justify-end gap-4">
      <button
        onClick={() => prevPage()}
        className="btn btn-primary btn-sm rounded-md p-2"
      >
        Prev
      </button>
      <button
        onClick={() => nextPage()}
        className="btn btn-primary btn-sm rounded-md p-2"
      >
        Next
      </button>
    </div>
  );
};

export default Paginate;
