import React from "react";
import Image2 from "@/assets/images/all-img/widget-bg-2.png";
import { useDispatch, useSelector } from "react-redux";

const ImageBlock2 = () => {
  const { user } = useSelector((state) => state.auth);

  return (
    <div
      className="relative rounded-[6px] bg-cover bg-center bg-no-repeat p-5"
      style={{
        backgroundImage: `url(${Image2})`,
      }}
    >
      <div>
        <h4 className="mb-2 text-xl font-medium text-white">
          <span className="block font-normal">Good Morning,</span>

          <span className="block">{user?.name || "No user found"}</span>
        </h4>
        <p className="text-sm font-normal text-white">Welcome to Sales & Accounts</p>
      </div>
    </div>
  );
};

export default ImageBlock2;
