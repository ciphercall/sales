import React, { useState } from "react";
import Icon from "@/components/ui/Icon";
import Button from "@/components/ui/Button";

const Step = () => {
  const [stepNumber, setStepNumber] = useState(0);
  const steps = [
    {
      id: 1,
    },
    {
      id: 2,
    },
    {
      id: 3,
    },
  ];
  const handleNext = () => {
    if (stepNumber < steps.length - 1) {
      setStepNumber(stepNumber + 1);
    }
  };
  const handlePrev = () => {
    if (stepNumber > 0) {
      setStepNumber(stepNumber - 1);
    }
  };
  return (
    <div>
      <div className="relative z-[5] mx-auto flex items-center justify-center">
        {steps.map((item, i) => (
          <div
            className="item flex-start relative z-[1] flex flex-1 items-center last:flex-none"
            key={i}
          >
            <div
              className={` ${
                stepNumber >= i
                  ? "bg-blue-500 text-white ring-primary-500 ring-offset-2"
                  : "bg-white text-primary-500 text-opacity-70 ring-primary-500 ring-opacity-70"
              } icon-box relative z-[66] flex h-12 w-12 flex-col items-center justify-center rounded-full text-lg font-medium ring-1`}
            >
              {stepNumber <= i ? (
                <span> {i + 1}</span>
              ) : (
                <span className="text-3xl">
                  <Icon icon="bx:check-double" />
                </span>
              )}
            </div>

            <div
              className={`${
                stepNumber >= i ? "bg-primary-500" : "bg-[#E0EAFF]"
              } absolute top-1/2 h-[2px] w-full`}
            ></div>

            <div className="text-slate-500-500 mt-[10px] text-center text-sm font-medium capitalize leading-[16px]"></div>
          </div>
        ))}
      </div>

      <div className="mt-10 flex justify-between">
        <Button text="prev" disabled={stepNumber === 0} onClick={handlePrev} />
        <Button
          text="next"
          disabled={stepNumber === steps.length - 1}
          onClick={handleNext}
        />
      </div>
    </div>
  );
};

export default Step;
