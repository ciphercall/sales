import React, { Fragment, useState } from "react";
import Badge from "@/components/ui/Badge";
import Icon from "@/components/ui/Icon";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { Tab } from "@headlessui/react";
import CounterButton from "@/components/partials/ecommerce/counter-button";
import blackJumper from "@/assets/images/e-commerce/product-card/classical-black-tshirt.png";
import one from "@/assets/images/e-commerce/productDetails/1.png";
import two from "@/assets/images/e-commerce/productDetails/2.png";
import three from "@/assets/images/e-commerce/productDetails/3.png";
import gmail from "@/assets/images/e-commerce/productDetails/gmail.svg";
import facebook from "@/assets/images/e-commerce/productDetails/facebook.svg";
import twitter from "@/assets/images/e-commerce/productDetails/twitter.svg";
import insta from "@/assets/images/e-commerce/productDetails/insta.svg";
import linkedin from "@/assets/images/e-commerce/productDetails/linkedin.svg";

import { useParams, useNavigate } from "react-router-dom";
import ThumbSliderCom from "@/components/partials/ecommerce/thumb-slider";
import { useGetProductQuery } from "@/store/api/shop/shopApiSlice";
import { addToCart, updateQuantity } from "@/store/api/shop/cartSlice";
import { useDispatch, useSelector } from "react-redux";
import Alert from "@/components/ui/Alert";
import LoaderCircle from "@/components/Loader-circle";

