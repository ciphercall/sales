import React from "react";
import Select2 from "react-select";
import { useFeedOrder } from "../context/WastageOrderProvider";

const SalesPointSelectors = () => {
  const {
    sectors,
    sector,
    setSector,
    setSalesPointId,
    companies,
    company,
    setCompany,
    setCompanyId,
    employees,
    employee,
    setEmployee,
    feeddrafts,
    feedDraftId,
    handleFeedDraftSelect,
    setFeedDraft,
    feedBookings,
    bookingId,
    handleFeedBookingSelect,
    setFeedBooking,
    supLoading,
    salesPointId,
  } = useFeedOrder();
  const drafts = feeddrafts || [];
  const bookings = feedBookings || [];

  const { saleType } = useFeedOrder();
  const isService = saleType === "Service";
  return (
    <div className="flex items-center justify-between bg-white p-4 shadow dark:bg-[#0F172A]">
      <div className="flex w-full flex-col gap-x-6 gap-y-4 md:flex-row">
        <div className="flex flex-col gap-2 rounded border-[1px] border-primary-500 p-4 md:w-[100%]">
          {/* <div className="mt-2 grid grid-cols-1 gap-4 md:grid-cols-5"> */}
          <div
            className={`mt-2 grid grid-cols-1 gap-4 ${
              isService ? "md:grid-cols-3" : "md:grid-cols-5"
            }`}
          >
            <div className="z-10">
              <label className="form-label">
                <span className="text-white-500 text-base">Company</span>
              </label>
              <Select2
                className="react-select"
                classNamePrefix="select"
                placeholder="Company"
                options={companies}
                value={company}
                onChange={(selected) => {
                  setCompany(selected);
                  setCompanyId(selected?.value);
                }}
                isDisabled={supLoading}
                required
              />
            </div>

            <div className="z-10">
              <label className="form-label">
                <span className="text-white-500 text-base">Sales Point</span>
              </label>
              <Select2
                className="react-select"
                classNamePrefix="select"
                placeholder="Sales point"
                options={sectors}
                value={sector}
                onChange={(selected) => {
                  setSector(selected);
                  setSalesPointId(selected?.value);
                }}
                isDisabled={supLoading}
                required
              />
            </div>

            <div>
              <label className="form-label">Sales Person</label>
              <Select2
                className="react-select"
                classNamePrefix="select"
                placeholder="Sales Person"
                options={employees}
                value={employee}
                onChange={setEmployee}
                isClearable
                isDisabled={supLoading}
                required
              />
            </div>
            {!isService && (
              <>
                <div>
                  <label className="form-label text-white-500 text-base">
                    WS Draft ID to Order
                  </label>
                  <Select2
                    className="react-select"
                    classNamePrefix="select"
                    placeholder="WS Draft ID"
                    options={drafts.filter(
                      (b) => b?.secId === parseInt(salesPointId),
                    )}
                    value={
                      drafts.find((item) => item.value === feedDraftId) || null
                    }
                    onChange={(opt) => {
                      setFeedDraft(opt);
                      handleFeedDraftSelect({ target: { value: opt?.value } });
                    }}
                    isSearchable
                  />
                </div>

                <div>
                  <label className="form-label text-white-500 text-base">
                    WS Booking ID to Order
                  </label>
                  <Select2
                    className="react-select"
                    classNamePrefix="select"
                    placeholder="WS Booking ID"
                    options={bookings.filter(
                      (b) => b?.secId === parseInt(salesPointId),
                    )}
                    value={
                      bookings.find((item) => item.value === bookingId) || null
                    }
                    onChange={(opt) => {
                      setFeedBooking(opt);
                      handleFeedBookingSelect({
                        target: { value: opt?.value },
                      });
                    }}
                    isSearchable
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SalesPointSelectors;
