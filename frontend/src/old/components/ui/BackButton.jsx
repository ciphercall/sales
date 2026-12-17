import React from "react";
import { useNavigate } from "react-router-dom";
import Icon from "@/old/components/ui/Icon.jsx";

const BackButton = ({ to, label = "Back", onClick, className = "" }) => {
  const navigate = useNavigate();

  const handleClick = () => {
    if (onClick) {
      onClick();
      return;
    }

    navigate(to ?? -1);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-purple-500/20 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:from-indigo-600 hover:via-purple-600 hover:to-violet-600 hover:shadow-lg hover:shadow-purple-500/30 focus:outline-none focus:ring-2 focus:ring-purple-400 focus:ring-offset-2 active:translate-y-0 active:scale-95 ${className}`}
      aria-label={label}
    >
      <Icon
        icon="heroicons:arrow-left"
        className="text-lg transition-transform duration-300 group-hover:-translate-x-1"
      />
      <span>{label}</span>
    </button>
  );
};

export default BackButton;
