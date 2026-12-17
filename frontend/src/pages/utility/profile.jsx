import React from "react";
import { Link } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import Card from "@/components/ui/Card";
import BasicArea from "../chart/appex-chart/BasicArea";

// import images
import ProfileImage from "@/assets/images/users/user-1.jpg";

const profile = () => {
  return (
    <div>
      <div className="profile-page space-y-5">
        <div className="profiel-wrap relative z-[1] items-end justify-between space-y-6 rounded-lg bg-white px-[35px] pb-10 pt-10 dark:bg-slate-800 md:pt-[84px] lg:flex lg:space-y-0">
          <div className="absolute left-0 top-0 z-[-1] h-[150px] w-full rounded-t-lg bg-slate-900 dark:bg-slate-700 md:h-1/2"></div>
          <div className="profile-box flex-none text-center md:text-start">
            <div className="items-end md:flex md:space-x-6 rtl:space-x-reverse">
              <div className="flex-none">
                <div className="relative mb-4 ml-auto mr-auto h-[140px] w-[140px] rounded-full ring-4 ring-slate-100 md:mb-0 md:ml-0 md:mr-0 md:h-[186px] md:w-[186px]">
                  <img
                    src={ProfileImage}
                    alt=""
                    className="h-full w-full rounded-full object-cover"
                  />
                  <Link
                    to="#"
                    className="absolute right-2 top-[100px] flex h-8 w-8 flex-col items-center justify-center rounded-full bg-slate-50 text-slate-600 shadow-sm md:top-[140px]"
                  >
                    <Icon icon="heroicons:pencil-square" />
                  </Link>
                </div>
              </div>
              <div className="flex-1">
                <div className="mb-[3px] text-2xl font-medium text-slate-900 dark:text-slate-200">
                  Albert Flores
                </div>
                <div className="text-sm font-light text-slate-600 dark:text-slate-400">
                  Front End Developer
                </div>
              </div>
            </div>
          </div>

          <div className="profile-info-500 max-w-[516px] flex-1 space-y-4 text-center md:flex md:space-y-0 md:text-start">
            <div className="flex-1">
              <div className="mb-1 text-base font-medium text-slate-900 dark:text-slate-300">
                $32,400
              </div>
              <div className="text-sm font-light text-slate-600 dark:text-slate-300">
                Total Balance
              </div>
            </div>

            <div className="flex-1">
              <div className="mb-1 text-base font-medium text-slate-900 dark:text-slate-300">
                200
              </div>
              <div className="text-sm font-light text-slate-600 dark:text-slate-300">
                Board Card
              </div>
            </div>

            <div className="flex-1">
              <div className="mb-1 text-base font-medium text-slate-900 dark:text-slate-300">
                3200
              </div>
              <div className="text-sm font-light text-slate-600 dark:text-slate-300">
                Calender Events
              </div>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-12 lg:col-span-4">
            <Card title="Info">
              <ul className="list space-y-8">
                <li className="flex space-x-3 rtl:space-x-reverse">
                  <div className="flex-none text-2xl text-slate-600 dark:text-slate-300">
                    <Icon icon="heroicons:envelope" />
                  </div>
                  <div className="flex-1">
                    <div className="mb-1 text-xs uppercase leading-[12px] text-slate-500 dark:text-slate-300">
                      EMAIL
                    </div>
                    <a
                      href="mailto:someone@example.com"
                      className="text-base text-slate-600 dark:text-slate-50"
                    >
                      info-500@dashcode.com
                    </a>
                  </div>
                </li>

                <li className="flex space-x-3 rtl:space-x-reverse">
                  <div className="flex-none text-2xl text-slate-600 dark:text-slate-300">
                    <Icon icon="heroicons:phone-arrow-up-right" />
                  </div>
                  <div className="flex-1">
                    <div className="mb-1 text-xs uppercase leading-[12px] text-slate-500 dark:text-slate-300">
                      PHONE
                    </div>
                    <a
                      href="tel:0189749676767"
                      className="text-base text-slate-600 dark:text-slate-50"
                    >
                      +1-202-555-0151
                    </a>
                  </div>
                </li>

                <li className="flex space-x-3 rtl:space-x-reverse">
                  <div className="flex-none text-2xl text-slate-600 dark:text-slate-300">
                    <Icon icon="heroicons:map" />
                  </div>
                  <div className="flex-1">
                    <div className="mb-1 text-xs uppercase leading-[12px] text-slate-500 dark:text-slate-300">
                      LOCATION
                    </div>
                    <div className="text-base text-slate-600 dark:text-slate-50">
                      Home# 320/N, Road# 71/B, Mohakhali, Dhaka-1207, Bangladesh
                    </div>
                  </div>
                </li>
              </ul>
            </Card>
          </div>
          <div className="col-span-12 lg:col-span-8">
            <Card title="User Overview">
              <BasicArea height={190} />
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default profile;
