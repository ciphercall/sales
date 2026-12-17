import React, { useRef, useState } from "react";
import Icon from "@/components/ui/Icon";
import { CSSTransition } from "react-transition-group";
import { useSelector, useDispatch } from "react-redux";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
import Radio from "@/components/ui/Radio";
import { toggleProfile } from "./store";

import MainUser from "@/assets/images/users/user-1.jpg";

const allStatus = [
  {
    value: "online",
    label: "Active",
    activeClass: "ring-success-500 border-success-500",
  },
  {
    value: "busy",
    label: "Do Not Disturb",
    activeClass: "ring-danger-500 border-danger-500",
  },
  {
    value: "away",
    label: "Away",
    activeClass: "ring-warning-500 border-warning-500",
  },
  {
    value: "offline",
    label: "Offline",
    activeClass: "ring-warning-500 border-warning-500",
  },
];

import SimpleBar from "simplebar-react";
const MyProfile = () => {
  const { openProfile } = useSelector((state) => state.chat);
  const [status, setStatus] = useState("online");
  const nodeRef = useRef(null);
  const dispatch = useDispatch();

  return (
    <div>
      <header>
        <div className="flex px-6 pt-6">
          <div className="flex-1">
            <div className="flex space-x-3 rtl:space-x-reverse">
              <div className="flex-none">
                <div className="h-10 w-10 rounded-full">
                  <img
                    src={MainUser}
                    alt=""
                    className="h-full w-full rounded-full object-cover"
                  />
                </div>
              </div>
              <div className="flex-1 text-start">
                <span className="mb-[2px] block text-sm font-medium text-slate-800 dark:text-slate-300">
                  Jane Cooper
                  <span className="status ml-3 inline-block h-[10px] w-[10px] rounded-full bg-success-500"></span>
                </span>
                <span className="block text-xs font-normal text-slate-500 dark:text-slate-300">
                  Available
                </span>
              </div>
            </div>
          </div>
          <div className="flex-none">
            <div
              className="flex h-8 w-8 cursor-pointer flex-col items-center justify-center rounded-full bg-slate-100 text-xl dark:bg-slate-900 dark:text-slate-400"
              onClick={() => dispatch(toggleProfile(true))}
            >
              <Icon icon="heroicons-outline:dots-horizontal" />
            </div>
          </div>
        </div>
        <CSSTransition
          in={openProfile}
          timeout={300}
          nodeRef={nodeRef}
          classNames="profileAnimation"
          unmountOnExit
        >
          <div
            ref={nodeRef}
            className="absolute bottom-0 left-0 top-0 z-[9] h-full w-full rounded-md bg-white dark:bg-slate-800"
          >
            <SimpleBar className="h-full p-6">
              <div className="text-right">
                <div
                  className="ml-auto inline-flex h-8 w-8 cursor-pointer flex-col items-center justify-center rounded-full bg-slate-100 text-xl dark:bg-slate-900 dark:text-slate-400"
                  onClick={() => dispatch(toggleProfile(false))}
                >
                  <Icon icon="heroicons-outline:x" />
                </div>
              </div>
              <header className="mx-auto mt-6 max-w-[200px] text-center">
                <div className="relative mx-auto mb-3 h-16 w-16 rounded-full border border-slate-400 p-[2px] shadow-md">
                  <img
                    src={MainUser}
                    alt=""
                    className="block h-full w-full rounded-full object-contain"
                  />
                  <span
                    className={`status absolute -right-1 top-3 inline-block h-3 w-3 rounded-full border border-white ${status === "online" ? "bg-success-500" : ""} ${status === "away" ? "bg-warning-500" : ""} ${status === "busy" ? "bg-danger-500" : ""} ${status === "offline" ? "bg-secondary-500" : ""} `}
                  ></span>
                </div>
                <span className="block text-sm text-slate-600 dark:text-slate-300">
                  Jane Cooper
                </span>
                <span className="block text-xs text-slate-500 dark:text-slate-300">
                  Admin
                </span>
              </header>
              <div className="my-8">
                <Textarea label="About" placeholder="About ypur self" />
              </div>
              <div className="mb-8">
                <span className="form-label">Status</span>
                {allStatus?.map((item) => (
                  <Radio
                    key={item.value}
                    label={item.label}
                    name="status"
                    value={item.value}
                    checked={status === item.value}
                    onChange={(e) => setStatus(e.target.value)}
                    activeClass={item.activeClass}
                  />
                ))}
              </div>
              <Button text="Logout" className="btn-dark" />
            </SimpleBar>
          </div>
        </CSSTransition>
      </header>
    </div>
  );
};

export default MyProfile;
