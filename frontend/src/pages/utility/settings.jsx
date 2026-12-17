import React from "react";
import Card from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import { Link } from "react-router-dom";

const settings = () => {
  return (
    <div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <div className="space-y-6">
            <div className="flex items-center space-x-3 rtl:space-x-reverse">
              <div className="flex h-8 w-8 flex-none flex-col items-center justify-center rounded-full bg-slate-800 text-lg text-slate-300 dark:bg-slate-700">
                <Icon icon="heroicons:building-office-2" />
              </div>
              <div className="flex-1 text-base font-medium text-slate-900 dark:text-white">
                Company Settings
              </div>
            </div>
            <div className="text-sm text-slate-600 dark:text-slate-300">
              Set up your company profile, add your company logo, and more
            </div>
            <Link
              to="#"
              className="inline-flex items-center space-x-3 text-sm font-medium capitalize text-slate-600 dark:text-slate-300 rtl:space-x-reverse"
            >
              <span>Chnage Settings</span> <Icon icon="heroicons:arrow-right" />
            </Link>
          </div>
        </Card>
        <Card>
          <div className="space-y-6">
            <div className="flex items-center space-x-3 rtl:space-x-reverse">
              <div className="flex h-8 w-8 flex-none flex-col items-center justify-center rounded-full bg-primary-500 text-lg text-slate-300">
                <Icon icon="heroicons:credit-card" />
              </div>
              <div className="flex-1 text-base font-medium text-slate-900 dark:text-white">
                Payment Settings
              </div>
            </div>
            <div className="text-sm text-slate-600 dark:text-slate-300">
              Connect your bank account to your company profile, and more
            </div>
            <Link
              to="#"
              className="inline-flex items-center space-x-3 text-sm font-medium capitalize text-slate-600 dark:text-slate-300 rtl:space-x-reverse"
            >
              <span>Chnage Settings</span> <Icon icon="heroicons:arrow-right" />
            </Link>
          </div>
        </Card>
        <Card>
          <div className="space-y-6">
            <div className="flex items-center space-x-3 rtl:space-x-reverse">
              <div className="flex h-8 w-8 flex-none flex-col items-center justify-center rounded-full bg-success-500 text-lg text-white">
                <Icon icon="heroicons:users" />
              </div>
              <div className="flex-1 text-base font-medium text-slate-900 dark:text-white">
                Profile Settings
              </div>
            </div>
            <div className="text-sm text-slate-600 dark:text-slate-300">
              Set up your profile, add your profile photo, and more
            </div>
            <Link
              to="#"
              className="inline-flex items-center space-x-3 text-sm font-medium capitalize text-slate-600 dark:text-slate-300 rtl:space-x-reverse"
            >
              <span>Chnage Settings</span> <Icon icon="heroicons:arrow-right" />
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default settings;
