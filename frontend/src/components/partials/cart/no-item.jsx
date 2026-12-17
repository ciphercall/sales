import { Icon } from "@iconify/react";
import React from "react";

const NoItem = () => {
  return (
    <div className=" ">
      <div className="relative mx-auto flex h-40 w-40 items-center justify-center overflow-hidden rounded-full bg-slate-200/60 dark:bg-slate-700">
        <Icon icon="solar:cart-2-bold-duotone" className="relative h-32 w-32" />
      </div>
    </div>
  );
};

export default NoItem;
