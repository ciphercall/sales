import { useState } from "react";
import { toast } from "react-toastify";
import DealerService from "@/services/DealerService.js";

const dealerService = new DealerService();

export default function useGenerateDealerBalance() {
  const [dealerBalance, setDealerBalance] = useState(null);
  const [loadingBalance, setLoadingBalance] = useState(false);

  const fetchDealerBalance = async (dealerId) => {
    if (!dealerId) {
      setDealerBalance(null);
      return null;
    }

    setLoadingBalance(true);
    try {
      const balance = await dealerService.getDealerFeedChicksBalance(dealerId);
      setDealerBalance(balance);
      return balance; // ✅ return for immediate use
    } catch (error) {
      console.error("Error fetching dealer balance:", error);
      toast.error(`Failed to load balance for dealer`);
      setDealerBalance("Unavailable");
      return null;
    } finally {
      setLoadingBalance(false);
    }
  };

  return {
    dealerBalance,
    loadingBalance,
    fetchDealerBalance,
  };
}
