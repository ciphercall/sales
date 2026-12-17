import React from "react";
import Switch from "@/components/ui/Switch";
import useMenuHidden from "@/hooks/useMenuHidden";

const MenuHidden = () => {
  const [menuHidden, setMenuHidden] = useMenuHidden();
  return (
    <div className="flex justify-between">
      <div className="text-base font-normal text-slate-600 dark:text-slate-300">
        Menu Hidden
      </div>
      <Switch
        value={menuHidden}
        onChange={() => setMenuHidden(!menuHidden)}
        id="semi_nav_tools3"
      />
    </div>
  );
};

export default MenuHidden;
