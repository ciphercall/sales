import React from "react";
import Card from "@/components/ui/Card";
import GroupChart5 from "@/components/partials/widget/chart/group-chart5";
import GroupChart3 from "@/components/partials/widget/chart/group-chart-3";
import GroupChart4 from "@/components/partials/widget/chart/group-chart-4";
import GroupChart2 from "@/components/partials/widget/chart/group-chart-2";
import GroupChart1 from "@/components/partials/widget/chart/group-chart-1";
import DonutChart2 from "@/components/partials/widget/chart/dount-chart2";
import OrderChart from "@/components/partials/widget/chart/order-chart";
import ProfitChart from "@/components/partials/widget/chart/profit-chart";
import EarningChart from "@/components/partials/widget/chart/earning-chart";

import userAvatar from "@/assets/images/all-img/main-user.png";

const StatisticWidget = () => {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
        <GroupChart2 />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
        <GroupChart1 />
      </div>
      <Card>
        <div className="grid grid-cols-1 place-content-center gap-5 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4">
          <div className="flex h-full items-center space-x-4 rtl:space-x-reverse">
            <div className="flex-none">
              <div className="h-20 w-20 rounded-full">
                <img src={userAvatar} alt="" className="h-full w-full" />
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
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
        <GroupChart3 />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
        <GroupChart4 />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
        <Card>
          <span className="block text-sm font-medium text-slate-500 dark:text-slate-300">
            Progress
          </span>
          <DonutChart2 />
        </Card>
        <Card>
          <span className="block text-sm font-medium text-slate-500 dark:text-slate-300">
            Progress
          </span>
          <DonutChart2 colors={["#F1595C", "#F9E1E5"]} />
        </Card>
        <Card>
          <span className="block text-sm font-medium text-slate-500 dark:text-slate-300">
            Progress
          </span>
          <DonutChart2 colors={["#50C793", "#E5F3E5"]} />
        </Card>
        <Card>
          <span className="block text-sm font-medium text-slate-500 dark:text-slate-300">
            Progress
          </span>
          <DonutChart2 colors={["#FA916B", "#fcc8b5"]} />
        </Card>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <OrderChart className="rounded bg-white p-4 dark:bg-slate-800" />
        <OrderChart
          className="rounded bg-white p-4 dark:bg-slate-800"
          barColor={"#F1595C"}
        />
        <OrderChart
          className="rounded bg-white p-4 dark:bg-slate-800"
          barColor={"#50C793"}
        />
        <ProfitChart className="rounded bg-white p-4 dark:bg-slate-800" />
        <ProfitChart
          className="rounded bg-white p-4 dark:bg-slate-800"
          color={"#F1595C"}
        />{" "}
        <ProfitChart
          className="rounded bg-white p-4 dark:bg-slate-800"
          color={"#50C793"}
        />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <EarningChart className="rounded bg-white px-4 py-3 dark:bg-slate-800" />
        <EarningChart className="rounded bg-white px-4 py-3 dark:bg-slate-800" />
        <EarningChart className="rounded bg-white px-4 py-3 dark:bg-slate-800" />
      </div>
    </div>
  );
};

export default StatisticWidget;
