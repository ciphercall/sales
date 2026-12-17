import React, { useEffect, useState } from "react";
import AccountDashboardService from "@/services/AccountDashboardService";
import FeedDashboardService from "@/services/FeedDashboardService";
// import Chart from 'react-apexcharts'; // Uncomment if chart is needed

const TotalCollection = () => {
  const [totalEgg, setTotalEgg] = useState(null);
  const [totalFeed, setTotalFeed] = useState(null);
  const [totalFeedSale, setTotalFeedSale] = useState(null);
  const [totalEggSale, setTotalEggSale] = useState(null);

  useEffect(() => {
    const fetchTotalEgg = async () => {
      try {
        const service = new AccountDashboardService(); // ✅ Create instance
        const data = await service.getEggBankTotal(); // ✅ Call method on instance
        setTotalEgg(data?.totalEgg || 0);
      } catch (err) {
        console.error("Failed to fetch total egg:", err);
      }
    };

    fetchTotalEgg();
  }, []);

  useEffect(() => {
    const fetchTotalFeed = async () => {
      try {
        const service = new AccountDashboardService(); // ✅ Create instance
        const data = await service.getFeedBankTotal(); // ✅ Call method on instance
        setTotalFeed(data?.totalFeed || 0);
      } catch (err) {
        console.error("Failed to fetch total feed:", err);
      }
    };

    fetchTotalFeed();
  }, []);

  useEffect(() => {
    const fetchTotalFeedSale = async () => {
      try {
        const service = new FeedDashboardService(); // ✅ Create instance
        const data = await service.getFeedSalesSummary(); // ✅ Call method on instance
        setTotalFeedSale(data?.total || 0);
      } catch (err) {
        console.error("Failed to fetch total feed sale:", err);
      }
    };

    fetchTotalFeedSale();
  }, []);

  useEffect(() => {
    const fetchTotalEggSale = async () => {
      try {
        const service = new FeedDashboardService(); // ✅ Create instance
        const data = await service.getEggSalesSummary(); // ✅ Call method on instance
        setTotalEggSale(data?.total || 0);
      } catch (err) {
        console.error("Failed to fetch total egg sale:", err);
      }
    };

    fetchTotalEggSale();
  }, []);
  const statistics = [
    {
      title: "Totel Egg Sale",
      count: totalEggSale !== null ? totalEggSale.toLocaleString() : "...",
      bg: "bg-[#E5F9FF] dark:bg-slate-900",
    },
    {
      title: "Total Feed Sale",
      count: totalFeedSale !== null ? totalFeedSale.toLocaleString() : "...",
      bg: "bg-[#FFEDE5] dark:bg-slate-900",
    },
    {
      title: "Total Chicks Sale",
      count: "564",
      bg: "bg-[#EAE5FF] dark:bg-slate-900",
    },
    {
      title: "Total Egg Collection",
      count: totalEgg !== null ? totalEgg.toLocaleString() : "...",
      bg: "bg-[#E5F9FF] dark:bg-slate-900",
    },
    {
      title: "Total Feed Collection",
      count: totalFeed !== null ? totalFeed.toLocaleString() : "...",
      bg: "bg-[#FFEDE5] dark:bg-slate-900",
    },
    {
      title: "Total Chicks Collection",
      count: "+5.0%",
      bg: "bg-[#EAE5FF] dark:bg-slate-900",
    },
  ];

  return (
    <>
      {statistics.map((item, i) => (
        <div className={`rounded-[6px] px-4 py-[18px] ${item.bg}`} key={i}>
          <div className="flex items-center space-x-6 rtl:space-x-reverse">
            {/* If chart needed, uncomment below */}
            {/* <div className="flex-none">
              <Chart
                options={shapeLine1.options}
                series={shapeLine1.series}
                type="area"
                height={48}
                width={48}
              />
            </div> */}
            <div className="flex-1">
              <div className="mb-1 text-sm font-medium text-slate-800 dark:text-slate-300">
                {item.title}
              </div>
              <div className="text-lg font-medium text-slate-900 dark:text-white">
                {item.count}
              </div>
            </div>
          </div>
        </div>
      ))}
    </>
  );
};

export default TotalCollection;
