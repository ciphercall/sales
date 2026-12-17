import React from "react";
// import images
import Twitter from "@/assets/images/icon/tw.svg";
import FaceBook from "@/assets/images/icon/fb.svg";
import LinkedIn from "@/assets/images/icon/in.svg";
import Google from "@/assets/images/icon/gp.svg";

const Social = () => {
  return (
    <ul className="flex">
      <li className="flex-1">
        <a
          href="#"
          className="inline-flex h-10 w-10 flex-col items-center justify-center rounded-full bg-[#1C9CEB] text-2xl text-white"
        >
          <img src={Twitter} alt="" />
        </a>
      </li>
      <li className="flex-1">
        <a
          href="#"
          className="inline-flex h-10 w-10 flex-col items-center justify-center rounded-full bg-[#395599] text-2xl text-white"
        >
          <img src={FaceBook} alt="" />
        </a>
      </li>
      <li className="flex-1">
        <a
          href="#"
          className="inline-flex h-10 w-10 flex-col items-center justify-center rounded-full bg-[#0A63BC] text-2xl text-white"
        >
          <img src={LinkedIn} alt="" />
        </a>
      </li>
      <li className="flex-1">
        <a
          href="#"
          className="inline-flex h-10 w-10 flex-col items-center justify-center rounded-full bg-[#EA4335] text-2xl text-white"
        >
          <img src={Google} alt="" />
        </a>
      </li>
    </ul>
  );
};

export default Social;
