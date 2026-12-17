import { useEffect, useState } from "react";
import Select from "@/components/ui/Select";
import { toast } from "react-toastify";
import StatusUpdateModal from "@/components/ui/StatusUpdateDialog";
import DealerService from "@/services/DealerService";
import ChicksSaleService from "@/services/ChicksSaleService";

const UpdateChicksOrderStatus = ({ details, onSuccess, onOpen, label }) => {
  const [open, setOpen] = useState(false);

  // Form state
  const [status, setStatus] = useState("");
  const [dealerBalance, setDealerBalance] = useState("Loading...");
  const [feedBalance, setFeedBalance] = useState("0.00");
  const [chicksBalance, setChicksBalance] = useState("0.00");
  const [loading, setLoading] = useState(false);
  // const [balanceFetched, setBalanceFetched] = useState(false); // New flag to track balance fetch

  useEffect(() => {
    if (details) {
      setStatus(details.status || "");
      //console.log("Details received:", details); // Debugging
    }
  }, [details]);

  // Fetch dealer balance using the dealer ID
  // const fetchDealerBalance = async (dealerId) => {
  //   //if (balanceFetched) return; // Prevent multiple calls
  //   //setBalanceFetched(true); // Mark as fetched
  //   try {
  //     console.log("Fetching balance for Dealer ID:", dealerId); // Debugging
  //     const response = await new DealerService().getDealerBalance(dealerId); // Fetch balance from API
  //     setDealerBalance(response?.balance || "0.00"); // Update state with fetched balance
  //     console.log("Dealer Balance:", response); // Debugging
  //   } catch (error) {
  //     console.error("Failed to fetch dealer balance:", error); // Debugging
  //     setDealerBalance("0.00"); // Default balance if fetch fails
  //     toast.error("Failed to fetch dealer balance.");
  //   }
  // };

  // Fetch dealer balance using the dealer ID
  const fetchDealerBalance = async (dealerId) => {
    try {
      const response = await new DealerService().getDealerFeedChicksBalance(
        dealerId,
      );

      setFeedBalance(response?.current_balance ?? "0.00");
      setChicksBalance(response?.chicksCurrentBalance ?? "0.00");
    } catch (error) {
      console.error("Failed to fetch dealer balance:", error);
      setFeedBalance("0.00");
      setChicksBalance("0.00");
      toast.error("Failed to fetch dealer balance.");
    }
  };

  // Fetch balance when modal opens
  useEffect(() => {
    if (open) {
      console.log("Modal opened. Fetching balance..."); // Debugging
      onOpen(); // Trigger any parent logic when modal opens
      if (details?.dealer?.id) {
        fetchDealerBalance(details.dealer.id); // Use dealer ID from details
      } else {
        console.warn("Dealer ID is missing in details."); // Debugging
        setDealerBalance("No Dealer Selected"); // Fallback if dealer ID is missing
      }
    }
  }, [open, details?.dealer?.id]);

  const onConfirm = async () => {
    setLoading(true); // Start loading
    try {
      const svc = new ChicksSaleService();
      await svc.updateStatus(details?.id, status);
      setOpen(false);
      toast.success("Status updated successfully");
      await onSuccess();
    } catch (err) {
      console.error("Error updating status:", err); // Debugging
      toast.error("Failed to update status.");
    } finally {
      setLoading(false); // Stop loading
    }
  };

  return (
    <StatusUpdateModal
      open={open}
      setOpen={setOpen}
      status={label}
      onConfirm={onConfirm}
      loading={loading} // Pass loading state
      title="Chicks Order Status Update"
      label={label}
    >
      <form className="text-base text-slate-900 dark:text-slate-300">
        {/* Dealer Balance Display */}
        {/* <div className="rounded-lg bg-gray-100 p-4 text-center shadow-md">
          <h6 className="text-lg font-medium">
            Dealer Balance:
            <span className="ml-2 flex items-center justify-center font-bold text-green-700">
              <i className="fas fa-dollar-sign mr-1"></i> {dealerBalance}
            </span>
          </h6>
        </div> */}
        <div className="rounded-lg bg-gray-100 p-4 shadow-md">
          <div className="grid grid-cols-2 gap-4 text-center">
            {/* Chicks Balance */}
            <div>
              <h6 className="text-lg font-medium">Chicks Balance</h6>
              <span className="flex items-center justify-center font-bold text-green-700">
                <i className="fas fa-dollar-sign mr-1"></i> {chicksBalance}
              </span>
            </div>
            {/* Feed Balance */}
            <div>
              <h6 className="text-lg font-medium">Feed Balance</h6>
              <span className="flex items-center justify-center font-bold text-blue-700">
                <i className="fas fa-dollar-sign mr-1"></i> {feedBalance}
              </span>
            </div>
          </div>
        </div>

        {/* Status Dropdown */}
        <Select
          label={"Status"}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          options={[
            { label: "Approved", value: "approved" },
            { label: "Declined", value: "declined" },
            { label: "Pending", value: "pending" },
          ]}
          className="my-4"
        />
      </form>
    </StatusUpdateModal>
  );
};

export default UpdateChicksOrderStatus;
