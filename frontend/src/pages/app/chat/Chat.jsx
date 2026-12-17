import React, { useEffect, useRef } from "react";
import { useSelector, useDispatch } from "react-redux";
import { toggleMobileChatSidebar, infoToggle, sendMessage } from "./store";
import useWidth from "@/hooks/useWidth";
import Icon from "@/components/ui/Icon";
import Dropdown from "@/components/ui/Dropdown";
import image1 from "@/assets/images/users/user-1.jpg";

const chatAction = [
  {
    label: "Remove",
    link: "#",
  },
  {
    label: "Forward",
    link: "#",
  },
];
const time = () => {
  const date = new Date();
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const ampm = hours >= 12 ? "pm" : "am";
  const hours12 = hours % 12 || 12;
  const minutesStr = minutes < 10 ? "0" + minutes : minutes;
  return hours12 + ":" + minutesStr + " " + ampm;
};

const Chat = () => {
  const { activechat, openinfo, mobileChatSidebar, messFeed, user } =
    useSelector((state) => state.chat);
  const { width, breakpoints } = useWidth();
  const dispatch = useDispatch();

  const handleSendMessage = (e) => {
    if (e.target.value) {
      dispatch(
        sendMessage({
          content: e.target.value,
          sender: "me",
          img: image1,
        }),
      );
    }
    e.target.value = "";
  };
  const chatheight = useRef(null);
  useEffect(() => {
    chatheight.current.scrollTop = chatheight.current.scrollHeight;
  }, [messFeed]);

  return (
    <div className="h-full">
      <header className="border-b border-slate-100 dark:border-slate-700">
        <div className="flex items-center px-3 py-6 md:px-6">
          <div className="flex-1">
            <div className="flex space-x-3 rtl:space-x-reverse">
              {width <= breakpoints.lg && (
                <span
                  onClick={() => dispatch(toggleMobileChatSidebar(true))}
                  className="cursor-pointer self-center text-xl text-slate-900 dark:text-white ltr:mr-3 rtl:ml-3"
                >
                  <Icon icon="heroicons-outline:menu-alt-1" />
                </span>
              )}
              <div className="flex-none">
                <div className="relative h-10 w-10 rounded-full">
                  <span
                    className={`status absolute -right-0 top-0 inline-block h-[10px] w-[10px] rounded-full ring-1 ring-white ${
                      user.status === "active"
                        ? "bg-success-500"
                        : "bg-secondary-500"
                    } `}
                  ></span>
                  <img
                    src={user.avatar}
                    alt=""
                    className="h-full w-full rounded-full object-cover"
                  />
                </div>
              </div>
              <div className="flex-1 text-start">
                <span className="mb-[2px] block truncate text-sm font-medium text-slate-800 dark:text-slate-300">
                  {user.fullName}
                </span>
                <span className="block text-xs font-normal text-slate-500 dark:text-slate-300">
                  Active now
                </span>
              </div>
            </div>
          </div>
          <div className="flex flex-none items-center space-x-1 md:space-x-3 rtl:space-x-reverse">
            <div className="msg-action-btn">
              <Icon icon="heroicons-outline:phone" />
            </div>
            <div className="msg-action-btn">
              <Icon icon="heroicons-outline:video-camera" />
            </div>

            <div
              onClick={() => dispatch(infoToggle(!openinfo))}
              className="msg-action-btn"
            >
              <Icon icon="heroicons-outline:dots-horizontal" />
            </div>
          </div>
        </div>
      </header>
      <div className="chat-content parent-height">
        <div
          className="msgs msg-height space-y-6 overflow-y-auto pt-6"
          ref={chatheight}
        >
          {messFeed.map((item, i) => (
            <div className="block px-4 md:px-6" key={i}>
              {item.sender === "them" && (
                <div className="group flex items-start space-x-2 rtl:space-x-reverse">
                  <div className="flex-none">
                    <div className="h-8 w-8 rounded-full">
                      <img
                        src={item.img}
                        alt=""
                        className="block h-full w-full rounded-full object-cover"
                      />
                    </div>
                  </div>
                  <div className="flex flex-1 space-x-4 rtl:space-x-reverse">
                    <div>
                      <div className="text-contrent mb-1 flex-1 whitespace-pre-wrap break-all rounded-md bg-slate-100 p-3 text-sm font-normal text-slate-600 dark:bg-slate-600 dark:text-slate-300">
                        {item.content}
                      </div>
                      <span className="text-xs font-normal text-slate-400 dark:text-slate-400">
                        12:20 pm
                      </span>
                    </div>
                    <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100">
                      <Dropdown
                        classMenuItems=" w-[100px] top-0"
                        items={chatAction}
                        label={
                          <div className="flex h-8 w-8 flex-col items-center justify-center rounded-full bg-slate-100 text-xl text-slate-900 dark:bg-slate-600 dark:text-slate-300">
                            <Icon icon="heroicons-outline:dots-horizontal" />
                          </div>
                        }
                      />
                    </div>
                  </div>
                </div>
              )}
              {/* sender */}
              {item.sender === "me" && (
                <div className="group flex w-full items-start justify-end space-x-2 rtl:space-x-reverse">
                  <div className="no flex space-x-4 rtl:space-x-reverse">
                    <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100">
                      <Dropdown
                        classMenuItems=" w-[100px] left-0 top-0  "
                        items={chatAction}
                        label={
                          <div className="flex h-8 w-8 flex-col items-center justify-center rounded-full bg-slate-300 text-xl text-slate-900 dark:bg-slate-900 dark:text-slate-400">
                            <Icon icon="heroicons-outline:dots-horizontal" />
                          </div>
                        }
                      />
                    </div>

                    <div className="whitespace-pre-wrap break-all">
                      <div className="text-contrent mb-1 flex-1 rounded-md bg-slate-300 p-3 text-sm font-normal text-slate-800 dark:bg-slate-900 dark:text-slate-300">
                        {item.content}
                      </div>
                      <span className="text-xs font-normal text-slate-400">
                        {time()}
                      </span>
                    </div>
                  </div>
                  <div className="flex-none">
                    <div className="h-8 w-8 rounded-full">
                      <img
                        src={user.avatar}
                        alt=""
                        className="block h-full w-full rounded-full object-cover"
                      />
                    </div>
                  </div>
                </div>
              )}
              {/* me */}
            </div>
          ))}
        </div>
      </div>
      <footer className="border-t border-slate-100 px-4 pt-4 dark:border-slate-700 sm:flex sm:space-x-2 md:space-x-4 md:px-6 md:pt-6 rtl:space-x-reverse">
        <div className="hidden flex-none space-x-1 sm:flex md:space-x-3 rtl:space-x-reverse">
          <div className="flex h-8 w-8 cursor-pointer flex-col items-center justify-center rounded-full bg-slate-100 text-xl dark:bg-slate-900 dark:text-slate-400">
            <Icon icon="heroicons-outline:link" />
          </div>
          <div className="flex h-8 w-8 cursor-pointer flex-col items-center justify-center rounded-full bg-slate-100 text-xl dark:bg-slate-900 dark:text-slate-400">
            <Icon icon="heroicons-outline:emoji-happy" />
          </div>
        </div>
        <div className="relative flex flex-1 space-x-3 rtl:space-x-reverse">
          <div className="flex-1">
            <textarea
              type="text"
              placeholder="Type your message..."
              className="block w-full resize-none bg-transparent focus:outline-0 focus:ring-0 dark:text-white"
              // v-model.trim="newMessage"
              // @keydown.enter.exact.prevent="sendMessage"
              // @keydown.enter.shift.exact.prevent="newMessage += '\n'"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage(e);
                }
              }}
            />
          </div>
          <div className="flex-none pr-3 md:pr-0">
            <button
              type="button"
              className="flex h-8 w-8 flex-col items-center justify-center rounded-full bg-slate-900 text-lg text-white"
            >
              <Icon
                icon="heroicons-outline:paper-airplane"
                className="rotate-[60deg] transform"
              />
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Chat;
