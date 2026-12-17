import React, { useState } from "react";
import Radio from "@/components/ui/Radio";
import NoteModal from "./note-modal";
import Icons from "@/components/ui/Icon";

const ShippingInfo = () => {
  const [value, setValue] = useState("A");
  const handleChange = (e) => {
    setValue(e.target.value);
  };
  const [isOpen, setOpen] = useState(false);
  const handleToggleModal = () => {
    setOpen(!isOpen);
  };
  const handleCloseModal = () => {
    setOpen(false);
  };
  return (
    <>
      <div className="bg-white dark:bg-slate-800">
        <div className="space-y-5 rounded p-5">
          <div className="rounded border p-5 dark:border-slate-700">
            <label className="flex">
              <Radio
                name="x"
                value="B"
                checked={value === "B"}
                onChange={handleChange}
              />
              <div className="-mt-1 flex space-x-5 rtl:space-x-reverse">
                <div className="min-w-[110px] space-y-1.5 text-sm text-slate-500 dark:text-slate-400 md:text-base">
                  <p>Address:</p>
                  <p>Postal Code:</p>
                  <p>City:</p>
                  <p>State:</p>
                  <p>Country:</p>
                  <p>Phone No:</p>
                </div>
                <div className="space-y-1.5 text-sm text-slate-900 dark:text-slate-300 md:text-base">
                  <p>395/B Dashcode Tower, Road 29, Mohakhali DOHS</p>
                  <p>1206</p>
                  <p>Mohakhali</p>
                  <p>Dhaka</p>
                  <p>Bangladesh:</p>
                  <p>9876543201</p>
                </div>
              </div>
            </label>
          </div>
          <div className="rounded border p-5 dark:border-slate-700">
            <label className="flex gap-1">
              <Radio
                name="x"
                value="A"
                checked={value === "A"}
                onChange={handleChange}
              />
              <div className="-mt-1 flex space-x-5 rtl:space-x-reverse">
                <div className="min-w-[110px] space-y-1.5 text-sm text-slate-500 dark:text-slate-400 md:text-base">
                  <p>Address:</p>
                  <p>Postal Code:</p>
                  <p>City:</p>
                  <p>State:</p>
                  <p>Country:</p>
                  <p>Phone No:</p>
                </div>
                <div className="space-y-1.5 text-sm text-slate-900 dark:text-slate-300 md:text-base">
                  <p>395/B Dashcode Tower, Road 29, Mohakhali DOHS</p>
                  <p>1206</p>
                  <p>Mohakhali</p>
                  <p>Dhaka</p>
                  <p>Bangladesh:</p>
                  <p>9876543201</p>
                </div>
              </div>
            </label>
          </div>
          <button
            className="flex w-full flex-col items-center justify-center space-y-3 rounded border bg-slate-100 p-5 font-normal text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            onClick={handleToggleModal}
          >
            <Icons icon="ic:round-plus" className="h-6 w-6" />
            <span>Add New Address</span>
          </button>
        </div>
      </div>
      <NoteModal activeModal={isOpen} onclose={handleCloseModal} />
    </>
  );
};

export default ShippingInfo;
