import React from "react";

const Signature = ({ name, className }) => {
  return (
    <div
      className={`flex min-h-[100px] flex-col items-center justify-end ${className}`}
    >
      <span className="w-1/2 border-t border-black-500 pt-1 text-center">
        {name}
      </span>
    </div>
  );
};

export default Signature;
