import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import ViewPrint from "@/components/printing/SimpleViewPrint.jsx";
import {
  View,
  Printing,
} from "@/pages/suspense-expense-settlement/ViewOrPrinting.jsx";
import SettlementService from "@/services/SettlementService.js";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import { useTranslation } from "@/pages/suspense-expense-settlement/labels.js";
const settlementService = new SettlementService();
export default function SettlementView() {
  const canPrint = new AuthorizationService().canShow(
    permissions.exSettle.print,
  );
  const { id } = useParams();
  const { t } = useTranslation("translation", {
    keyPrefix: "settlements",
  });
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    async function fetchJob() {
      try {
        const response = await settlementService.getOne(id);
        setJob(response);
      } catch (error) {
        console.error("Error fetching job:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchJob();
  }, [id]);
  if (loading) return <div className="p-6">{t("loading")}</div>;
  if (!job) return <div className="p-6">{t("settlement_not_found")}</div>;
  return (
    <ViewPrint
      documentTitle={t("report_title")}
      hidePrintButton
      view={(printFn) => (
        <View data={job} onPrint={canPrint ? printFn : undefined} />
      )}
    >
      <Printing data={job} />
    </ViewPrint>
  );
}
