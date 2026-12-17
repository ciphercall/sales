export default function HeaderCom() {
  return (
    <div className="mb-4 mt-6 w-full border-b pb-4 text-black-900">
      <p className="text-center text-2xl font-bold uppercase tracking-wide text-black-500">
        Demo Trading Ltd.
      </p>

      <p className="mt-2 text-center text-sm">
        <span className="font-semibold">OFFICE:</span> 123 Business Avenue, Suite 500, Dhaka-1217.
        <span className="font-semibold"> Phone:</span> +880 1700-000001 (Office),
        +880 1700-000013 (IP)
      </p>

      <p className="mt-1 text-center text-sm">
        <span className="font-semibold">FACTORY:</span> 45 Industrial Estate, Gazipur.
        <span className="font-semibold"> Mobile:</span> +880 1700-000002
      </p>
    </div>
  );
}
