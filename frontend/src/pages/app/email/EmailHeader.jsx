import React, { useState } from "react";
import Icon from "@/components/ui/Icon";
import Dropdown from "@/components/ui/Dropdown";
import Checkbox from "@/components/ui/Checkbox";
import { Menu } from "@headlessui/react";
import useWidth from "@/hooks/useWidth";
import { toggleMobileEmailSidebar, setAllCheck } from "./store";
import { useDispatch, useSelector } from "react-redux";
const EmailHeader = ({ onChange, checkboxChange, emails }) => {
  const { width, breakpoints } = useWidth();
  const { mobileEmailSidebar } = useSelector((state) => state.email);

  const actions = [
    {
      name: "Reset Sort",
      icon: "heroicons-outline:sort-ascending",
    },
    {
      name: "Sort A-Z ",
      icon: "heroicons-outline:sort-ascending",
    },
    {
      name: " Sort Z-A ",
      icon: "heroicons-outline:sort-descending",
    },
  ];
  const dispatch = useDispatch();
  const handleCheckAll = () => {
    dispatch(setAllCheck());
  };

  return (
    <div className="sticky top-0 z-[44] items-center justify-between rounded-t-md border-b border-slate-100 bg-white px-6 pb-4 pt-6 dark:border-slate-700 dark:bg-slate-800 md:flex">
      <div className="flex items-center space-x-3 rtl:space-x-reverse">
        {width < breakpoints.lg && (
          <div
            className="flex h-6 w-6 cursor-pointer flex-col items-center justify-center rounded-full bg-slate-100 text-sm dark:bg-slate-900 dark:text-slate-400 md:h-8 md:w-8 md:text-base"
            onClick={() =>
              dispatch(toggleMobileEmailSidebar(!mobileEmailSidebar))
            }
          >
            <Icon icon="heroicons-outline:menu-alt-2" />
          </div>
        )}
        <div className="flex max-w-[180px] items-center space-x-1 rtl:space-x-reverse">
          <div>
            <Checkbox
              value={emails.every((email) => email.is_checked)}
              onChange={handleCheckAll}
            />
          </div>

          <div>
            <input
              onChange={onChange}
              type="text"
              placeholder="Search Email"
              className="font-regular rounded bg-transparent px-2 py-1 text-sm text-slate-600 transition duration-150 focus:outline-none dark:text-slate-300"
            />
          </div>
        </div>
      </div>
      <div className="hidden md:block">
        <Dropdown
          classMenuItems="w-[130px]"
          label={
            <span className="bg-gray-500-f7 inline-flex h-8 w-8 flex-col items-center justify-center rounded-full bg-slate-100 text-lg dark:bg-slate-900 dark:text-slate-400">
              <Icon icon="heroicons-outline:dots-vertical" />
            </span>
          }
        >
          {actions.map((item, i) => (
            <Menu.Item key={i}>
              <div
                className={` ${"hover:bg-slate-900 hover:text-white dark:text-slate-300 dark:hover:bg-slate-600 dark:hover:bg-opacity-70"} flex w-full cursor-pointer items-center space-x-2 border-b border-b-gray-500 border-opacity-10 px-4 py-2 text-sm capitalize text-slate-600 first:rounded-t last:mb-0 last:rounded-b rtl:space-x-reverse`}
              >
                <span className="text-base">
                  <Icon icon={item.icon} />
                </span>
                <span>{item.name}</span>
              </div>
            </Menu.Item>
          ))}
        </Dropdown>
      </div>
    </div>
  );
};

export default EmailHeader;