export const ProductDetails = () => {
  const colors = [
    { code: "Black" },
    { code: "Pink" },
    { code: "Orange" },
    { code: "Red" },
    { code: "Yellow" },
  ];
  const sizes = [{ code: "S" }, { code: "M" }, { code: "L" }, { code: "XL" }];

  const lists = [
    {
      id: 1,
    },
    {
      id: 2,
    },
    {
      id: 3,
    },
    {
      id: 4,
    },
    {
      id: 5,
    },
    {
      id: 6,
    },
  ];
  const lists1 = [
    {
      id: 1,
      text: "Brand : Easy",
    },
    {
      id: 2,
      text: "Material : Cotton",
    },
    {
      id: 3,
      text: "Material : Cotton",
    },
    {
      id: 4,
      text: "Pattern : Solid Color",
    },
    {
      id: 5,
      text: "Collar : Square Neck",
    },
    {
      id: 6,
      text: "Color : As given picture",
    },
    {
      id: 7,
      text: "Sleeve Length : Long Sleeve",
    },
  ];
  const lists2 = [
    {
      id: 1,
      text: "Plate Type : Slim",
    },
    {
      id: 2,
      text: "Sales Channel Type : E-commerce Only Sells Online",
    },
    {
      id: 3,
      text: "Material Composition : 100% Cotton",
    },
    {
      id: 4,
      text: "Size : M,L,XL",
    },
    {
      id: 5,
      text: 'M- long: 29", body: 40"',
    },
    {
      id: 6,
      text: 'L- long: 30 ", body: 42"',
    },
    {
      id: 7,
      text: 'XL- long: 31", body: 44"',
    },
  ];

  const buttons = [
    {
      title: "Description",
    },
    {
      title: "Additional Information",
    },
  ];

  const dispatch = useDispatch();

  const [color, setColor] = useState("Black");
  const [size, setSize] = useState("S");
  let { id } = useParams();
  const {
    data: getProduct,
    isLoading,
    isError,
    error,
  } = useGetProductQuery(id);
  const product = getProduct?.product;
  const cartItems = useSelector((state) => state.cart.items);
  const handleAddToCart = () => {
    dispatch(
      addToCart({
        id: product.id,
        name: product.name,
        price: product.price,
        img: product.img,
      }),
    );
  };
  const isValidID = product && product.id === id;

  if (isLoading) {
    return <LoaderCircle />;
  }
  if (isError || error) {
    return (
      <Alert className="alert-danger" icon="heroicons:information-circle">
        Error: {error.message}
      </Alert>
    );
  }
  if (!isValidID) {
    return (
      <div>
        <Alert className="alert-danger" icon="heroicons:information-circle">
          Your id <strong>{id}</strong> is not Matching
        </Alert>
      </div>
    );
  }

  return (
    <div className="w-full rounded-lg bg-white p-6 dark:bg-slate-800">
      <div className="pb-5">
        <div className="grid grid-cols-12 space-y-4 sm:space-y-4 md:space-x-6 md:space-y-0 rtl:space-x-reverse">
          <div className="col-span-12 space-y-4 md:col-span-5 lg:col-span-4">
            <ThumbSliderCom product={product} />
          </div>
          <div className="col-span-12 space-y-2 md:col-span-7 lg:col-span-8">
            <div className="space-y-2">
              <h1 className="text-xl font-medium text-slate-900 dark:text-slate-300 lg:text-2xl">
                {product?.name}
              </h1>
              <p className="flex items-center space-x-1.5 text-sm font-normal text-slate-900 dark:text-slate-300 lg:text-base rtl:space-x-reverse">
                <Icon icon="ph:star-fill" className="text-yellow-400" />
                <Icon icon="ph:star-fill" className="text-yellow-400" />
                <Icon icon="ph:star-fill" className="text-yellow-400" />
                <Icon icon="ph:star-fill" className="text-yellow-400" />
                <Icon icon="ph:star-fill" className="text-slate-300/80" />
                <span className="text-slate-500 dark:text-slate-400 ltr:pl-2 rtl:pr-2">
                  (789 reviews)
                </span>
              </p>
              <div className="flex items-center space-x-2 rtl:space-x-reverse">
                <p className="text-sm font-normal text-slate-500 dark:text-slate-400 lg:text-base">
                  Brand:
                </p>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-300 lg:text-base">
                  {product.brand}
                </p>
              </div>
              <div className="flex items-center space-x-2 rtl:space-x-reverse">
                <p className="text-sm font-normal text-slate-500 dark:text-slate-400 lg:text-base">
                  Available:
                </p>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-300 lg:text-base">
                  In Stock
                </p>
              </div>
              <p className="text-sm font-normal text-slate-500 dark:text-slate-400 lg:text-base">
                {product?.desc}
              </p>
            </div>
            <div className="pb-1">
              <div className="mb-4">
                <div className="mb-3 flex items-center space-x-2 pb-2 rtl:space-x-reverse">
                  <p className="text-sm font-normal text-slate-500 dark:text-slate-400 lg:text-base">
                    Color:
                  </p>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-300 lg:text-base">
                    {color}
                  </p>
                </div>
                <div className="flex h-6 space-x-4 rtl:space-x-reverse">
                  {colors.map((innerColor, i) => {
                    return (
                      <label key={i}>
                        <input
                          type="radio"
                          name="color"
                          value={innerColor.code}
                          onChange={() => setColor(innerColor.code)}
                          className="hidden"
                        />
                        <div
                          style={{ backgroundColor: innerColor.code }}
                          className={`h-7 w-7 ${
                            innerColor.code === color
                              ? "ring-slate-900 dark:ring-slate-300"
                              : "ring-slate-300"
                          } cursor-pointer rounded-sm ring-1 ring-slate-400 ring-offset-2 ring-offset-white dark:ring-slate-900 dark:ring-offset-slate-700`}
                        />
                      </label>
                    );
                  })}
                </div>
              </div>
              <div>
                <div className="mb-3 flex items-center space-x-2 pb-2 rtl:space-x-reverse">
                  <p className="text-sm font-normal text-slate-500 dark:text-slate-400 lg:text-base">
                    Size:
                  </p>
                  <p className="text-base font-medium text-slate-900 dark:text-slate-300">
                    {size}
                  </p>
                </div>
                <div className="mb-4 flex h-6 items-center space-x-4 rtl:space-x-reverse">
                  {sizes.map((list, i) => {
                    return (
                      <label key={i}>
                        <input
                          type="radio"
                          name="color"
                          value={list.code}
                          onChange={() => setSize(list.code)}
                          className="hidden h-7 w-7"
                        />
                        <div
                          style={{ backgroundColor: list.code }}
                          className={`h-7 w-7 ${
                            list.code === size
                              ? "ring-slate-900 dark:ring-slate-300"
                              : ""
                          } flex cursor-pointer items-center justify-center rounded-sm ring-1 ring-slate-400 ring-offset-2 ring-offset-white dark:ring-slate-900 dark:ring-offset-slate-700`}
                        >
                          {list.code}
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="w-full border-t border-slate-300 dark:border-slate-600"></div>

            <div className="overflow-x-auto">
              <div className="inline-block max-w-full align-middle">
                <div className="overflow-hidden">
                  <table className="min-w-full">
                    <tbody className="bg-white dark:bg-slate-800">
                      <tr className="space-x-6 rtl:space-x-reverse">
                        <td className="table-td py-2 pl-0 text-sm font-normal text-slate-500 dark:text-slate-400 lg:text-base rtl:pr-0">
                          Price:
                        </td>
                        <td className="table-td space-x-2 py-2 rtl:space-x-reverse">
                          <span className="text-base font-semibold text-slate-900 dark:text-slate-300 lg:text-xl">
                            ${product?.price}
                          </span>
                          <del className="text-base font-semibold text-slate-500 dark:text-slate-400 lg:text-xl">
                            {product.oldPrice}
                          </del>
                          <Badge className="bg-danger-600 text-[10px] font-normal text-white">
                            <span>40%</span>
                          </Badge>
                        </td>
                      </tr>
                      <tr className="space-x-1 rtl:space-x-reverse">
                        <td className="table-td py-2 pl-0 text-sm font-normal text-slate-500 dark:text-slate-400 lg:text-base rtl:pr-0">
                          Quantity:
                        </td>
                        <td className="table-td py-2">
                          <CounterButton product={product} />
                        </td>
                      </tr>
                      <tr className="space-x-1 rtl:space-x-reverse">
                        <td className="table-td py-2 pl-0 text-sm font-normal text-slate-500 dark:text-slate-400 lg:text-base rtl:pr-0">
                          Total Price:
                        </td>
                        <td className="table-td py-2 text-base font-semibold text-slate-900 lg:text-xl">
                          $336
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="flex space-x-4 pb-5 rtl:space-x-reverse">
              <Button
                onClick={handleAddToCart}
                disabled={cartItems.some((cartItem) => cartItem.id === id)}
                text="Add to Cart"
                icon="heroicons:shopping-bag"
                className="btn-outline-dark btn-sm flex w-[180px] items-center font-medium hover:bg-slate-900 hover:text-white dark:text-white dark:hover:bg-slate-700 dark:hover:text-white"
                iconClass=" text-sm leading-none"
              />
              <Button
                text="Buy Now"
                className="btn-outline-dark btn-sm flex w-[180px] items-center bg-slate-900 font-medium text-white hover:bg-white hover:text-slate-900 dark:bg-slate-800 dark:hover:!bg-slate-700 dark:hover:text-white"
                iconClass=" text-sm leading-none"
              />
              <Button
                icon="octicon:heart-16"
                className="btn-outline-secondary btn-sm flex w-[40px] items-center border font-medium hover:bg-slate-900 hover:text-white dark:border-slate-600 dark:hover:border-slate-600 dark:hover:bg-slate-700 dark:hover:text-white"
                iconClass=" text-sm leading-none"
              />
              <Button
                icon="eva:repeat-fill"
                className="btn-outline-secondary btn-sm flex w-[40px] items-center border font-medium hover:bg-slate-900 hover:text-white dark:border-slate-600 dark:hover:border-slate-600 dark:hover:bg-slate-700 dark:hover:text-white"
                iconClass=" text-sm leading-none"
              />
            </div>
            <div className="flex space-x-3 rtl:space-x-reverse">
              <p className="text-sm font-normal text-slate-500 dark:text-slate-400 lg:text-base">
                Share to:
              </p>
              <div className="flex items-center space-x-3 rtl:space-x-reverse">
                <button
                  type="button"
                  className="flex h-8 w-8 items-center justify-center rounded border p-2 dark:border-slate-600"
                >
                  <img className="h-full w-full" src={gmail} alt="" />
                </button>
                <button
                  type="button"
                  className="flex h-8 w-8 items-center justify-center rounded border p-2 dark:border-slate-600"
                >
                  <img className="h-full w-full" src={facebook} alt="" />
                </button>
                <button
                  type="button"
                  className="flex h-8 w-8 items-center justify-center rounded border p-2 dark:border-slate-600"
                >
                  <img className="h-full w-full" src={twitter} alt="" />
                </button>
                <button
                  type="button"
                  className="flex h-8 w-8 items-center justify-center rounded border p-2 dark:border-slate-600"
                >
                  <img className="h-full w-full" src={insta} alt="" />
                </button>
                <button
                  type="button"
                  className="flex h-8 w-8 items-center justify-center rounded border p-2 dark:border-slate-600"
                >
                  <img className="h-full w-full" src={linkedin} alt="" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-5">
        <div className="border-1 rounded border dark:border-slate-700">
          <Card>
            <Tab.Group>
              <Tab.List className="space-x-0 md:space-x-4 lg:space-x-8 rtl:space-x-reverse">
                {buttons.map((item, i) => (
                  <Tab as={Fragment} key={i}>
                    {({ selected }) => (
                      <button
                        className={`foucs:ring-0 relative mb-7 bg-white px-2 text-lg font-medium capitalize ring-0 transition duration-150 before:absolute before:bottom-[-6px] before:left-1/2 before:h-[1.5px] before:-translate-x-1/2 before:bg-slate-900 before:transition-all before:duration-150 focus:outline-none dark:bg-slate-800 dark:before:bg-slate-300 lg:text-xl ${
                          selected
                            ? "font-md text-lg text-slate-900 before:w-full dark:text-slate-300 lg:text-xl"
                            : "font-md text-lg text-slate-500 before:w-0 dark:text-slate-500 lg:text-xl"
                        } `}
                      >
                        {item.title}
                      </button>
                    )}
                  </Tab>
                ))}
              </Tab.List>
              <Tab.Panels>
                <Tab.Panel>
                  <div className="text-sm font-normal text-slate-600 dark:text-slate-400 lg:text-base">
                    <p>
                      Lorem ipsum dolor sit amet, consetetur sadipscing elitr,
                      sed diam nonumy eirmod tempor invidunt ut labore et dolore
                      magna. Lorem ipsum dolor sit amet, consetetur sadipscing
                      elitr, sed diam nonumy eirmod tempor invidunt ut labore et
                      dolore magna. Lorem ipsum dolor sit amet, consetetur
                      sadipscing elitr, sed diam nonumy eirmod tempor invidunt
                      ut labore et dolore magna.
                    </p>
                    <ul className="bg-slate-white ml-14 space-y-3 rounded-md p-6 dark:bg-slate-800 lg:ml-28">
                      {lists.map((item, i) => (
                        <li
                          key={i}
                          className="flex items-center space-x-2 text-sm text-slate-600 dark:text-slate-400 lg:text-base rtl:space-x-reverse"
                        >
                          <span className="inline-block h-[10px] w-[10px] rounded-full bg-slate-900 dark:bg-slate-400"></span>
                          <span>Lorem ipsum dolor sit amet.</span>
                        </li>
                      ))}
                    </ul>
                    <p className="text-sm font-normal text-slate-600 dark:text-slate-400 lg:text-base">
                      Lorem ipsum dolor sit amet, consetetur sadipscing elitr,
                      sed diam nonumy eirmod tempor invidunt ut labore et dolore
                      magna. Lorem ipsum dolor sit amet, consetetur sadipscing
                      elitr, sed diam nonumy eirmod tempor invidunt ut labore et
                      dolore magna. Lorem ipsum dolor sit amet, consetetur
                      sadipscing elitr, sed diam nonumy eirmod tempor invidunt
                      ut labore et dolore magna.
                    </p>
                  </div>
                </Tab.Panel>
                <Tab.Panel>
                  <div className="text-sm font-normal text-slate-600 dark:text-slate-400">
                    <div className="flex items-start justify-between pb-4">
                      <ul className="bg-slate-white space-y-3 rounded-md dark:bg-slate-800">
                        {lists1.map((item, i) => (
                          <li
                            key={i}
                            className="flex items-center space-x-2 text-sm text-slate-600 dark:text-slate-400 lg:text-base rtl:space-x-reverse"
                          >
                            <span className="inline-block h-[10px] w-[10px] rounded-full bg-slate-900 dark:bg-slate-400"></span>
                            <span>{item.text}</span>
                          </li>
                        ))}
                      </ul>
                      <ul className="bg-slate-white space-y-3 rounded-md dark:bg-slate-800">
                        {lists2.map((item, i) => (
                          <li
                            key={i}
                            className="flex items-center space-x-2 text-sm text-slate-600 dark:text-slate-400 lg:text-base rtl:space-x-reverse"
                          >
                            <span className="inline-block h-[10px] w-[10px] rounded-full bg-slate-900 dark:bg-slate-400"></span>
                            <span>{item.text}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <p className="text-sm font-normal text-slate-600 dark:text-slate-400 lg:text-base">
                      Lorem ipsum dolor sit amet, consetetur sadipscing elitr,
                      sed diam nonumy eirmod tempor invidunt ut labore et dolore
                      magna. Lorem ipsum dolor sit amet, consetetur sadipscing
                      elitr, sed diam nonumy eirmod tempor invidunt ut labore et
                      dolore magna. Lorem ipsum dolor sit amet, consetetur
                      sadipscing elitr, sed diam nonumy eirmod tempor invidunt
                      ut labore et dolore magna.
                    </p>
                  </div>
                </Tab.Panel>
              </Tab.Panels>
            </Tab.Group>
          </Card>
        </div>
        <div className="border-1 rounded border p-6 dark:border-slate-700">
          <h6 className="pb-6 text-lg text-slate-900 dark:text-slate-300 lg:text-xl">
            Reviews & Ratings
          </h6>
          <div className="space-y-12">
            <div className="grid grid-cols-12 rounded bg-secondary-100 p-6 dark:bg-slate-700">
              <div className="order-2 col-span-12 mt-3 flex items-center justify-center space-x-3 md:order-1 md:col-span-6 md:mt-0 md:justify-start rtl:space-x-reverse">
                <div className="flex items-center font-medium">
                  <p className="text-base text-slate-900 dark:text-slate-300 lg:text-lg">
                    4.2
                  </p>
                  <p className="text-sm text-slate-500 dark:text-slate-400 lg:text-base">
                    /5
                  </p>
                </div>
                <div className="flex items-center text-sm font-normal text-slate-900 dark:text-slate-300 md:justify-start lg:text-base">
                  <div className="flex items-center space-x-1.5">
                    <Icon icon="ph:star-fill" className="text-yellow-400" />
                    <Icon icon="ph:star-fill" className="text-yellow-400" />
                    <Icon icon="ph:star-fill" className="text-yellow-400" />
                    <Icon icon="ph:star-fill" className="text-yellow-400" />
                    <Icon icon="ph:star-fill" className="text-slate-300/80" />
                  </div>
                  <div className="text-slate-500 dark:text-slate-400">
                    (789 reviews)
                  </div>
                </div>
              </div>
              <div className="order-1 col-span-12 flex items-center justify-center md:order-2 md:col-span-6 md:justify-end">
                <button
                  type="button"
                  className="rounded bg-yellow-500 px-6 py-3 text-sm text-white lg:text-base"
                >
                  Rate this product
                </button>
              </div>
            </div>
            <div className="flex space-x-3 rtl:space-x-reverse">
              <div className="h-14 w-14 flex-none overflow-hidden rounded-full bg-white object-cover ring-1">
                <img
                  className="h-full w-full object-contain"
                  src={blackJumper}
                />
              </div>
              <div>
                {" "}
                <div>
                  <p className="pb-1 text-sm font-medium text-slate-900 dark:text-slate-300 lg:text-base">
                    Devied Beakhum
                  </p>
                  <p className="pb-1 text-xs font-normal text-slate-500 dark:text-slate-400">
                    08-03-2023
                  </p>
                  <p className="flex items-center space-x-1.5 pb-3 text-sm font-normal text-slate-900 dark:text-slate-300 lg:text-base rtl:space-x-reverse">
                    <Icon icon="ph:star-fill" className="text-yellow-400" />
                    <Icon icon="ph:star-fill" className="text-yellow-400" />
                    <Icon icon="ph:star-fill" className="text-yellow-400" />
                    <Icon icon="ph:star-fill" className="text-yellow-400" />
                    <Icon icon="ph:star-fill" className="text-yellow-400" />
                  </p>
                  <p className="pb-4 text-sm text-slate-500 dark:text-slate-400 lg:text-base">
                    Lorem ipsum dolor sit amet, consetetur sadipscing elitr, sed
                    diam nonumy eirmod tempor invidunt ut labore et dolore
                    magna. Lori ipsum dolor sit amet, consetetur sadipscing
                    elitr, sed diam nonumy eirmod tempor invidunt.
                  </p>
                  <div className="flex space-x-2 pb-3 rtl:space-x-reverse">
                    <p className="text-sm font-normal text-slate-500 dark:text-slate-400 lg:text-base">
                      Info:
                    </p>
                    <p className="text-sm font-medium text-[#10B26C] lg:text-base">
                      Verified Purchase
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-12">
                  <div className="col-span-12 flex justify-end space-x-4 rtl:space-x-reverse">
                    <p className="flex items-center space-x-2 rtl:space-x-reverse">
                      <span className="cursor-pointer">
                        <Icon icon="heroicons:hand-thumb-up" />
                      </span>
                      <span>02</span>
                    </p>
                    <p className="flex items-center space-x-2 rtl:space-x-reverse">
                      <span className="cursor-pointer">
                        <Icon icon="carbon:reply" />
                      </span>
                      <span>00</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex space-x-3 rtl:space-x-reverse">
              <div className="h-14 w-14 flex-none overflow-hidden rounded-full bg-white object-cover ring-1">
                <img
                  className="h-full w-full object-contain"
                  src={blackJumper}
                />
              </div>
              <div>
                {" "}
                <div>
                  <p className="pb-1 text-sm font-medium text-slate-900 dark:text-slate-300 lg:text-base">
                    Devied Beakhum
                  </p>
                  <p className="pb-1 text-xs font-normal text-slate-500 dark:text-slate-400">
                    08-03-2023
                  </p>
                  <p className="flex items-center space-x-1.5 pb-3 text-sm font-normal text-slate-900 dark:text-slate-300 lg:text-base rtl:space-x-reverse">
                    <Icon icon="ph:star-fill" className="text-yellow-400" />
                    <Icon icon="ph:star-fill" className="text-yellow-400" />
                    <Icon icon="ph:star-fill" className="text-yellow-400" />
                    <Icon icon="ph:star-fill" className="text-yellow-400" />
                    <Icon icon="ph:star-fill" className="text-yellow-400" />
                  </p>
                  <p className="pb-4 text-sm text-slate-500 dark:text-slate-400 lg:text-base">
                    Lorem ipsum dolor sit amet, consetetur sadipscing elitr, sed
                    diam nonumy eirmod tempor invidunt ut labore et dolore
                    magna. Lori ipsum dolor sit amet, consetetur sadipscing
                    elitr, sed diam nonumy eirmod tempor invidunt.
                  </p>
                  <div className="flex space-x-2 pb-3 rtl:space-x-reverse">
                    <p className="text-sm font-normal text-slate-500 dark:text-slate-400 lg:text-base">
                      Info:
                    </p>
                    <p className="text-sm font-medium text-[#10B26C] lg:text-base">
                      Verified Purchase
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-12">
                  <div className="col-span-12 mb-3">
                    <div className="mb-9 flex space-x-2 rtl:space-x-reverse">
                      <div className="h-[90px] w-[90px] overflow-hidden rounded bg-slate-100 p-1">
                        <img
                          className="h-full w-full object-contain"
                          src={three}
                        />
                      </div>
                      <div className="h-[90px] w-[90px] overflow-hidden rounded bg-slate-100 p-1">
                        <img
                          className="h-full w-full object-contain"
                          src={one}
                        />
                      </div>
                      <div className="h-[90px] w-[90px] overflow-hidden rounded bg-slate-100 p-1">
                        <img
                          className="h-full w-full object-contain"
                          src={two}
                        />
                      </div>
                    </div>
                    <div className="max-h-[400px] max-w-[346px] overflow-hidden rounded bg-slate-100 p-1">
                      <img
                        className="h-full w-full object-contain"
                        src={three}
                      />
                    </div>
                  </div>
                  <div className="col-span-12 flex justify-end space-x-4 rtl:space-x-reverse">
                    <p className="flex items-center space-x-2 rtl:space-x-reverse">
                      <span className="cursor-pointer">
                        <Icon icon="heroicons:hand-thumb-up" />
                      </span>
                      <span>02</span>
                    </p>
                    <p className="flex items-center space-x-2 rtl:space-x-reverse">
                      <span className="cursor-pointer">
                        <Icon icon="carbon:reply" />
                      </span>
                      <span>00</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
