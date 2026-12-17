import Select from "react-select";
import { FiPlus, FiTrash2 } from "react-icons/fi";
import { EggButton, EggField, EggTable } from "@/components/egg";

/**
 * Dynamic product / offer price / quantity grid used by the Egg Tender form.
 *
 * Item shape: `{ productId, unitOfferPrice, quantity }`.
 * `errors[rowIndex]` may carry `{ product, price, quantity }` messages.
 */

const emptyItem = () => ({
  productId: "",
  unitOfferPrice: "",
  quantity: "",
});

const asList = (value) => (Array.isArray(value) ? value : []);

const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const rowTotal = (item) =>
  toNumber(item?.unitOfferPrice) * toNumber(item?.quantity);

const formatAmount = (value) => toNumber(value).toFixed(2);

const PRODUCT_SELECT_STYLES = {
  menuPortal: (base) => ({ ...base, zIndex: 9999 }),
  control: (base) => ({ ...base, minHeight: 40, borderRadius: 10 }),
};

// Same scoped option-surface hook as the form selects (eggTenderSelect.css).
const EGG_SELECT_CLASS_NAMES = { menu: () => "egg-tender-select" };

const FIELD_BASE =
  "w-full rounded-xl border px-3 py-2 text-sm shadow-sm transition focus:outline-none focus:ring-2";

const FIELD_INPUT_CLASS = `${FIELD_BASE} border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:border-primary-500 focus:ring-primary-500/30 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-primary-400 dark:focus:ring-primary-500/30 dark:disabled:bg-slate-800 dark:disabled:text-slate-400`;

const NUMERIC_INPUT_CLASS = `${FIELD_INPUT_CLASS} text-right tabular-nums`;

const formatProductOption = (option, meta = {}) => {
  const secondary = [option?.shortName, option?.unitName]
    .filter(Boolean)
    .join(" · ");

  if (meta.context === "value") {
    return <span className="truncate text-sm">{option?.label}</span>;
  }

  return (
    <span className="block min-w-0">
      <span className="block truncate text-sm font-medium text-slate-800 dark:text-slate-100">
        {option?.label}
      </span>
      {secondary ? (
        <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
          {secondary}
        </span>
      ) : null}
    </span>
  );
};

export default function TenderItemsGrid({
  items = [],
  onChange,
  productOptions = [],
  disabled = false,
  errors = {},
}) {
  const rows = asList(items);
  const products = asList(productOptions);

  const emit = (next) => onChange?.(next);

  const updateRow = (index, patch) => {
    emit(
      rows.map((item, current) =>
        current === index ? { ...item, ...patch } : item,
      ),
    );
  };

  const addRow = () => {
    if (disabled) return;
    emit([...rows, emptyItem()]);
  };

  const removeRow = (index) => {
    if (disabled) return;

    if (rows.length > 1) {
      emit(rows.filter((_, current) => current !== index));
      return;
    }

    // never leave an empty list behind - reset the last row instead
    emit([emptyItem()]);
  };

  const grandTotal = rows.reduce((total, item) => total + rowTotal(item), 0);

  const columns = [
    {
      key: "product",
      header: "Product",
      headerClassName: "min-w-[260px]",
      cellClassName: "min-w-[260px]",
      render: ({ item, index }) => {
        const rowErrors = errors?.[index] || {};
        const selectedProduct =
          products.find(
            (option) => String(option?.value) === String(item?.productId),
          ) || null;

        return (
          <EggField error={rowErrors.product}>
            <Select
              inputId={`tender-item-product-${index}`}
              className="react-select"
              classNamePrefix="select"
              classNames={EGG_SELECT_CLASS_NAMES}
              options={products}
              value={selectedProduct}
              onChange={(option) =>
                updateRow(index, { productId: option ? option.value : "" })
              }
              formatOptionLabel={formatProductOption}
              isClearable
              isDisabled={disabled}
              isSearchable
              placeholder="Search product"
              menuPortalTarget={document.body}
              styles={PRODUCT_SELECT_STYLES}
              maxMenuHeight={220}
            />
          </EggField>
        );
      },
    },
    {
      key: "price",
      header: <span className="block text-right">Offer Price</span>,
      headerClassName: "w-[150px]",
      cellClassName: "w-[150px]",
      render: ({ item, index }) => {
        const rowErrors = errors?.[index] || {};

        return (
          <EggField error={rowErrors.price}>
            <input
              type="number"
              min="0"
              step="0.01"
              name={`items[${index}][unitOfferPrice]`}
              className={NUMERIC_INPUT_CLASS}
              placeholder="0.00"
              value={item?.unitOfferPrice ?? ""}
              disabled={disabled}
              aria-label={`Offer price of row ${index + 1}`}
              onChange={(event) =>
                updateRow(index, { unitOfferPrice: event.target.value })
              }
            />
          </EggField>
        );
      },
    },
    {
      key: "quantity",
      header: <span className="block text-right">Quantity</span>,
      headerClassName: "w-[150px]",
      cellClassName: "w-[150px]",
      render: ({ item, index }) => {
        const rowErrors = errors?.[index] || {};

        return (
          <EggField error={rowErrors.quantity}>
            <input
              type="number"
              min="0"
              step="1"
              name={`items[${index}][quantity]`}
              className={NUMERIC_INPUT_CLASS}
              placeholder="0"
              value={item?.quantity ?? ""}
              disabled={disabled}
              aria-label={`Quantity of row ${index + 1}`}
              onChange={(event) =>
                updateRow(index, { quantity: event.target.value })
              }
            />
          </EggField>
        );
      },
    },
    {
      key: "total",
      header: <span className="block text-right">Row Total</span>,
      headerClassName: "w-[130px]",
      cellClassName: "w-[130px]",
      render: ({ item }) => (
        <div className="py-2 text-right text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
          {formatAmount(rowTotal(item))}
        </div>
      ),
    },
    {
      key: "actions",
      header: <span className="block text-right">Action</span>,
      headerClassName: "w-[120px]",
      cellClassName: "w-[120px]",
      render: ({ index }) => (
        <div className="flex justify-end">
          <EggButton
            variant="danger"
            size="sm"
            disabled={disabled}
            onClick={() => removeRow(index)}
          >
            <FiTrash2 className="h-3.5 w-3.5" />
            Delete
          </EggButton>
        </div>
      ),
    },
  ];

  const tableRows = rows.map((item, index) => ({ item, index }));

  return (
    <div className="min-w-0">
      <EggTable
        columns={columns}
        data={tableRows}
        rowKey={(row) => row.index}
        maxHeightClass=""
        emptyMessage="No item rows yet."
        emptyHint='Use "Add Item" to start.'
        emptyIcon="heroicons:table-cells"
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2">
          <EggButton
            variant="outline"
            size="md"
            onClick={addRow}
            disabled={disabled}
          >
            <FiPlus className="h-3.5 w-3.5" />
            Add Item
          </EggButton>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {rows.length} item{rows.length === 1 ? "" : "s"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Grand Total
          </span>
          <span className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-bold tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-50">
            {formatAmount(grandTotal)}
          </span>
        </div>
      </div>
    </div>
  );
}
