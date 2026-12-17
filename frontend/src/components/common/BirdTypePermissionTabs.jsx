import React, { useEffect, useRef, useState } from "react";
import Renderer from "@/components/ui/authorization/Renderer";

export const BIRD_VIEWS = {
  all: { type: "all", label: "All", categoryId: "", order: 1 },
  live: { type: "live", label: "Live Bird", categoryId: 2, order: 2 },
  cull: { type: "cull", label: "Cull Bird", categoryId: 3, order: 3 },
};

export const getBirdCategoryId = (type) => {
  if (type === "live") return 2;
  if (type === "cull") return 3;
  return "";
};

export const getAllowedBirdCategoryIds = (allowedViews = []) => {
  const hasAll = allowedViews.some((item) => item.type === "all");

  if (hasAll) return [2, 3];

  return allowedViews.map((item) => Number(item.categoryId)).filter(Boolean);
};

export const makeBirdCategoryOptions = (cateData = [], allowedViews = []) => {
  const allowedIds = getAllowedBirdCategoryIds(allowedViews);

  return (cateData || [])
    .filter(
      (cat) =>
        [2, 3].includes(Number(cat?.id)) &&
        allowedIds.includes(Number(cat?.id)),
    )
    .map((cat) => ({
      label: cat?.name,
      value: cat?.id,
    }));
};

const PermissionViewRegister = ({ view, setAllowedViews }) => {
  useEffect(() => {
    setAllowedViews((prev) => {
      const exists = prev.some((item) => item.type === view.type);
      if (exists) return prev;

      return [...prev, view].sort((a, b) => a.order - b.order);
    });

    return () => {
      setAllowedViews((prev) => prev.filter((item) => item.type !== view.type));
    };
  }, [view, setAllowedViews]);

  return null;
};

const BirdTypePermissionTabs = ({
  permissionBase,
  value,
  onChange,
  onAllowedChange,
  className = "",
}) => {
  const [allowedViews, setAllowedViews] = useState([]);
  const lastAutoTypeRef = useRef("");

  useEffect(() => {
    if (typeof onAllowedChange === "function") {
      onAllowedChange(allowedViews);
    }
  }, [allowedViews, onAllowedChange]);

  useEffect(() => {
    if (!allowedViews.length) return;

    const selectedExists = allowedViews.some((item) => item.type === value);

    if (selectedExists) return;

    const defaultView = allowedViews[0];

    if (lastAutoTypeRef.current === defaultView.type) return;

    lastAutoTypeRef.current = defaultView.type;

    onChange?.(defaultView.type, defaultView.categoryId, {
      isDefault: true,
      view: defaultView,
    });
  }, [allowedViews, value, onChange]);

  const buttonClass = (type) => {
    const activeMap = {
      all: "bg-primary-600 text-white shadow",
      live: "bg-green-600 text-white shadow",
      cull: "bg-amber-600 text-white shadow",
    };

    if (value === type) {
      return activeMap[type] || activeMap.all;
    }

    return "text-slate-700 hover:bg-white dark:text-slate-200 dark:hover:bg-slate-700";
  };

  return (
    <>
      <Renderer permissions={[permissionBase?.all]}>
        <PermissionViewRegister
          view={BIRD_VIEWS.all}
          setAllowedViews={setAllowedViews}
        />
      </Renderer>

      <Renderer permissions={[permissionBase?.live]}>
        <PermissionViewRegister
          view={BIRD_VIEWS.live}
          setAllowedViews={setAllowedViews}
        />
      </Renderer>

      <Renderer permissions={[permissionBase?.cull]}>
        <PermissionViewRegister
          view={BIRD_VIEWS.cull}
          setAllowedViews={setAllowedViews}
        />
      </Renderer>

      <div
        className={`flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 shadow-sm dark:border-slate-700 dark:bg-slate-800 ${className}`}
      >
        {allowedViews.map((item) => (
          <button
            key={item.type}
            type="button"
            disabled={value === item.type}
            onClick={() =>
              onChange?.(item.type, item.categoryId, { view: item })
            }
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-all duration-150 ${buttonClass(
              item.type,
            )}`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </>
  );
};

export default BirdTypePermissionTabs;
