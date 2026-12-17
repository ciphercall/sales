import React, { useState } from "react";
import Card from "@/components/ui/Card";
import Textinput from "@/components/ui/Textinput";
import GroupChart5 from "@/components/partials/widget/chart/group-chart5";
import { Link } from "react-router-dom";
import SimpleBar from "simplebar-react";
import HistoryChart from "@/components/partials/widget/chart/history-chart";
import AccountReceivable from "@/components/partials/widget/chart/account-receivable";
import AccountPayable from "@/components/partials/widget/chart/account-payable";
import CardSlider from "@/components/partials/widget/CardSlider";
import TransactionsTable from "@/components/partials/Table/transactions";
import SelectMonth from "@/components/partials/SelectMonth";
import HomeBredCurbs from "./HomeBredCurbs";

import Mainuser from "@/assets/images/all-img/main-user.png";
const users = [
  {
    name: "Ab",
  },
  {
    name: "Bc",
  },
  {
    name: "Cd",
  },
  {
    name: "Df",
  },
  {
    name: "Ab",
  },
  {
    name: "Sd",
  },
  {
    name: "Sg",
  },
];

const BankingPage = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  return (
    <div className="space-y-5">
      <HomeBredCurbs title="Banking" />
      <Card>
        <div className="grid grid-cols-1 place-content-center gap-5 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4">
          <div className="flex h-full items-center space-x-4 rtl:space-x-reverse">
            <div className="flex-none">
              <div className="h-20 w-20 rounded-full">
                <img src={Mainuser} alt="" className="h-full w-full" />
              </div>
            </div>
            <div className="flex-1">
              <h4 className="mb-2 text-xl font-medium">
                <span className="block font-light">Good evening,</span>
                <span className="block">Mr. Jone Doe</span>
              </h4>
              <p className="text-sm dark:text-slate-300">Welcome to Dashcode</p>
            </div>
          </div>
          <GroupChart5 />
        </div>
      </Card>
      <div className="grid grid-cols-12 gap-5">
        <div className="col-span-12 space-y-5 lg:col-span-4">
          <Card title="My card">
            <div className="mx-auto mt-2 max-w-[90%]">
              <CardSlider />
            </div>
          </Card>
          <Card title="Quick transfer">
            <div className="space-y-6">
              <div className="rounded-md bg-slate-50 p-4 dark:bg-slate-900">
                <div className="mb-2 flex justify-between">
                  <span className="text-lg text-slate-900 dark:text-white">
                    Contacts
                  </span>
                  <Link
                    to="#"
                    className="text-sm font-medium text-slate-900 underline dark:text-white"
                  >
                    View all
                  </Link>
                </div>
                <SimpleBar>
                  <ul className="flex space-x-6 px-1 py-3">
                    {users.map((item, i) => (
                      <li
                        key={i}
                        onClick={() => setActiveIndex(i)}
                        className={`flex h-[42px] w-[42px] flex-none cursor-pointer flex-col items-center justify-center rounded-full bg-primary-500 text-xl font-medium capitalize text-white ${
                          activeIndex === i
                            ? "ring-2 ring-primary-500 ring-offset-2"
                            : ""
                        } `}
                      >
                        {item.name}
                      </li>
                    ))}
                  </ul>
                </SimpleBar>
              </div>
              <div className="rounded-md bg-slate-100 p-4 dark:bg-slate-900">
                <span
                  className="mb-1 block cursor-pointer text-xs font-normal text-slate-500 dark:text-slate-400"
                  htmlFor="cdp"
                >
                  Amount
                </span>
                <Textinput
                  placeholder="$6547"
                  id="cdp"
                  className="h-auto border-none bg-transparent p-0 text-sm font-medium text-slate-900 placeholder:font-medium placeholder:text-slate-400 focus:border-none focus:ring-0 dark:text-white"
                />
              </div>
              <div className="rounded-md bg-slate-100 p-4 dark:bg-slate-900">
                <label
                  className="mb-1 block cursor-pointer text-xs text-slate-500 dark:text-slate-400"
                  htmlFor="cd"
                >
                  Recipient account number
                </label>

                <Textinput
                  placeholder="3458-3548-6548-3244"
                  isMask
                  id="cd"
                  className="h-auto border-none bg-transparent p-0 text-sm font-medium text-slate-900 placeholder:font-medium placeholder:text-slate-400 focus:border-none focus:ring-0 dark:text-white"
                />
              </div>
              <div className="flex justify-between">
                <div>
                  <span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">
                    Total amount
                  </span>
                  <span className="block text-lg font-medium text-slate-900 dark:text-white">
                    $6547
                  </span>
                </div>
                <div>
                  <button type="button" className="btn btn-dark">
                    Send money
                  </button>
                </div>
              </div>
            </div>
          </Card>
        </div>
        <div className="col-span-12 lg:col-span-8">
          <div className="bank-table space-y-5">
            <TransactionsTable />
            <Card title="History" headerslot={<SelectMonth />}>
              <div className="legend-ring4">
                <HistoryChart />
              </div>
            </Card>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Account Receivable" headerslot={<SelectMonth />}>
          <AccountReceivable />
        </Card>
        <Card title="Account Payable" headerslot={<SelectMonth />}>
          <AccountPayable />
        </Card>
      </div>
    </div>
  );
};

export default BankingPage;
