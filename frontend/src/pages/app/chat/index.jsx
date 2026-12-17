import React, { useEffect } from "react";
import SimpleBar from "simplebar-react";
import useWidth from "@/hooks/useWidth";
import { useSelector, useDispatch } from "react-redux";
import Card from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import MyProfile from "./MyProfile";
import Contacts from "./Contacts";
import Chat from "./Chat";
import Blank from "./Blank";
import Info from "./Info";

import { toggleMobileChatSidebar, setContactSearch } from "./store";
const ChatPage = () => {
  const { width, breakpoints } = useWidth();
  const dispatch = useDispatch();
  const { activechat, openinfo, mobileChatSidebar, contacts, searchContact } =
    useSelector((state) => state.chat);

  const searchContacts = contacts?.filter((item) =>
    item.fullName.toLowerCase().includes(searchContact.toLowerCase()),
  );

  return (
    <div className="chat-height relative flex overflow-hidden lg:space-x-5 rtl:space-x-reverse">
      <div
        className={`min-w-[260px] flex-none transition-all duration-150 ${
          width < breakpoints.lg
            ? "absolute top-0 z-[999] h-full w-[200px] md:w-[260px]"
            : "min-w-[260px] flex-none"
        } ${
          width < breakpoints.lg && mobileChatSidebar ? "left-0" : "-left-full"
        } `}
      >
        <Card
          bodyClass=" relative p-0 h-full overflow-hidden "
          className="h-full"
        >
          <div className="border-b border-slate-100 pb-4 dark:border-slate-700">
            <MyProfile />
          </div>
          <div className="border-b border-slate-100 py-1 dark:border-slate-700">
            <div className="search mx-6 flex items-center space-x-3 rounded px-3 rtl:space-x-reverse">
              <div className="flex-none text-base text-slate-900 dark:text-slate-400">
                <Icon icon="bytesize:search" />
              </div>
              <input
                onChange={(e) => dispatch(setContactSearch(e.target.value))}
                placeholder="Search..."
                className="block w-full flex-1 bg-transparent py-2 placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:ring-0 dark:text-slate-200 dark:placeholder:text-slate-400"
              />
            </div>
          </div>
          <SimpleBar className="contact-height">
            {searchContacts?.map((contact, i) => (
              <Contacts key={i} contact={contact} />
            ))}
          </SimpleBar>
        </Card>
      </div>

      {/* overlay */}
      {width < breakpoints.lg && mobileChatSidebar && (
        <div
          className="overlay absolute inset-0 z-[99] w-full flex-1 rounded-md bg-slate-900 bg-opacity-60 backdrop-blur-sm backdrop-filter dark:bg-slate-900 dark:bg-opacity-60"
          onClick={() => dispatch(toggleMobileChatSidebar(!mobileChatSidebar))}
        ></div>
      )}

      {/* mai  chat box*/}
      <div className="flex-1">
        <div className="parent flex h-full space-x-5 rtl:space-x-reverse">
          {/* main message body*/}
          <div className="flex-1">
            <Card bodyClass="p-0 h-full" className="h-full">
              {activechat ? (
                <div className="h-full divide-y divide-slate-100 dark:divide-slate-700">
                  <Chat />
                </div>
              ) : (
                <Blank />
              )}
            </Card>
          </div>
          {/* right side information*/}
          {width > breakpoints.lg && openinfo && activechat && (
            <div className="w-[285px] flex-none">
              <Card bodyClass="p-0 h-full" className="h-full">
                <Info />
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChatPage;
