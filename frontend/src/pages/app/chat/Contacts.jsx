import React from "react";
import { useSelector, useDispatch } from "react-redux";
import { openChat } from "./store";

const Contacts = ({ contact }) => {
  const { fullName, avatar, status, lastmessage, unredmessage } = contact;

  const dispatch = useDispatch();

  return (
    <div
      className="group block w-full cursor-pointer py-5 outline-none transition-all duration-150 hover:bg-slate-100 focus:ring-0 dark:hover:bg-slate-600 dark:hover:bg-opacity-70"
      onClick={() => {
        dispatch(
          openChat({
            contact,
            activechat: true,
          }),
        );
      }}
    >
      <div className="flex space-x-3 px-6 rtl:space-x-reverse">
        <div className="flex-none">
          <div className="relative h-10 w-10 rounded-full">
            <span
              className={`status absolute -right-0 top-0 inline-block h-[10px] w-[10px] rounded-full ring-1 ring-white ${status === "active" ? "bg-success-500" : "bg-secondary-500"} `}
            ></span>
            <img
              src={avatar}
              alt=""
              className="block h-full w-full rounded-full object-cover"
            />
          </div>
        </div>
        <div className="flex flex-1 text-start">
          <div className="flex-1">
            <span className="mb-[2px] block text-sm font-medium text-slate-800 dark:text-slate-300">
              {fullName}
            </span>
            <span className="block text-xs font-normal text-slate-600 dark:text-slate-300">
              {lastmessage.slice(0, 14) + "..."}
            </span>
          </div>
          <div className="flex-none ltr:text-right rtl:text-end">
            <span className="block text-xs font-normal text-slate-400 dark:text-slate-400">
              12:20 pm
            </span>
            {unredmessage > 0 && (
              <span className="inline-flex h-4 w-4 flex-col items-center justify-center rounded-full bg-[#FFC155] text-[10px] font-medium text-white">
                {unredmessage}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Contacts;
