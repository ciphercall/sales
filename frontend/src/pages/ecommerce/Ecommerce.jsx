import React, { useState } from "react";
import Card from "@/components/ui/Card";
import InputGroup from "@/components/ui/InputGroup";
import Icon from "@/components/ui/Icon";
import ProductBox from "@/components/partials/ecommerce/product-box";
import {
  categories,
  brands,
  price,
  ratings,
  selectOptions,
  selectCategory,
} from "@/constant/data";
import ProductList from "@/components/partials/ecommerce/product-list";
import CheckboxSingle from "@/components/partials/ecommerce/checkbox-single";
import clsx from "clsx";
import Select from "react-select";
import { useGetProductsQuery } from "@/store/api/shop/shopApiSlice";
import {
  updateSearchFilter,
  updateCategoryFilter,
} from "@/store/api/shop/action";
import { useSelector, useDispatch } from "react-redux";
import Alert from "@/components/ui/Alert";
import LoaderCircle from "@/components/Loader-circle";

export const Ecommerce = () => {
  // all products get
  const dispatch = useDispatch();

  const { data: getProduct, isLoading, isError, error } = useGetProductsQuery();

  const products = getProduct?.products || [];
  const searchFilter = useSelector((state) => state.cart.filters.search);
  const categoryFilter = useSelector((state) => state.cart.filters.category);
  const brandFilter = useSelector((state) => state.cart.filters.brand);

  const styles = {
    control: (provided, state) => ({
      ...provided,
      backgroundColor: "trasparent",
    }),

    option: (provided, state) => ({
      ...provided,
      fontSize: "14px",
    }),
  };
  // search
  const handleSearchChange = (event) => {
    const searchTerm = event.target.value;
    dispatch(updateSearchFilter(searchTerm));
  };
  // category
  const handleCategoryChange = (event) => {
    const category = event.target.value;
    dispatch(updateCategoryFilter(category));
  };
  // brand
  const handleBrandChange = (event) => {
    const brand = event.target.value;
    dispatch(updateBrandsFilter(brand));
  };
  const [view, setView] = useState("grid");

  const filteredProducts = products
    .filter((product) =>
      product.name.toLowerCase().includes(searchFilter.toLowerCase()),
    )

    .filter(
      (product) =>
        categoryFilter === "all" || product.category === categoryFilter,
    );

  if (isLoading) {
    return <LoaderCircle />;
  }
  if (isError) {
    return (
      <Alert>
        <div>Error.. {error?.message}</div>
      </Alert>
    );
  }
  return (
    <div>
      <div className="grid grid-cols-12 gap-5">
        <Card className="xs col-span-12 hidden h-max lg:col-span-3 lg:block">
          <InputGroup
            type="text"
            prepend={<Icon icon="heroicons-outline:search" />}
            placeholder="Search"
            merged
            value={searchFilter}
            onChange={handleSearchChange}
          />
          <div className="space-y-6 divide-y divide-slate-200 dark:divide-slate-700">
            <div className="space-y-1 ltr:-ml-6 ltr:pl-6 rtl:-mr-6 rtl:pr-6">
              <div className="pb-2 pt-5 text-xs font-semibold uppercase text-slate-800 dark:text-slate-200">
                categories
              </div>
              {categories.map((category, i) => (
                <div
                  className="flex justify-between space-y-1"
                  key={category.value}
                >
                  <label
                    key={category.value}
                    className="flex items-center space-x-3 text-sm font-normal text-slate-900 dark:text-slate-300 rtl:space-x-reverse"
                  >
                    <input
                      type="checkbox"
                      className="table-checkbox"
                      value={category.value}
                      checked={categoryFilter === category.value}
                      onChange={handleCategoryChange}
                    />
                    <span>{category.label}</span>
                  </label>
                  <span className="text-xs font-normal text-slate-500 dark:text-slate-500">
                    {category.count}
                  </span>
                </div>
              ))}

              <button className="pt-1 text-xs font-medium text-slate-900 dark:text-slate-300">
                View Less
              </button>
            </div>
            <div className="space-y-1 ltr:-ml-6 ltr:pl-6 rtl:-mr-6 rtl:pr-6">
              <div className="pb-2 pt-5 text-xs font-semibold uppercase text-slate-800 dark:text-slate-200">
                brands
              </div>
              {brands.map((brand, i) => (
                <div
                  className="flex justify-between space-y-1"
                  key={brand.value}
                >
                  <label
                    key={brand.value}
                    className="flex items-center space-x-3 text-sm font-normal text-slate-900 dark:text-slate-300 rtl:space-x-reverse"
                  >
                    <input
                      type="checkbox"
                      className="table-checkbox"
                      value={brand.value}
                    />
                    <span>{brand.label}</span>
                  </label>
                  <span className="text-xs font-normal text-slate-500 dark:text-slate-500">
                    {brand.count}
                  </span>
                </div>
              ))}

              <button className="pt-1 text-xs font-medium text-slate-900 dark:text-slate-300">
                View Less
              </button>
            </div>
            <div className="space-y-1 ltr:-ml-6 ltr:pl-6 rtl:-mr-6 rtl:pr-6">
              <div className="pb-2 pt-5 text-xs font-semibold uppercase text-slate-800 dark:text-slate-200">
                price
              </div>
              {price.map((item, i) => (
                <div
                  className="flex justify-between space-y-1"
                  key={item.value}
                >
                  <label
                    key={item.value}
                    className="flex items-center space-x-3 text-sm font-normal text-slate-900 dark:text-slate-300 rtl:space-x-reverse"
                  >
                    <input
                      type="checkbox"
                      className="table-checkbox"
                      value={item.value}
                    />
                    <span>{item.label}</span>
                  </label>
                  <span className="text-xs font-normal text-slate-500 dark:text-slate-500">
                    {item.count}
                  </span>
                </div>
              ))}
              {/* tests */}
            </div>
            <div className="space-y-1 ltr:-ml-6 ltr:pl-6 rtl:-mr-6 rtl:pr-6">
              <div className="pb-2 pt-5 text-xs font-semibold uppercase text-slate-800 dark:text-slate-200">
                ratings
              </div>
              {ratings.map((item, i) => (
                <CheckboxSingle key={i} item={item} />
              ))}
            </div>
          </div>
        </Card>

        <div className="col-span-12 lg:col-span-9">
          <div>
            {/* header for product filter */}
            <div className="mb-6 space-y-4 md:flex md:space-y-0">
              <div className="flex flex-1 items-center space-x-3 rtl:space-x-reverse">
                <button
                  type="button"
                  onClick={() => setView("grid")}
                  className={clsx(
                    "inline-flex h-11 w-11 items-center justify-center rounded border border-slate-400 text-slate-400 transition-all duration-200 dark:border-slate-700",
                    {
                      "border-slate-900 text-slate-900 dark:border-slate-300/80 dark:text-slate-200":
                        view === "grid",
                    },
                  )}
                >
                  <Icon icon="heroicons:view-columns" className="h-6 w-6" />
                </button>
                <button
                  onClick={() => setView("list")}
                  className={clsx(
                    "inline-flex h-11 w-11 items-center justify-center rounded border border-slate-400 text-slate-400 transition-all duration-200 dark:border-slate-700",
                    {
                      "border-slate-900 text-slate-900 dark:border-slate-300/80 dark:text-slate-200":
                        view === "list",
                    },
                  )}
                >
                  <Icon className="h-6 w-6" icon="heroicons:list-bullet" />
                </button>
              </div>
              <div className="flex-none items-center space-y-2 sm:flex sm:space-x-4 sm:space-y-0 sm:rtl:space-x-reverse">
                <div className="flex items-center space-x-3 rtl:space-x-reverse">
                  <label
                    htmlFor="select"
                    className="text-sm font-normal text-[#68768A]"
                  >
                    Show:
                  </label>
                  <Select
                    className="rounded text-sm font-normal text-[#68768A]"
                    classNamePrefix="select"
                    defaultValue={selectOptions[0]}
                    options={selectOptions}
                    styles={styles}
                    id="hh"
                  />
                </div>
                <div className="flex items-center space-x-3 rtl:space-x-reverse">
                  <label
                    htmlFor="select"
                    className="text-sm font-normal text-[#68768A]"
                  >
                    Sort by:
                  </label>
                  <Select
                    className="rounded text-sm font-normal text-[#68768A]"
                    classNamePrefix="select"
                    defaultValue={selectCategory[0]}
                    options={selectCategory}
                    styles={styles}
                    id="hh"
                  />
                </div>
              </div>
            </div>
            {/* content */}
            {/* product grid view */}
            {view === "grid" && (
              <div className="grid h-max grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-3">
                {filteredProducts.length > 0 ? (
                  filteredProducts?.map((item, i) => (
                    <ProductBox key={i} item={item} />
                  ))
                ) : (
                  <div className="col-span-12">
                    <Alert className="bg-red-500/40 py-2 text-white">
                      There is No Product
                    </Alert>
                  </div>
                )}
              </div>
            )}
            {/* product list view  */}
            {view === "list" && (
              <div className="h-max grid-cols-1 gap-5 space-y-3">
                {filteredProducts.length > 0 ? (
                  filteredProducts?.map((item, i) => (
                    <div key={`list_key_${i}`}>
                      <ProductList item={item} key={i} />
                    </div>
                  ))
                ) : (
                  <Alert className="bg-red-500/40 py-2 text-white">
                    There is No Product
                  </Alert>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
