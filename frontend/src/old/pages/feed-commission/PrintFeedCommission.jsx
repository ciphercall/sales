import { useState, useEffect } from "react";
import Th from "@/old/components/ui/print-table/Th.jsx";
import Button from "@/old/components/ui/Button.jsx";
import LetterHead from "@/old/components/encaps/print/LetterHead.jsx";
import dayjs from "dayjs";
import FeedCommissionService from "@/services/FeedCommissionService.js";
import { commissionTypeMapping } from "@/old/util/data.js";
import { Link, useSearchParams } from "react-router-dom";

const columns = ["Commission Info", "Dealer Info", "Commission Products"];

//  Column widths (print friendly)
const COL_INFO = "15%";
const COL_DEALER = "25%";
const COL_PRODUCTS = "60%";

const PrintFeedCommission = () => {
  const [commissions, setCommissions] = useState([]);
  const [searchParams] = useSearchParams();

  async function getAll(sp = null) {
    try {
      let filterCommissionNo,
        filterCompany,
        filterCommissionType,
        filterDealer,
        filterZone,
        filterChildCategory,
        filterProduct,
        filterIncentiveCashBack,
        filterStatus,
        start,
        end,
        page = 1,
        limit = 1000;

      if (sp) {
        filterCommissionNo = sp.get("filterCommissionNo");
        filterCompany = sp.get("filterCompany");
        filterCommissionType = sp.get("filterCommissionType");
        filterDealer = sp.get("filterDealer");
        filterZone = sp.get("filterZone");
        filterChildCategory = sp.get("filterChildCategory");
        filterProduct = sp.get("filterProduct");
        filterIncentiveCashBack = sp.get("filterIncentiveCashBack");
        filterStatus = sp.get("filterStatus");
        start = sp.get("start");
        end = sp.get("end");
      }

      const response = await new FeedCommissionService().getAll(
        filterCommissionNo,
        filterCompany,
        filterCommissionType,
        filterDealer,
        filterZone,
        filterChildCategory,
        filterProduct,
        filterIncentiveCashBack,
        filterStatus,
        start,
        end,
        page,
        limit,
      );

      const transformedData = (response?.mergedData || []).map((cmn) => ({
        ...cmn,
        commissionType: commissionTypeMapping[cmn.commissionType] || "Unknown",
      }));

      setCommissions(transformedData);
    } catch (err) {
      console.log(err);
    }
  }

  function print() {
    window.print();
  }

  useEffect(() => {
    getAll(searchParams);
  }, []);

  const nf = (n) => Number(n || 0).toLocaleString();

  // values center + text bigger (others same)
  const InfoLine = ({ label, value, wrap = false }) => (
    <div className="grid grid-cols-[52px_15px_1fr] gap-1">
      <div className="whitespace-nowrap font-semibold">{label}</div>
      <div className="whitespace-nowrap">:</div>

      <div
        className={
          wrap
            ? "min-w-0 whitespace-normal break-words text-[14px] font-medium"
            : "min-w-0 whitespace-normal break-words text-[14px] font-medium"
        }
      >
        {value}
      </div>
    </div>
  );

  return (
    <div>
      <LetterHead />

      <div className="flex gap-4 print:hidden">
        <Button
          onClick={() => print()}
          text={"Print"}
          icon={"heroicons:printer"}
          className="btn-sm bg-success-600 text-white"
        />
        <Link to="/old-feed-sales/feed-commission-index">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>

      <h2 className="mb-2 text-center text-xl font-bold">Feed Commission</h2>

      {/* ======= OUTER COLLAPSED TABLE ======= */}
      <table className="mt-4 min-w-full table-fixed border-collapse border border-slate-600 dark:border-slate-700">
        {/*Force widths for print + screen */}
        <colgroup>
          <col style={{ width: COL_INFO }} />
          <col style={{ width: COL_DEALER }} />
          <col style={{ width: COL_PRODUCTS }} />
        </colgroup>

        <thead>
          <tr>
            <Th className={`w-[${COL_INFO}]`}>{columns[0]}</Th>
            <Th className={`w-[${COL_DEALER}]`}>{columns[1]}</Th>
            <Th className={`w-[${COL_PRODUCTS}]`}>{columns[2]}</Th>
          </tr>
        </thead>

        <tbody>
          {commissions.map((cmn) => (
            <tr
              key={cmn.id}
              className="align-top"
              style={{ breakInside: "avoid" }}
            >
              {/* ======= COL 1 (BIGGER) ======= */}
              <td
                className="border border-slate-600 p-1 align-middle text-[14px] leading-[1.25]"
                style={{ width: COL_INFO, minWidth: 240 }}
              >
                <InfoLine label="ID" value={cmn.id} />
                <InfoLine label="C No" value={cmn.commissionNo || "N/A"} />
                <InfoLine
                  label="Date"
                  value={dayjs(cmn.commissionDate).format("MMM D, YYYY")}
                />
                <InfoLine label="Status" value={cmn.status || "N/A"} />
              </td>

              {/* ======= COL 2 ======= */}
              <td
                className="border border-slate-600 p-1 align-middle text-[14px] leading-[1.25]"
                style={{ width: COL_DEALER, minWidth: 240 }}
              >
                <InfoLine
                  label="Com"
                  value={cmn?.company?.nameEn || "N/A"}
                  wrap
                />
                <InfoLine
                  label="Dealer"
                  value={`(${cmn?.dealer?.dealerCode || "N/A"}) ${
                    cmn?.dealer?.tradeName || "N/A"
                  }`}
                  wrap
                />
                <InfoLine
                  label="Zone"
                  value={cmn?.zone?.zoneName || "N/A"}
                  wrap
                />
              </td>

              {/* ======= COL 3 ======= */}
              <td
                className="border border-slate-600 p-1 dark:border-slate-700"
                style={{ width: COL_PRODUCTS }}
              >
                <div className="mb-1 flex items-center justify-between"></div>

                {/* product table text bigger + center */}
                <table className="w-full border-collapse border border-slate-400 text-[12px]">
                  <thead>
                    <tr>
                      <th className="w-[20%] border border-slate-400 p-1 text-center">
                        Product
                      </th>
                      <th className="w-[7%] border border-slate-400 p-1 text-center">
                        %PB
                      </th>
                      <th className="w-[7%] border border-slate-400 p-1 text-center">
                        Inc/PB
                      </th>
                      <th className="w-[7%] border border-slate-400 p-1 text-center">
                        MT
                      </th>
                      <th className="w-[7%] border border-slate-400 p-1 text-center">
                        MT/PB
                      </th>
                      <th className="w-[7%] border border-slate-400 p-1 text-center">
                        YT
                      </th>
                      <th className="w-[7%] border border-slate-400 p-1 text-center">
                        YT/PB
                      </th>
                      <th className="w-[7%] border border-slate-400 p-1 text-center">
                        Transport
                      </th>
                      <th className="w-[7%] border border-slate-400 p-1 text-center">
                        Sp T
                      </th>
                      <th className="w-[7%] border border-slate-400 p-1 text-center">
                        Sp D
                      </th>
                      <th className="w-[8%] border border-slate-400 p-1 text-center">
                        CashBack
                      </th>
                      <th className="w-[17%] border border-slate-400 p-1 text-center">
                        T Price
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {(cmn?.products || []).length ? (
                      cmn.products.map((p, idx) => (
                        <tr key={idx}>
                          <td className="border border-slate-400 p-1 text-center">
                            {p?.product?.shortName ||
                              p?.product?.productName ||
                              "N/A"}
                          </td>

                          <td className="border border-slate-400 p-1 text-center">
                            {nf(p?.generalCommissionPercentagePerBag)}
                          </td>

                          <td className="border border-slate-400 p-1 text-center">
                            {nf(p?.cashIncentivePerBag)}
                          </td>

                          <td className="border border-slate-400 p-1 text-center">
                            {nf(p?.monthlyTargetQuantity)}
                          </td>

                          <td className="border border-slate-400 p-1 text-center">
                            {nf(p?.monthlyTargetPerBagCashAmount)}
                          </td>

                          <td className="border border-slate-400 p-1 text-center">
                            {nf(p?.yearlyTargetQuantity)}
                          </td>

                          <td className="border border-slate-400 p-1 text-center">
                            {nf(p?.yearlyTargetPerBagCashAmount)}
                          </td>

                          <td className="border border-slate-400 p-1 text-center">
                            {nf(p?.perBagTransportDiscountAmount)}
                          </td>

                          <td className="border border-slate-400 p-1 text-center">
                            {nf(p?.specialTargetQuantity)}
                          </td>

                          <td className="border border-slate-400 p-1 text-center">
                            {nf(p?.specialTargetPerBagCashAmount)}
                          </td>

                          <td className="border border-slate-400 p-1 text-center">
                            {nf(p?.incentiveCashBack)}
                          </td>

                          <td className="border border-slate-400 p-1 text-center font-semibold">
                            {nf(p?.currentProductAmount)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan={12}
                          className="border border-slate-400 p-2 text-center text-slate-500"
                        >
                          No products found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PrintFeedCommission;
