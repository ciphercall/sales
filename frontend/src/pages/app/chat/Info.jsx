import React from "react";
import SimpleBar from "simplebar-react";
import { useSelector } from "react-redux";
import Icon from "@/components/ui/Icon";

// import images
import Image1 from "@/assets/images/chat/sd1.png";
import Image2 from "@/assets/images/chat/sd2.png";
import Image3 from "@/assets/images/chat/sd3.png";
import Image4 from "@/assets/images/chat/sd4.png";
import Image5 from "@/assets/images/chat/sd5.png";
import Image6 from "@/assets/images/chat/sd6.png";

const socials = [
  {
    name: "facebook",
    icon: "bi:facebook",
    link: "#",
  },
  {
    name: "twitter",
    link: "#",
    icon: "bi:twitter",
  },
  {
    name: "instagram",
    link: "#",
    icon: "bi:instagram",
  },
];

const Info = () => {
  const { activechat, user } = useSelector((state) => state.chat);
  return (
    <SimpleBar className="h-full p-6">
      <h4 className="mb-8 text-xl font-medium text-slate-900">About</h4>
      <div className="mx-auto mb-4 h-[100px] w-[100px] rounded-full">
        <img
          src={user.avatar}
          alt=""
          className="block h-full w-full rounded-full object-cover"
        />
      </div>
      <div className="text-center">
        <h5 className="mb-1 text-base font-medium text-slate-600 dark:text-slate-300">
          {user.fullName}
        </h5>
        <h6 className="text-xs font-normal text-slate-600 dark:text-slate-300">
          {user.role}
        </h6>
      </div>
      <ul className="-mx-6 mt-5 list-item space-y-4 border-b border-slate-100 px-6 pb-5 dark:border-slate-700">
        <li className="flex justify-between text-sm leading-[1] text-slate-600 dark:text-slate-300">
          <div className="flex items-start space-x-2 rtl:space-x-reverse">
            <Icon
              icon="heroicons-outline:location-marker"
              className="text-base"
            />
            <span>Location</span>
          </div>
          <div className="font-medium">Bangladesh</div>
        </li>
        <li className="flex justify-between text-sm leading-[1] text-slate-600 dark:text-slate-300">
          <div className="flex items-start space-x-2 rtl:space-x-reverse">
            <Icon icon="heroicons-outline:user" className="text-base" />
            <span>Members since</span>
          </div>
          <div className="font-medium">Oct 2021</div>
        </li>
        <li className="flex justify-between text-sm leading-[1] text-slate-600 dark:text-slate-300">
          <div className="flex items-start space-x-2 rtl:space-x-reverse">
            <Icon icon="heroicons-outline:translate" className="text-base" />
            <span>Language</span>
          </div>
          <div className="font-medium">English</div>
        </li>
      </ul>
      <ul className="-mx-6 mt-5 list-item space-y-3 border-b border-slate-100 px-6 pb-5 dark:border-slate-700">
        {socials?.map((slink, sindex) => (
          <li
            key={sindex}
            className="text-sm leading-[1] text-slate-600 dark:text-slate-300"
          >
            <button className="flex space-x-2 rtl:space-x-reverse">
              <Icon icon={slink.icon} className="text-base" />
              <span className="font-normal capitalize text-slate-600 dark:text-slate-300">
                {slink.name}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <h4 className="py-4 text-sm font-normal text-secondary-500 dark:text-slate-300">
        Shared documents
      </h4>
      <ul className="grid grid-cols-3 gap-2">
        <li className="h-[46px]">
          <img
            src={Image1}
            alt=""
            className="h-full w-full rounded-[3px] object-cover"
          />
        </li>
        <li className="h-[46px]">
          <img
            src={Image2}
            alt=""
            className="h-full w-full rounded-[3px] object-cover"
          />
        </li>
        <li className="h-[46px]">
          <img
            src={Image3}
            alt=""
            className="h-full w-full rounded-[3px] object-cover"
          />
        </li>
        <li className="h-[46px]">
          <img
            src={Image4}
            alt=""
            className="h-full w-full rounded-[3px] object-cover"
          />
        </li>
        <li className="h-[46px]">
          <img
            src={Image5}
            alt=""
            className="h-full w-full rounded-[3px] object-cover"
          />
        </li>
        <li className="h-[46px]">
          <img
            src={Image6}
            alt=""
            className="h-full w-full rounded-[3px] object-cover"
          />
        </li>
      </ul>
    </SimpleBar>
  );
};

export default Info;
