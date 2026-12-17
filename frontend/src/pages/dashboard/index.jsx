import { useEffect, useRef } from "react";
import ChicksDashboard from "@/pages/chicks-dashboard/index.jsx";
import EggDashboard from "@/pages/egg-dashboard/index.jsx";
import FeedDashboard from "@/pages/feed-dashboard/index.jsx";
import LiveBirdDashboard from "@/pages/live-bird-dashbard/index.jsx";
import AccountDashboard from "@/pages/account-dashboard/index.jsx";

// import MaintenanceDashboard from "@/pages/maintenance-dashboard/index3.jsx";
// import AccountsDashboard from "@/pages/account-dashboard/index3.jsx";
import permissions from "@/constant/permissions";
import Renderer from "@/components/ui/authorization/Renderer.jsx";
import { useGlobalStore } from "@/store/globalStore.js";
import GpsDashboard from "@/pages/gps-dashboard/index.jsx";

// Map each tab to its content component + permission
const TAB_CONFIG = [
  {
    value: "chicks_dashboard",
    permission: permissions.chicksDashboard?.read,
    component: <ChicksDashboard />,
  },
  {
    value: "feed_dashboard",
    permission: permissions.feedDashboard?.read,
    component: <FeedDashboard />,
  },
  {
    value: "live_bird_dashboard",
    permission: permissions.liveBirdDashboard?.read,
    component: <LiveBirdDashboard />,
  },
  {
    value: "egg_dashboard",
    permission: permissions.eggDashboard?.read,
    component: <EggDashboard />,
  },
  {
    value: "account_dashboard",
    permission: permissions.accountDashboard?.read,
    component: <AccountDashboard />,
  },
  // {
  //   value: "account_dashboard",
  //   permission: permissions.accDashboard?.read,
  //   // component: <AccountsDashboard />,
  // },
  {
    value: "gps_dashboard",
    permission: permissions.gpsDashboard?.read,
    component: <GpsDashboard />,
  },
];

export default function Reports() {
  const activeTab = useGlobalStore((state) => state.activeTab);
  const isFirstRender = useRef(true);

  // ── scroll to top smoothly on every tab change ────────────────────────────
  useEffect(() => {
    // skip the very first mount — page is already at top
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [activeTab]);

  return (
    <div>
      <section className="flex-1 md:flex-[76%]">
        <div className="relative w-full px-0 py-3 sm:px-6">
          <div className="mt-6">
            {TAB_CONFIG.map(({ value, permission, component }) =>
              activeTab === value ? (
                <Renderer key={value} permissions={[permission]}>
                  {component}
                </Renderer>
              ) : null,
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
