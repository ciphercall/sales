import React from "react";
import Icon from "@/components/ui/Icon";
import clsx from "clsx";

const StepBox = ({ item, index, stepNumber }) => {
  const { step, title, icon } = item;
  return (
    <li
      className={clsx(
        "relative flex items-center justify-center rounded-t border-slate-300 bg-white text-center transition-all duration-150 after:absolute after:bottom-[-8px] after:w-full after:rounded-b dark:border-slate-700 dark:bg-slate-700 lg:border lg:px-3 lg:py-6 lg:after:h-2 xl:px-10 xl:py-7",
        {
          "text-success-500 after:bg-success-500": stepNumber > index,
          "text-slate-500 after:bg-slate-300 dark:text-slate-500 dark:after:bg-slate-700":
            stepNumber < index,
          "text-slate-900 after:bg-slate-900 dark:text-slate-300 dark:after:bg-slate-300":
            stepNumber === index,
        },
      )}
    >
      <div className="flex flex-col items-center justify-center space-y-3">
        <Icon className="h-8 w-8" icon={icon} />
        <div className="hidden text-base font-medium lg:block">
          {step}. {title}
        </div>
      </div>
    </li>
  );
};

export default StepBox;
