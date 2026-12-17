import React from "react";
import Card from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import TotalTable from "./TotalTable";
import userDarkMode from "@/hooks/useDarkMode";

// import images
import MainLogo from "@/assets/images/logo/logo.svg";
import LogoWhite from "@/assets/images/logo/logo-white.svg";

const InvoicePreviewPage = () => {
  const printPage = () => {
    window.print();
  };
  const [isDark] = userDarkMode();

  return (
    <div>
      <div className="mb-6 flex-wrap items-center justify-between lg:flex">
        <h4>title</h4>
        <div className="space-xy-5 flex flex-wrap items-center lg:justify-end">
          <button className="invocie-btn btn btn-sm btn-md inline-flex h-min cursor-pointer space-x-1 whitespace-nowrap bg-white text-sm font-normal text-slate-900 dark:bg-slate-800 dark:text-slate-300 rtl:space-x-reverse">
            <span className="text-lg">
              <Icon icon="heroicons:pencil-square" />
            </span>
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={printPage}
            className="invocie-btn btn btn-sm btn-md inline-flex h-min cursor-pointer space-x-1 whitespace-nowrap bg-white text-sm font-normal text-slate-900 dark:bg-slate-800 dark:text-slate-300 rtl:space-x-reverse"
          >
            <span className="text-lg">
              <Icon icon="heroicons:printer" />
            </span>
            <span>Print</span>
          </button>
          <button className="invocie-btn btn btn-sm btn-md inline-flex h-min cursor-pointer space-x-1 whitespace-nowrap bg-white text-sm font-normal text-slate-900 dark:bg-slate-800 dark:text-slate-300 rtl:space-x-reverse">
            <span className="text-lg">
              <Icon icon="heroicons:arrow-down-tray" />
            </span>
            <span>Download</span>
          </button>
          <button className="invocie-btn btn btn-sm btn-md inline-flex h-min cursor-pointer space-x-1 whitespace-nowrap bg-white text-sm font-normal text-slate-900 dark:bg-slate-800 dark:text-slate-300 rtl:space-x-reverse">
            <span className="-rotate-45 transform text-lg">
              <Icon icon="heroicons:paper-airplane" />
            </span>
            <span>Send invoice</span>
          </button>
        </div>
      </div>
      <Card bodyClass="p-0">
        <div className="flex flex-wrap justify-between space-y-4 rounded-t-md bg-slate-50 px-6 pb-6 pt-6 dark:bg-slate-800">
          <div>
            <img src={isDark ? LogoWhite : MainLogo} alt="" />

            <div className="mt-4 text-sm font-normal leading-5 text-slate-500 dark:text-slate-300">
              Dashcode <br />
              House# 339, New DOHS, Mohakhali, <br />
              Dhaka - 1206, Bangladesh
              <div className="mt-2 flex space-x-2 leading-[1] rtl:space-x-reverse">
                <Icon icon="heroicons-outline:phone" />
                <span>(252) 555-0126,(201) 555-0124</span>
              </div>
              <div className="mt-[6px] flex space-x-2 leading-[1] rtl:space-x-reverse">
                <Icon icon="heroicons-outline:mail" />
                <span>Dashcode@example.com</span>
              </div>
            </div>
          </div>
          <div>
            <span className="block text-xl font-medium leading-5 text-slate-900 dark:text-slate-300">
              Bill to:
            </span>

            <div className="mt-4 text-sm font-normal leading-5 text-slate-500 dark:text-slate-300">
              Annette black-500 <br />
              4140 Parker Rd. Allentown, New <br />
              Mexico 31134
              <div className="mt-2 flex space-x-2 leading-[1] rtl:space-x-reverse">
                <Icon icon="heroicons-outline:phone" />
                <span>(252) 555-0126,(201) 555-0124</span>
              </div>
              <div className="mt-[6px] flex space-x-2 leading-[1] rtl:space-x-reverse">
                <Icon icon="heroicons-outline:mail" />
                <span>Dashcode@example.com</span>
              </div>
            </div>
          </div>
          <div className="space-y-[2px]">
            <span className="mb-4 block text-xl font-medium leading-5 text-slate-900 dark:text-slate-300">
              Invoice:
            </span>
            <h4 className="text-xs font-medium uppercase text-slate-600 dark:text-slate-300">
              Invoice number:
            </h4>
            <div className="text-sm font-normal leading-5 text-slate-500 dark:text-slate-300">
              #89572935Kh
            </div>
            <h4 className="text-xs font-medium uppercase text-slate-600 dark:text-slate-300">
              date
            </h4>
            <div className="text-sm font-normal leading-5 text-slate-500 dark:text-slate-300">
              09 December 2021
            </div>
          </div>
        </div>
        <div className="mx-auto my-8 max-w-[980px] overflow-x-auto rounded-md shadow-base dark:shadow-none">
          <TotalTable />
        </div>
        <div className="py-10 text-center text-xl font-normal text-slate-600 dark:text-slate-300 md:text-2xl">
          Thank you for your purchase!
        </div>
      </Card>
    </div>
  );
};

export default InvoicePreviewPage;
