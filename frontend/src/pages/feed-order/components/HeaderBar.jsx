import React from "react";
import { Link } from "react-router-dom";
import Button from "@/components/ui/Button";

const HeaderBar = () => {
  return (
    <div className="flex justify-end">
      <Link to="/feed-orders">
        <Button
          text="Back"
          icon="heroicons:arrow-left"
          className="btn-sm bg-primary-500"
        />
      </Link>
    </div>
  );
};
export default HeaderBar;
