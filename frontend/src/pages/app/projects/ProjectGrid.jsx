import React, { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import Dropdown from "@/components/ui/Dropdown";
// import menu form headless ui
import { Menu } from "@headlessui/react";
import Icon from "@/components/ui/Icon";
import ProgressBar from "@/components/ui/ProgressBar";
import { removeProject, updateProject } from "./store";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

const ProjectGrid = ({ project }) => {
  const { name, progress, status, members, assignee, des, startDate, endDate } =
    project;
  const dispatch = useDispatch();

  const [start, setStart] = useState(new Date(startDate));
  const [end, setEnd] = useState(new Date(endDate));
  const [totaldays, setTotaldays] = useState(0);

  useEffect(() => {
    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    setTotaldays(diffDays);
  }, [start, end]);

  const navigate = useNavigate();
  // handleClick to view project single page
  const handleClick = (project) => {
    navigate(`/projects/${project.id}`);
  };

  return (
    <Card>
      {/* header */}
      <header className="flex items-end justify-between">
        <div className="flex items-center space-x-4 rtl:space-x-reverse">
          <div className="flex-none">
            <div className="flex h-10 w-10 flex-col items-center justify-center rounded-md bg-slate-100 text-lg font-normal capitalize text-slate-900 dark:bg-slate-600 dark:text-slate-200">
              {name.charAt(0) + name.charAt(1)}
            </div>
          </div>
          <div className="text-base font-medium leading-6">
            <div className="max-w-[160px] truncate text-slate-900 dark:text-slate-200">
              {name}
            </div>
          </div>
        </div>
        <div>
          <Dropdown
            classMenuItems=" w-[130px]"
            label={
              <span className="bg-gray-500-f7 inline-flex h-8 w-8 flex-col items-center justify-center rounded-full text-lg dark:bg-slate-900 dark:text-slate-400">
                <Icon icon="heroicons-outline:dots-vertical" />
              </span>
            }
          >
            <div>
              <Menu.Item onClick={() => handleClick(project)}>
                <div className="flex w-full cursor-pointer items-center space-x-2 border-b border-b-gray-500 border-opacity-10 px-4 py-2 text-sm capitalize first:rounded-t last:mb-0 last:rounded-b hover:bg-slate-900 hover:text-white dark:text-slate-300 dark:hover:bg-slate-600 dark:hover:bg-opacity-70 rtl:space-x-reverse">
                  <span className="text-base">
                    <Icon icon="heroicons:eye" />
                  </span>
                  <span>View</span>
                </div>
              </Menu.Item>
              <Menu.Item onClick={() => dispatch(updateProject(project))}>
                <div className="flex w-full cursor-pointer items-center space-x-2 border-b border-b-gray-500 border-opacity-10 px-4 py-2 text-sm capitalize first:rounded-t last:mb-0 last:rounded-b hover:bg-slate-900 hover:text-white dark:text-slate-300 dark:hover:bg-slate-600 dark:hover:bg-opacity-70 rtl:space-x-reverse">
                  <span className="text-base">
                    <Icon icon="heroicons-outline:pencil-alt" />
                  </span>
                  <span>Edit</span>
                </div>
              </Menu.Item>
              <Menu.Item onClick={() => dispatch(removeProject(project.id))}>
                <div className="flex w-full cursor-pointer items-center space-x-2 border-b border-b-gray-500 border-opacity-10 px-4 py-2 text-sm capitalize first:rounded-t last:mb-0 last:rounded-b hover:bg-slate-900 hover:text-white dark:text-slate-300 dark:hover:bg-slate-600 dark:hover:bg-opacity-70 rtl:space-x-reverse">
                  <span className="text-base">
                    <Icon icon="heroicons-outline:trash" />
                  </span>
                  <span>Delete</span>
                </div>
              </Menu.Item>
            </div>
          </Dropdown>
        </div>
      </header>
      {/* description */}
      <div className="pb-8 pt-4 text-sm text-slate-600 dark:text-slate-400">
        {des}
      </div>
      {/* assignee */}
      <div className="flex space-x-4 rtl:space-x-reverse">
        {/* start date */}
        <div>
          <span className="date-label block">Start date</span>
          <span className="date-text block">{startDate}</span>
        </div>
        {/* end date */}
        <div>
          <span className="date-label block">Start date</span>
          <span className="date-text block">{endDate}</span>
        </div>
      </div>
      {/* progress bar */}
      <div className="mb-1 text-xs font-medium text-slate-600 dark:text-slate-300 ltr:text-right rtl:text-left">
        {progress}%
      </div>
      <ProgressBar value={progress} className="bg-primary-500" />
      {/* assignee and total date */}
      <div className="mt-6 grid grid-cols-2 gap-4">
        {/* assignee */}
        <div>
          <div className="mb-3 text-sm font-normal text-slate-400 dark:text-slate-400">
            Assigned to
          </div>
          <div className="flex justify-start -space-x-1.5 rtl:space-x-reverse">
            {assignee?.map((user, userIndex) => (
              <div
                className="h-6 w-6 rounded-full ring-1 ring-slate-100"
                key={userIndex}
              >
                <img
                  src={user.image}
                  alt={user.label}
                  className="h-full w-full rounded-full"
                />
              </div>
            ))}
            <div className="flex h-6 w-6 flex-col items-center justify-center rounded-full bg-white text-xs text-slate-900 ring-2 ring-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700">
              +2
            </div>
          </div>
        </div>

        {/* total date */}
        <div className="ltr:text-right rtl:text-left">
          <span className="inline-flex items-center space-x-1 rounded-full bg-danger-500 bg-opacity-[0.16] px-2 py-1 text-xs font-normal text-danger-500 rtl:space-x-reverse">
            <span>
              {" "}
              <Icon icon="heroicons-outline:clock" />
            </span>
            <span>{totaldays}</span>
            <span>days left</span>
          </span>
        </div>
      </div>
    </Card>
  );
};

export default ProjectGrid;
