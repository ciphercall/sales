import React from "react";
import Icon from "@/components/ui/Icon";
function CartItem({
  item,
  handleDecreaseQuantity,
  handleIncreaseQuantity,
  handleRemoveFromCart,
}) {
  return (
    <div className="flex space-x-4 rtl:space-x-reverse">
      <div className="flex-none">
        <div className="h-14 w-14 rounded bg-slate-200 md:h-20 md:w-20">
          <img
            src={item.img}
            alt=""
            className="h-full w-full object-cover p-3"
          />
        </div>
      </div>
      <div className="flex-1 space-y-1 truncate">
        <div className="truncate text-sm font-normal text-slate-900 dark:text-white md:text-base">
          {item.name}
        </div>
        <div className="pb-2 text-sm text-slate-500 dark:text-slate-400">
          Price: <span className="text-xs">${item.price * item.quantity}</span>
        </div>

        <div className="flex items-center space-x-4 rtl:space-x-reverse">
          <div className="border-1 flex h-8 max-w-[95px] flex-1 divide-x-[1px] divide-slate-900 rounded border border-slate-900 text-sm font-normal delay-150 ease-in-out dark:divide-slate-600 dark:border-slate-600 md:max-w-[112px] rtl:divide-x-reverse">
            <button
              className="px-2 disabled:cursor-not-allowed md:px-3"
              onClick={() => handleDecreaseQuantity(item.id)}
              disabled={item.quantity <= 1}
            >
              <Icon icon="eva:minus-fill" />
            </button>

            <span className="flex flex-1 items-center justify-center text-center text-xs">
              {item.quantity}
            </span>
            <button
              className="px-2 disabled:cursor-not-allowed md:px-3"
              onClick={() => handleIncreaseQuantity(item.id)}
              disabled={item.quantity >= 10}
            >
              <Icon icon="eva:plus-fill" />
            </button>
          </div>

          <button
            onClick={() => handleRemoveFromCart(item.id)}
            className="bg-gray-500-f7 inline-flex h-8 w-8 flex-col items-center justify-center rounded-full bg-slate-100 text-lg hover:bg-danger-500 hover:text-white dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-danger-500 dark:hover:text-white"
          >
            <Icon icon="heroicons:trash" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default CartItem;
