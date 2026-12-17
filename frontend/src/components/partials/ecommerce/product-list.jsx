import React from "react";
import Card from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import Badge from "@/components/ui/Badge";
import CounterButton from "@/components/partials/ecommerce/counter-button";
import { useDispatch, useSelector } from "react-redux";
import { addToCart, updateQuantity } from "@/store/api/shop/cartSlice";
import { Link } from "react-router-dom";
const ProductList = ({ item }) => {
  const dispatch = useDispatch();
  const { name, category, img, rating, desc, price, oldPrice, percent, id } =
    item;
  const cartItems = useSelector((state) => state.cart.items);

  const handleAddToCart = (product) => {
    dispatch(addToCart(product));
  };

  return (
    <Card
      bodyClass="p-3 rounded-md 2xl:flex lg:flex md:flex-none sm:flex-none"
      className="group"
    >
      <Link to={item.id}>
        <div className="relative mb-3 flex h-[259px] flex-col items-center justify-center rounded-md bg-secondary-200 dark:rounded lg:mb-0 ltr:sm:mr-0 ltr:md:mr-0 ltr:lg:mr-3 rtl:sm:ml-0 rtl:md:ml-0 rtl:lg:ml-3">
          <div className="h-[235px] w-[266px] p-12">
            <img
              className="h-full w-full object-contain transition-all duration-300 group-hover:scale-105"
              src={img}
              alt={name}
            />
            {percent && (
              <Badge className="absolute top-3 bg-danger-600 font-normal text-white ltr:left-2 rtl:right-2">
                {percent}
              </Badge>
            )}
            <div className="hover-box invisible absolute top-2 flex flex-col opacity-0 transition-all duration-300 group-hover:visible group-hover:opacity-100 ltr:right-2 rtl:left-2">
              <button className="mb-1.5 rounded-full bg-white p-2.5">
                <Icon
                  icon="ph:heart-fill"
                  className="text-slate-400 hover:text-danger-600 dark:text-slate-400 dark:hover:text-danger-600"
                />
              </button>
              <button className="mb-1.5 rounded-full bg-white p-2.5">
                <Icon
                  icon="ph:eye"
                  className="text-slate-400 hover:text-danger-600 dark:text-slate-400 dark:hover:text-danger-600"
                />
              </button>
              <button className="mb-1.5 rounded-full bg-white p-2.5">
                <Icon
                  icon="jam:refresh-reverse"
                  className="text-slate-400 hover:text-danger-600 dark:text-slate-400 dark:hover:text-danger-600"
                />
              </button>
            </div>
          </div>
        </div>
      </Link>

      <div>
        <p className="pb-2 text-xs font-normal uppercase text-slate-900 dark:text-slate-300">
          {category}
        </p>
        <h6 className="w-full truncate pb-2 text-lg font-medium text-slate-900 dark:text-slate-300">
          <Link to={item.id}>{name}</Link>
        </h6>
        <p className="space-x-2 pb-2 rtl:space-x-reverse">
          <span className="text-lg font-semibold text-slate-900 dark:text-slate-300">
            ${price}
          </span>
          <del className="text-lg font-semibold text-slate-500 dark:text-slate-500">
            {oldPrice}
          </del>
        </p>
        {rating && (
          <span className="flex items-center space-x-[4px] pb-3 text-xs font-normal text-slate-900 dark:text-slate-300 rtl:space-x-reverse">
            <Icon icon="ph:star-fill" className="text-yellow-400" />
            <Icon icon="ph:star-fill" className="text-yellow-400" />
            <Icon icon="ph:star-fill" className="text-yellow-400" />
            <Icon icon="ph:star-fill" className="text-yellow-400" />
            <span className="ltr:pl-2 rtl:pr-2">{rating}</span>
          </span>
        )}
        <p className="pb-4 text-sm font-normal text-slate-500 dark:text-slate-500">
          {desc}
        </p>
        <div className="flex max-w-[370px] space-x-4 rtl:space-x-reverse">
          <CounterButton product={item} />

          <button
            onClick={() => handleAddToCart(item)}
            disabled={cartItems.some((cartItem) => cartItem.id === id)}
            className="ml-3 flex max-w-[202px] items-center rounded border border-slate-900 px-4 text-sm font-medium hover:bg-slate-900 hover:text-white disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-700 dark:hover:text-white rtl:mr-3"
            iconClass=" text-sm leading-none"
          >
            <Icon icon="heroicons:shopping-bag" className="ltr:mr-2 rtl:ml-2" />
            Add to Cart
          </button>
        </div>
      </div>
    </Card>
  );
};

export default ProductList;
