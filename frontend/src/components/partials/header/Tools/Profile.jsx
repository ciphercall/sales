import React from "react";
import Dropdown from "@/components/ui/Dropdown";
import Icon from "@/components/ui/Icon";
import { Menu, Transition } from "@headlessui/react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logOut } from "@/store/api/auth/authSlice";

import UserAvatar from "@/assets/images/all-img/user.png";
import DashboardService from "@/services/DashboardService";
import { toast } from "react-toastify";
import useCacheClear from "@/hooks/useCacheClear";

async function empSync() {
  try {
    await new DashboardService().empSync();

    toast.success("Emp Sync!");
  } catch (err) {
    console.log(err);
    toast.error("Something went wrong!");
  }
}

const profileLabel = () => {
  const { user } = useSelector((state) => state.auth);

  return (
    <div className="flex items-center">
      <div className="flex-1 ltr:mr-[10px] rtl:ml-[10px]">
        <div className="h-7 w-7 rounded-full lg:h-8 lg:w-8">
          <img
            src={UserAvatar}
            alt=""
            className="block h-full w-full rounded-full object-cover"
          />
        </div>
      </div>
      <div className="hidden flex-none items-center overflow-hidden text-ellipsis whitespace-nowrap text-sm font-normal text-slate-600 dark:text-white lg:flex">
        <span className="block w-[85px] overflow-hidden text-ellipsis whitespace-nowrap">
          {user?.name || "No user found"}
        </span>
        <span className="inline-block text-base ltr:ml-[10px] rtl:mr-[10px]">
          <Icon icon="heroicons-outline:chevron-down"></Icon>
        </span>
      </div>
    </div>
  );
};

const Profile = () => {
  const { clearing, clearCache } = useCacheClear();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const handleLogout = () => {
    // Clear user data from local storage
    localStorage.removeItem("user");
    dispatch(logOut());
  };

  const ProfileMenu = [
    {
      label: "Profile",
      icon: "heroicons-outline:user",

      action: () => {
        navigate("/profile");
      },
    },
    {
      label: "Chat",
      icon: "heroicons-outline:chat",
      action: () => {
        navigate("/chat");
      },
    },
    {
      label: "Email",
      icon: "heroicons-outline:mail",
      action: () => {
        navigate("/email");
      },
    },
    {
      label: "Todo",
      icon: "heroicons-outline:clipboard-check",
      action: () => {
        navigate("/todo");
      },
    },
    // {
    //   label: 'Settings',
    //   icon: 'heroicons-outline:cog',
    //   action: () => {
    //     navigate('/settings');
    //   }
    // },
    // {
    //   label: 'Price',
    //   icon: 'heroicons-outline:credit-card',
    //   action: () => {
    //     navigate('/pricing');
    //   }
    // },
    // {
    //   label: 'Faq',
    //   icon: 'heroicons-outline:information-circle',
    //   action: () => {
    //     navigate('/faq');
    //   }
    // },
    {
      label: clearing ? "Clearing cache…" : "Cache Clear",
      disabled: clearing,
      icon: "heroicons-outline:trash",
      action: async () => await clearCache(),
    },
    {
      label: "Employee Sync",
      icon: "heroicons-outline:user-plus",
      action: async () => await empSync(),
    },
    {
      label: "Logout",
      icon: "heroicons-outline:login",
      action: () => {
        dispatch(handleLogout);
      },
    },
  ];

  return (
    <Dropdown
      label={profileLabel()}
      classMenuItems="w-[220px] top-[58px] !rounded-2xl !border-emerald-100/80 !bg-white/95 p-2 shadow-[0_18px_50px_rgba(15,118,110,0.16)] backdrop-blur-xl dark:!border-slate-700/80 dark:!bg-slate-800/95 dark:shadow-[0_18px_50px_rgba(0,0,0,0.35)]"
    >
      {ProfileMenu.map((item, index) => (
        <Menu.Item key={index} disabled={item.disabled}>
          {({ active }) => (
            <div
              aria-disabled={item.disabled}
              onClick={() => !item.disabled && item.action()}
              className={`group mb-0.5 block cursor-pointer rounded-xl transition-all duration-200 last:mb-0 ${
                item.label === "Logout"
                  ? active
                    ? "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300"
                    : "text-rose-500 dark:text-rose-400"
                  : active
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
                    : "text-slate-600 dark:text-slate-300"
              }`}
            >
              <div className="px-2.5 py-2">
                <div className="flex items-center gap-3">
                  <span
                    className={`grid h-9 w-9 flex-none place-items-center rounded-lg text-lg transition-all duration-200 ${
                      item.label === "Logout"
                        ? "bg-rose-50 text-rose-500 group-hover:bg-rose-100 dark:bg-rose-500/10 dark:text-rose-400"
                        : "bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100 dark:bg-emerald-400/10 dark:text-emerald-400"
                    }`}
                  >
                    <Icon icon={item.icon} />
                  </span>
                  <span className="text-sm font-medium">{item.label}</span>
                </div>
              </div>
            </div>
          )}
        </Menu.Item>
      ))}
    </Dropdown>
  );
};

export default Profile;
