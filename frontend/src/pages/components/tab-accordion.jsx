import React, { Fragment } from "react";
import Card from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import { Tab, Disclosure, Transition } from "@headlessui/react";
import Accordion from "@/components/ui/Accordion";
const buttons = [
  {
    title: "Home",
    icon: "heroicons-outline:home",
  },
  {
    title: "Profile",
    icon: "heroicons-outline:user",
  },
  {
    title: "Messages",
    icon: "heroicons-outline:chat-alt-2",
  },
  {
    title: "Settings",
    icon: "heroicons-outline:cog",
  },
];
const items = [
  {
    title: "How does Dashcode work?",
    content:
      "Jornalists call this critical, introductory section the  and when bridge properly executed, it's the that carries your reader from anheadine try at attention-grabbing to the body of your blog post.",
  },
  {
    title: "Where i can learn more about using Dashcode?",
    content:
      "Jornalists call this critical, introductory section the  and when bridge properly executed, it's the that carries your reader from anheadine try at attention-grabbing to the body of your blog post.",
  },
  {
    title: "Why Dashcode is so important?",
    content:
      "Jornalists call this critical, introductory section the  and when bridge properly executed, it's the that carries your reader from anheadine try at attention-grabbing to the body of your blog post.",
  },
];
const TabAccrodain = () => {
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <Card title="Default Tabs">
        <Tab.Group>
          <Tab.List className="space-x-0 md:space-x-4 lg:space-x-8 rtl:space-x-reverse">
            {buttons.map((item, i) => (
              <Tab as={Fragment} key={i}>
                {({ selected }) => (
                  <button
                    className={`foucs:ring-0 relative mb-7 bg-white px-2 text-sm font-medium capitalize ring-0 transition duration-150 before:absolute before:bottom-[-6px] before:left-1/2 before:h-[1.5px] before:-translate-x-1/2 before:bg-primary-500 before:transition-all before:duration-150 focus:outline-none dark:bg-slate-800 ${
                      selected
                        ? "text-primary-500 before:w-full"
                        : "text-slate-500 before:w-0 dark:text-slate-300"
                    } `}
                  >
                    {item.title}
                  </button>
                )}
              </Tab>
            ))}
          </Tab.List>
          <Tab.Panels>
            <Tab.Panel>
              <div className="text-sm font-normal text-slate-600 dark:text-slate-400">
                Aliqua id fugiat nostrud irure ex duis ea quis id quis ad et.
                Sunt qui esse pariatur duis deserunt mollit dolore cillum minim
                tempor enim. Elit aute irure tempor cupidatat incididunt sint
                deserunt ut voluptate aute id deserunt nisi.
              </div>
            </Tab.Panel>
            <Tab.Panel>
              <div className="text-sm font-normal text-slate-600 dark:text-slate-400">
                Aliqua id fugiat nostrud irure ex duis ea quis id quis ad et.
                Sunt qui esse pariatur duis deserunt mollit dolore cillum minim
                tempor enim.
              </div>
            </Tab.Panel>
            <Tab.Panel>
              <div className="text-sm font-normal text-slate-600 dark:text-slate-400">
                Aliqua id fugiat nostrud irure ex duis ea quis id quis ad et.
                Sunt qui
              </div>
            </Tab.Panel>
            <Tab.Panel>
              <div className="text-sm font-normal text-slate-600 dark:text-slate-400">
                Aliqua id fugiat nostrud irure ex duis ea quis id quis ad et.
                Sunt qui esse pariatur duis deserunt mollit dolore cillum minim
                tempor enim. Elit aute irure tempor cupidatat incididunt sint
                deserunt ut voluptate aute id deserunt nisi.
              </div>
            </Tab.Panel>
          </Tab.Panels>
        </Tab.Group>
      </Card>

      <Card title="Tabs With Icon">
        <Tab.Group>
          <Tab.List className="space-x-0 md:space-x-4 lg:space-x-8 rtl:space-x-reverse">
            {buttons.map((item, i) => (
              <Tab as={Fragment} key={i}>
                {({ selected }) => (
                  <button
                    className={`foucs:ring-0 relative mb-7 inline-flex items-start bg-white px-2 text-sm font-medium capitalize ring-0 transition duration-150 before:absolute before:bottom-[-6px] before:left-1/2 before:h-[1.5px] before:-translate-x-1/2 before:bg-primary-500 before:transition-all before:duration-150 focus:outline-none dark:bg-slate-800 ${
                      selected
                        ? "text-primary-500 before:w-full"
                        : "text-slate-500 before:w-0 dark:text-slate-300"
                    } `}
                  >
                    <span className="relative top-[1px] text-base ltr:mr-1 rtl:ml-1">
                      <Icon icon={item.icon} />
                    </span>
                    {item.title}
                  </button>
                )}
              </Tab>
            ))}
          </Tab.List>
          <Tab.Panels>
            <Tab.Panel>
              <div className="text-sm font-normal text-slate-600 dark:text-slate-400">
                Aliqua id fugiat nostrud irure ex duis ea quis id quis ad et.
                Sunt qui esse pariatur duis deserunt mollit dolore cillum minim
                tempor enim. Elit aute irure tempor cupidatat incididunt sint
                deserunt ut voluptate aute id deserunt nisi.
              </div>
            </Tab.Panel>
            <Tab.Panel>
              <div className="text-sm font-normal text-slate-600 dark:text-slate-400">
                Aliqua id fugiat nostrud irure ex duis ea quis id quis ad et.
                Sunt qui esse pariatur duis deserunt mollit dolore cillum minim
                tempor enim.
              </div>
            </Tab.Panel>
            <Tab.Panel>
              <div className="text-sm font-normal text-slate-600 dark:text-slate-400">
                Aliqua id fugiat nostrud irure ex duis ea quis id quis ad et.
                Sunt qui
              </div>
            </Tab.Panel>
            <Tab.Panel>
              <div className="text-sm font-normal text-slate-600 dark:text-slate-400">
                Aliqua id fugiat nostrud irure ex duis ea quis id quis ad et.
                Sunt qui esse pariatur duis deserunt mollit dolore cillum minim
                tempor enim. Elit aute irure tempor cupidatat incididunt sint
                deserunt ut voluptate aute id deserunt nisi.
              </div>
            </Tab.Panel>
          </Tab.Panels>
        </Tab.Group>
      </Card>
      <Card title="Vertical Nav Tabs">
        <Tab.Group>
          <div className="grid grid-cols-12 md:gap-2">
            <div className="col-span-12 md:col-span-5 lg:col-span-3">
              <Tab.List>
                {buttons.map((item, i) => (
                  <Tab key={i} as={Fragment}>
                    {({ selected }) => (
                      <button
                        className={`foucs:ring-0 mb-4 inline-block rounded-md px-6 py-2 text-sm font-medium capitalize ring-0 transition duration-150 last:mb-0 focus:outline-none md:block ${
                          selected
                            ? "bg-primary-500 text-white"
                            : "bg-white text-slate-500 dark:bg-slate-700 dark:text-slate-300"
                        } `}
                      >
                        {item.title}
                      </button>
                    )}
                  </Tab>
                ))}
              </Tab.List>
            </div>
            <div className="col-span-12 md:col-span-7 lg:col-span-9">
              <Tab.Panels>
                <Tab.Panel>
                  <div className="text-sm font-normal text-slate-600 dark:text-slate-400">
                    Aliqua id fugiat nostrud irure ex duis ea quis id quis ad
                    et. Sunt qui esse pariatur duis deserunt mollit dolore
                    cillum minim tempor enim. Elit aute irure tempor cupidatat
                    incididunt sint deserunt ut voluptate aute id deserunt nisi.
                  </div>
                </Tab.Panel>
                <Tab.Panel>
                  <div className="text-sm font-normal text-slate-600 dark:text-slate-400">
                    Aliqua id fugiat nostrud irure ex duis ea quis id quis ad
                    et. Sunt qui esse pariatur duis deserunt mollit dolore
                    cillum minim tempor enim.
                  </div>
                </Tab.Panel>
                <Tab.Panel>
                  <div className="text-sm font-normal text-slate-600 dark:text-slate-400">
                    Aliqua id fugiat nostrud irure ex duis ea quis id quis ad
                    et. Sunt qui
                  </div>
                </Tab.Panel>
                <Tab.Panel>
                  <div className="text-sm font-normal text-slate-600 dark:text-slate-400">
                    Aliqua id fugiat nostrud irure ex duis ea quis id quis ad
                    et. Sunt qui esse pariatur duis deserunt mollit dolore
                    cillum minim tempor enim. Elit aute irure tempor cupidatat
                    incididunt sint deserunt ut voluptate aute id deserunt nisi.
                  </div>
                </Tab.Panel>
              </Tab.Panels>
            </div>
          </div>
        </Tab.Group>
      </Card>
      <Card title="Justify Tabs">
        <Tab.Group>
          <Tab.List className="space-x-0 md:space-x-3 lg:space-x-6 rtl:space-x-reverse">
            {buttons.map((item, i) => (
              <Tab as={Fragment} key={i}>
                {({ selected }) => (
                  <button
                    className={`foucs:ring-0 mb-7 rounded-md px-6 py-2 text-sm font-medium capitalize ring-0 transition duration-150 last:mb-0 focus:outline-none ${
                      selected
                        ? "bg-primary-500 text-white"
                        : "bg-white text-slate-500 dark:bg-slate-700 dark:text-slate-300"
                    } `}
                  >
                    {item.title}
                  </button>
                )}
              </Tab>
            ))}
          </Tab.List>
          <Tab.Panels>
            <Tab.Panel>
              <div className="text-sm font-normal text-slate-600 dark:text-slate-400">
                Aliqua id fugiat nostrud irure ex duis ea quis id quis ad et.
                Sunt qui esse pariatur duis deserunt mollit dolore cillum minim
                tempor enim. Elit aute irure tempor cupidatat incididunt sint
                deserunt ut voluptate aute id deserunt nisi.
              </div>
            </Tab.Panel>
            <Tab.Panel>
              <div className="text-sm font-normal text-slate-600 dark:text-slate-400">
                Aliqua id fugiat nostrud irure ex duis ea quis id quis ad et.
                Sunt qui esse pariatur duis deserunt mollit dolore cillum minim
                tempor enim.
              </div>
            </Tab.Panel>
            <Tab.Panel>
              <div className="text-sm font-normal text-slate-600 dark:text-slate-400">
                Aliqua id fugiat nostrud irure ex duis ea quis id quis ad et.
                Sunt qui
              </div>
            </Tab.Panel>
            <Tab.Panel>
              <div className="text-sm font-normal text-slate-600 dark:text-slate-400">
                Aliqua id fugiat nostrud irure ex duis ea quis id quis ad et.
                Sunt qui esse pariatur duis deserunt mollit dolore cillum minim
                tempor enim. Elit aute irure tempor cupidatat incididunt sint
                deserunt ut voluptate aute id deserunt nisi.
              </div>
            </Tab.Panel>
          </Tab.Panels>
        </Tab.Group>
      </Card>
      <div className="col-span-1 xl:col-span-2">
        <Card title="Accordions">
          <Accordion items={items} />
        </Card>
      </div>
    </div>
  );
};

export default TabAccrodain;
