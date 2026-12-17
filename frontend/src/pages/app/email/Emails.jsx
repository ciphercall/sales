import React, { useState } from "react";
import Icon from "@/components/ui/Icon";
import { useDispatch, useSelector } from "react-redux";
import Checkbox from "@/components/ui/Checkbox";
import {
  setCheck,
  setFaveCheck,
  deleteEmail,
  toggleSingleModal,
  toggleReadMail,
} from "./store";

const Emails = ({ email }) => {
  const { isread, image, title, desc, lastime, is_checked, isfav, id } = email;

  const dispatch = useDispatch();

  const handleCheck = (id) => {
    return (event) => {
      dispatch(setCheck(id));
    };
  };
  const handleFavorite = (id) => {
    return (event) => {
      dispatch(setFaveCheck(id));
    };
  };

  return (
    <li
      className="group relative flex cursor-pointer items-center space-x-6 px-7 py-3 hover:bg-slate-50 dark:hover:bg-transparent md:py-6 rtl:space-x-reverse"
      onClick={() => {
        dispatch(toggleSingleModal(email));
        // make is read true when clicked
        dispatch(toggleReadMail(id));
      }}
    >
      <div>
        <Checkbox value={is_checked} onChange={handleCheck(id)} name="email" />
      </div>

      <div>
        <label>
          <input
            type="checkbox"
            checked={isfav}
            className="hidden"
            onChange={handleFavorite(id)}
          />
          {isfav ? (
            <Icon
              icon="heroicons-solid:star"
              className="relative cursor-pointer text-xl leading-[1] text-[#FFCE30]"
            />
          ) : (
            <Icon
              icon="heroicons:star"
              className="relative cursor-pointer text-xl leading-[1] text-slate-400"
            />
          )}
        </label>
      </div>

      <div className="flex items-center space-x-3 rtl:space-x-reverse">
        <div className="flex-none">
          <div className="h-8 w-8 rounded-full text-white">
            <img
              src={image}
              alt=""
              className="block h-full w-full object-cover"
            />
          </div>
        </div>
        <div
          className={`min-w-max flex-1 text-sm ${
            isread === true
              ? "font-normal text-slate-800 dark:text-slate-400"
              : "font-medium text-slate-900 dark:text-slate-300"
          } `}
        >
          Esther Howard
        </div>
      </div>

      <p className="truncate">
        <span
          className={`text-sm ${
            isread === true
              ? "font-normal dark:text-slate-300"
              : "font-medium text-slate-900 dark:text-slate-300"
          } `}
        >
          {title.slice(0, 18)}
        </span>

        <span className="text-sm font-normal text-slate-600 dark:text-slate-300">
          {desc}
        </span>
      </p>

      <div className="grow"></div>

      <span>
        <div className="flex flex-1 items-center space-x-4 rtl:space-x-reverse">
          <span className="flex-none space-x-2 text-xs text-slate-900 dark:text-slate-300 rtl:space-x-reverse">
            <span>{lastime}</span>
          </span>
        </div>
        <span
          className="invisible absolute top-1/2 flex h-full w-[100px] -translate-y-1/2 flex-col items-center justify-center bg-white opacity-0 group-hover:visible group-hover:bg-slate-100 group-hover:opacity-100 dark:text-slate-300 dark:group-hover:bg-slate-800 ltr:right-0 rtl:left-0"
          onClick={(e) => {
            dispatch(deleteEmail(id));
            e.stopPropagation();
          }}
        >
          <Icon
            icon="heroicons-outline:trash"
            className="transition duration-150 hover:text-danger-500"
          />
        </span>
      </span>
    </li>
  );
};

export default Emails;
