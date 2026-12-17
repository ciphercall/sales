import { create } from "zustand";

export const useGlobalStore = create((set) => ({
  globals: {},
  clickedJobId: "", // store only 1 ID
  movementId: "",
  reqId: "",
  settlementId: "",
  activeTab: "chicks_dashboard",

  setGlobal: (key, value) =>
    set((state) => ({
      globals: { ...state.globals, [key]: value },
    })),

  addClickedJobId: (jobId) => set({ clickedJobId: jobId }), // ✅ just replace with new ID
  addMovementId: (id) => set({ movementId: id }), // ✅ just replace with new ID
  addReqId: (id) => set({ reqId: id }), // ✅ just replace with new ID
  addSettlementId: (id) => set({ settlementId: id }), // ✅ just replace with new ID
  setActiveTab: (tab) => set({ activeTab: tab }),

  clearClickedJobIds: () => set({ clickedJobId: "" }),
  clearMovementIds: () => set({ movementId: "" }),
  clearReqIds: () => set({ reqId: "" }),
  clearSettlementIds: () => set({ settlementId: "" }),
  clearActiveTab: () => set({ activeTab: "chicks_dashboard" }),
}));
