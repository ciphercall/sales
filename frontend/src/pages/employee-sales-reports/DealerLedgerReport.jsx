import { useState, useMemo } from "react";
import {
  ChevronRight,
  FileStack,
  Wallet,
  ArrowRightLeft,
  CircleAlert,
  ChevronLeft,
  ShoppingCart,
  RotateCcw,
  Calculator,
  Scale,
  CirclePlus,
} from "lucide-react";
import { PrinterIcon } from "@heroicons/react/24/solid";
import SimpleViewPrint from "@/components/printing/SimpleViewPrint.jsx";
import ReloadButton from "@/components/ui/ReloadButton.jsx";
import DealerLedgerReportPrint from "@/pages/employee-sales-reports/DealerLedgerReportPrint.jsx";

const formatChicksQty = (value) =>
  Number(value ?? 0).toLocaleString("en-BD", {
    maximumFractionDigits: 2,
  });

// ---------------------------------------------------------------------------
// Real data (as provided) — used as the default sample when no reportData
// prop is passed in. In the real app this whole block is replaced by the
// `reportData` prop coming from the API.
// ---------------------------------------------------------------------------
const DEFAULT_EMPLOYEES = [
  {
    employeeId: 917,
    employeeName: "ABDUL BATEN (emp-917)",
    dealers: [
      {
        dealerId: 274,
        dealerName: "Milon Poultry Feed (Mirzapur, Gazipur)",
        zoneId: 5,
        types: {
          feed: {
            sale: 1165200,
            payment: 712000,
            due: 453200,
            extra: 0,
            status: "DUE",
          },
          chicks: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 1165200,
          payment: 712000,
          due: 453200,
          extra: 0,
          status: "DUE",
        },
      },
      {
        dealerId: 1142,
        dealerName: "Maa Babar Doa Traders (Mirzapur,Gazipur)",
        zoneId: 1,
        types: {
          feed: {
            sale: 659160,
            payment: 204500,
            due: 454660,
            extra: 0,
            status: "DUE",
          },
          chicks: {
            sale: 76020,
            payment: 64686,
            due: 11334,
            extra: 0,
            status: "DUE",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 735180,
          payment: 269186,
          due: 465994,
          extra: 0,
          status: "DUE",
        },
      },
      {
        dealerId: 1319,
        dealerName: "Master Poultry (Gazipur, Madhupur, Gazipur)",
        zoneId: 1,
        types: {
          feed: {
            sale: 244000,
            payment: 244000,
            due: 0,
            extra: 0,
            status: "PAID",
          },
          chicks: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 244000,
          payment: 244000,
          due: 0,
          extra: 0,
          status: "PAID",
        },
      },
      {
        dealerId: 1507,
        dealerName: "Fayezuddin Poultry Feed (Saturia,Maniganj)",
        zoneId: 1,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 201760,
            payment: 203870,
            due: 0,
            extra: 2110,
            status: "EXTRA",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 201760,
          payment: 203870,
          due: 0,
          extra: 2110,
          status: "EXTRA",
        },
      },
      {
        dealerId: 271,
        dealerName: "Ashraful & Azizul Enterprise (Dhamrai,Dhaka)",
        zoneId: 5,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 111920,
            payment: 90914,
            due: 21006,
            extra: 0,
            status: "DUE",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 111920,
          payment: 90914,
          due: 21006,
          extra: 0,
          status: "DUE",
        },
      },
      {
        dealerId: 251,
        dealerName: "Abdullah Poultry (Basail,Gazipur)",
        zoneId: 5,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 52600,
            payment: 55516,
            due: 0,
            extra: 2916,
            status: "EXTRA",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 52600,
          payment: 55516,
          due: 0,
          extra: 2916,
          status: "EXTRA",
        },
      },
      {
        dealerId: 181,
        dealerName: "Maa Store ( Bangrail bazer, Dalduare,Gazipur.)",
        zoneId: 5,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 9600,
            payment: 9488,
            due: 112,
            extra: 0,
            status: "DUE",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: { sale: 9600, payment: 9488, due: 112, extra: 0, status: "DUE" },
      },
    ],
    dealerCount: 7,
  },
  {
    employeeId: 1928,
    employeeName: "Aminul Islam (emp-1928)",
    dealers: [
      {
        dealerId: 462,
        dealerName: "Modina poultry (Hazigonj, Chadpur)",
        zoneId: 6,
        types: {
          feed: {
            sale: 1726300,
            payment: 767900,
            due: 928400,
            extra: 0,
            status: "DUE",
          },
          chicks: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 1726300,
          payment: 767900,
          due: 928400,
          extra: 0,
          status: "DUE",
        },
      },
    ],
    dealerCount: 1,
  },
  {
    employeeId: 4,
    employeeName: "Ananda Kumar Shaha (emp-103)",
    dealers: [
      {
        dealerId: 183,
        dealerName: "Shekhor poultry (Bajitpur, KIshorgonj",
        zoneId: 6,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 1454320,
            payment: 749635,
            due: 704685,
            extra: 0,
            status: "DUE",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 1454320,
          payment: 749635,
          due: 704685,
          extra: 0,
          status: "DUE",
        },
      },
      {
        dealerId: 910,
        dealerName: "Nehath Poultry (Bancharampur,B,Baria)",
        zoneId: 2,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 486000,
            payment: 392600,
            due: 93400,
            extra: 0,
            status: "DUE",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 486000,
          payment: 392600,
          due: 93400,
          extra: 0,
          status: "DUE",
        },
      },
      {
        dealerId: 148,
        dealerName: "Shah Mojidia Poultry Feed & Chicks Center (Dohazar)",
        zoneId: 6,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 454800,
            payment: 0,
            due: 454800,
            extra: 0,
            status: "DUE",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: { sale: 454800, payment: 0, due: 454800, extra: 0, status: "DUE" },
      },
      {
        dealerId: 1141,
        dealerName: "Sordar poultry (kuliarchor, kisorgong)",
        zoneId: 2,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 319200,
            payment: 321878.97,
            due: 0,
            extra: 2678.97,
            status: "EXTRA",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 319200,
          payment: 321878.97,
          due: 0,
          extra: 2678.97,
          status: "EXTRA",
        },
      },
      {
        dealerId: 501,
        dealerName: "Ratul Traders (Bajitpur,Kisorgonj)",
        zoneId: 6,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 317000,
            payment: 308000,
            due: 9000,
            extra: 0,
            status: "DUE",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 317000,
          payment: 308000,
          due: 9000,
          extra: 0,
          status: "DUE",
        },
      },
      {
        dealerId: 708,
        dealerName: "Alom Poultry Farm (Habigonj, Sylhet)",
        zoneId: 2,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 288000,
            payment: 288000,
            due: 0,
            extra: 0,
            status: "PAID",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 288000,
          payment: 288000,
          due: 0,
          extra: 0,
          status: "PAID",
        },
      },
      {
        dealerId: 1712,
        dealerName: "Almas Poultry Feed (Rogunatpur, Jhenaidah)",
        zoneId: 4,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 221000,
            payment: 221000,
            due: 0,
            extra: 0,
            status: "PAID",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 221000,
          payment: 221000,
          due: 0,
          extra: 0,
          status: "PAID",
        },
      },
      {
        dealerId: 776,
        dealerName: "Al Amin Poultry (Porshuram,Feni)",
        zoneId: 2,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 220800,
            payment: 223300,
            due: 0,
            extra: 2500,
            status: "EXTRA",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 220800,
          payment: 223300,
          due: 0,
          extra: 2500,
          status: "EXTRA",
        },
      },
      {
        dealerId: 450,
        dealerName: "Brothers Poultry International (Nimtali, Dhaka)",
        zoneId: 6,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 204220,
            payment: 182950,
            due: 21270,
            extra: 0,
            status: "DUE",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 204220,
          payment: 182950,
          due: 21270,
          extra: 0,
          status: "DUE",
        },
      },
      {
        dealerId: 1300,
        dealerName: "Udayan Poultry & Chicks ( Boirob, Kishorgonj)",
        zoneId: 2,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 180000,
            payment: 180000,
            due: 0,
            extra: 0,
            status: "PAID",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 180000,
          payment: 180000,
          due: 0,
          extra: 0,
          status: "PAID",
        },
      },
      {
        dealerId: 237,
        dealerName: "Matbor Poultry Feed and Medichin (Tongibari, Munsiganj)",
        zoneId: 6,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 151880,
            payment: 131880,
            due: 20000,
            extra: 0,
            status: "DUE",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 151880,
          payment: 131880,
          due: 20000,
          extra: 0,
          status: "DUE",
        },
      },
      {
        dealerId: 546,
        dealerName: "Grameen Poultry Hatchery (Mp Road, Ullapara, Siraj",
        zoneId: 2,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 132040,
            payment: 132000,
            due: 40,
            extra: 0,
            status: "DUE",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 132040,
          payment: 132000,
          due: 40,
          extra: 0,
          status: "DUE",
        },
      },
      {
        dealerId: 413,
        dealerName: "D I Enterprise (Savar,Dhaka)",
        zoneId: 6,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 112000,
            payment: 0,
            due: 112000,
            extra: 0,
            status: "DUE",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: { sale: 112000, payment: 0, due: 112000, extra: 0, status: "DUE" },
      },
      {
        dealerId: 289,
        dealerName: "Al Amin Poultry (Kabirhat,Noakhali)",
        zoneId: 6,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 103800,
            payment: 41800,
            due: 62000,
            extra: 0,
            status: "DUE",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 103800,
          payment: 41800,
          due: 62000,
          extra: 0,
          status: "DUE",
        },
      },
      {
        dealerId: 451,
        dealerName: "Brothers Poultry (Kulaura,Moulvibazar)",
        zoneId: 6,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 81900,
            payment: 64240,
            due: 17660,
            extra: 0,
            status: "DUE",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 81900,
          payment: 64240,
          due: 17660,
          extra: 0,
          status: "DUE",
        },
      },
      {
        dealerId: 614,
        dealerName: "Tuhin Poultry  & Fish Feed (Rouf Bazar, Noakhali)",
        zoneId: 2,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 75000,
            payment: 0,
            due: 75000,
            extra: 0,
            status: "DUE",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: { sale: 75000, payment: 0, due: 75000, extra: 0, status: "DUE" },
      },
      {
        dealerId: 493,
        dealerName: "Popular Poultry (Fulgazi,Feni)",
        zoneId: 6,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 74400,
            payment: 0,
            due: 74400,
            extra: 0,
            status: "DUE",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: { sale: 74400, payment: 0, due: 74400, extra: 0, status: "DUE" },
      },
      {
        dealerId: 1201,
        dealerName: "Delowar Poultry Farm & Feed (Sadar,Noakhali)",
        zoneId: 2,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 70400,
            payment: 70390,
            due: 10,
            extra: 0,
            status: "DUE",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: { sale: 70400, payment: 70390, due: 10, extra: 0, status: "DUE" },
      },
      {
        dealerId: 163,
        dealerName: "Amir Poultry Fram (Dhamrai, Dhaka)",
        zoneId: 6,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 68200,
            payment: 0,
            due: 68200,
            extra: 0,
            status: "DUE",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: { sale: 68200, payment: 0, due: 68200, extra: 0, status: "DUE" },
      },
      {
        dealerId: 193,
        dealerName: "Nadia Poultry (Chatak, Sunamganj)",
        zoneId: 6,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 64400,
            payment: 66000,
            due: 0,
            extra: 1600,
            status: "EXTRA",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 64400,
          payment: 66000,
          due: 0,
          extra: 1600,
          status: "EXTRA",
        },
      },
      {
        dealerId: 1159,
        dealerName: "Maa Poultry (Munsirhat, Fulgazi, Feni)",
        zoneId: 2,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 64000,
            payment: 0,
            due: 64000,
            extra: 0,
            status: "DUE",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: { sale: 64000, payment: 0, due: 64000, extra: 0, status: "DUE" },
      },
      {
        dealerId: 536,
        dealerName: "Sadia Poultry Product(Kodomtoli,Sylhet)",
        zoneId: 2,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 53840,
            payment: 53840,
            due: 0,
            extra: 0,
            status: "PAID",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: { sale: 53840, payment: 53840, due: 0, extra: 0, status: "PAID" },
      },
      {
        dealerId: 361,
        dealerName: "Sayem poultry (Chadneghat,Mowlovibazar)",
        zoneId: 6,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 46000,
            payment: 46000,
            due: 0,
            extra: 0,
            status: "PAID",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: { sale: 46000, payment: 46000, due: 0, extra: 0, status: "PAID" },
      },
      {
        dealerId: 483,
        dealerName: "Friends Poultry Feed (Ulchapara,B-Baria)",
        zoneId: 6,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 45500,
            payment: 45700,
            due: 0,
            extra: 200,
            status: "EXTRA",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 45500,
          payment: 45700,
          due: 0,
          extra: 200,
          status: "EXTRA",
        },
      },
      {
        dealerId: 1238,
        dealerName: "Nawshad Trading (Muktagachha,Mymensingh)",
        zoneId: 1,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 38740,
            payment: 0,
            due: 38740,
            extra: 0,
            status: "DUE",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: { sale: 38740, payment: 0, due: 38740, extra: 0, status: "DUE" },
      },
      {
        dealerId: 136,
        dealerName: "Maa Babar Doa Store (Sakhipur,Gazipur",
        zoneId: 6,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 35000,
            payment: 0,
            due: 35000,
            extra: 0,
            status: "DUE",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: { sale: 35000, payment: 0, due: 35000, extra: 0, status: "DUE" },
      },
      {
        dealerId: 284,
        dealerName: "Ananda Poultry  (Lokkonabondo, Golapgonj,)",
        zoneId: 6,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 33440,
            payment: 34960,
            due: 0,
            extra: 1520,
            status: "EXTRA",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 33440,
          payment: 34960,
          due: 0,
          extra: 1520,
          status: "EXTRA",
        },
      },
      {
        dealerId: 710,
        dealerName: "Shahid Poultry (Dhamrai,Dhaka )",
        zoneId: 2,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 30000,
            payment: 0,
            due: 30000,
            extra: 0,
            status: "DUE",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: { sale: 30000, payment: 0, due: 30000, extra: 0, status: "DUE" },
      },
      {
        dealerId: 1646,
        dealerName: "Soner bangla (Kosba, B-Baria )",
        zoneId: 2,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 28000,
            payment: 26824,
            due: 1176,
            extra: 0,
            status: "DUE",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 28000,
          payment: 26824,
          due: 1176,
          extra: 0,
          status: "DUE",
        },
      },
    ],
    dealerCount: 29,
  },
  {
    employeeId: 6,
    employeeName: "Dr Tarikul Gany Khan (emp-105)",
    dealers: [
      {
        dealerId: 424,
        dealerName: "Bhai Bhai Vet. Medicine- Sanowar ( Sakhipur, Gazipur)",
        zoneId: 1,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 90200,
            payment: 107944,
            due: 0,
            extra: 17744,
            status: "EXTRA",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 90200,
          payment: 107944,
          due: 0,
          extra: 17744,
          status: "EXTRA",
        },
      },
      {
        dealerId: 862,
        dealerName: "Talukdar Enterprise (Gazipur,Gazipur)",
        zoneId: 1,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 43600,
            payment: 0,
            due: 43600,
            extra: 0,
            status: "DUE",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: { sale: 43600, payment: 0, due: 43600, extra: 0, status: "DUE" },
      },
      {
        dealerId: 479,
        dealerName: "Ahnaf Poultry & Medicine (Mirzapur,Gazipur)",
        zoneId: 1,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 24000,
            payment: 25000,
            due: 0,
            extra: 1000,
            status: "EXTRA",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 24000,
          payment: 25000,
          due: 0,
          extra: 1000,
          status: "EXTRA",
        },
      },
    ],
    dealerCount: 3,
  },
  {
    employeeId: 27,
    employeeName: "Md Jahangir Alom Rasel (emp-126)",
    dealers: [
      {
        dealerId: 180,
        dealerName: "Ma Baba Poultry & Medicine (Tremohoni,Kapasia,Gazi",
        zoneId: 1,
        types: {
          feed: {
            sale: 451500,
            payment: 512822,
            due: 0,
            extra: 61322,
            status: "EXTRA",
          },
          chicks: {
            sale: 322780,
            payment: 265741,
            due: 57039,
            extra: 0,
            status: "DUE",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 774280,
          payment: 778563,
          due: 0,
          extra: 4283,
          status: "EXTRA",
        },
      },
      {
        dealerId: 897,
        dealerName: "Soma Poultry (Faridganj,Chandpur)",
        zoneId: 2,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 582920,
            payment: 576920,
            due: 6000,
            extra: 0,
            status: "DUE",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 582920,
          payment: 576920,
          due: 6000,
          extra: 0,
          status: "DUE",
        },
      },
      {
        dealerId: 1636,
        dealerName: "Gazipur Broiler House (Live Bird,Gazipur)",
        zoneId: 11,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: {
            sale: 464456,
            payment: 464456,
            due: 0,
            extra: 0,
            status: "PAID",
          },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 464456,
          payment: 464456,
          due: 0,
          extra: 0,
          status: "PAID",
        },
      },
      {
        dealerId: 584,
        dealerName: "Afra Poultry Feed (Araihazar, Narayanganj)",
        zoneId: 1,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 150700,
            payment: 93675,
            due: 57025,
            extra: 0,
            status: "DUE",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 150700,
          payment: 93675,
          due: 57025,
          extra: 0,
          status: "DUE",
        },
      },
      {
        dealerId: 19,
        dealerName: "Egg Arif Enterprise (Khilgaon,Dhaka)",
        zoneId: 4,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          egg: {
            sale: 91800,
            payment: 92139.04,
            due: 0,
            extra: 339.04,
            status: "EXTRA",
          },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 91800,
          payment: 92139.04,
          due: 0,
          extra: 339.04,
          status: "EXTRA",
        },
      },
      {
        dealerId: 1315,
        dealerName: "M N Poultry (Laksam,Cumilla)",
        zoneId: 2,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 85800,
            payment: 26983,
            due: 58817,
            extra: 0,
            status: "DUE",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 85800,
          payment: 26983,
          due: 58817,
          extra: 0,
          status: "DUE",
        },
      },
      {
        dealerId: 417,
        dealerName: "Khan Poultry (Mirzapur, Gazipur)",
        zoneId: 1,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 10200,
            payment: 11400,
            due: 0,
            extra: 1200,
            status: "EXTRA",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 10200,
          payment: 11400,
          due: 0,
          extra: 1200,
          status: "EXTRA",
        },
      },
    ],
    dealerCount: 7,
  },
  {
    employeeId: 19,
    employeeName: "Shuntu Mia (emp-118)",
    dealers: [
      {
        dealerId: 1298,
        dealerName: "Akota  poultry (Bhairab, Kishorgonj)",
        zoneId: 1,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 478500,
            payment: 478500,
            due: 0,
            extra: 0,
            status: "PAID",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 478500,
          payment: 478500,
          due: 0,
          extra: 0,
          status: "PAID",
        },
      },
      {
        dealerId: 516,
        dealerName: "Rakib Poultry Hatchery (Taraj,Sirajganj)",
        zoneId: 6,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 126159,
            payment: 106342,
            due: 19817,
            extra: 0,
            status: "DUE",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 126159,
          payment: 106342,
          due: 19817,
          extra: 0,
          status: "DUE",
        },
      },
      {
        dealerId: 1274,
        dealerName: "Zi Amin (Kosba, B-baria)",
        zoneId: 1,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 84400,
            payment: 87800,
            due: 0,
            extra: 3400,
            status: "EXTRA",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 84400,
          payment: 87800,
          due: 0,
          extra: 3400,
          status: "EXTRA",
        },
      },
      {
        dealerId: 765,
        dealerName: "Brothers Poultry & Chicken (Cutter,Chowmoni,Kosba)",
        zoneId: 2,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 63840,
            payment: 48400,
            due: 15440,
            extra: 0,
            status: "DUE",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 63840,
          payment: 48400,
          due: 15440,
          extra: 0,
          status: "DUE",
        },
      },
      {
        dealerId: 565,
        dealerName: "Subarna Traders (Raipura,Narsingdi)",
        zoneId: 1,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 60000,
            payment: 60000,
            due: 0,
            extra: 0,
            status: "PAID",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: { sale: 60000, payment: 60000, due: 0, extra: 0, status: "PAID" },
      },
      {
        dealerId: 1319,
        dealerName: "Master Poultry (Gazipur, Madhupur, Gazipur)",
        zoneId: 1,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 36000,
            payment: 14000,
            due: 22000,
            extra: 0,
            status: "DUE",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: {
          sale: 36000,
          payment: 14000,
          due: 22000,
          extra: 0,
          status: "DUE",
        },
      },
      {
        dealerId: 182,
        dealerName: "Ali Ahsan enterprise (Madhupur, Gazipur)",
        zoneId: 5,
        types: {
          feed: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          chicks: {
            sale: 3200,
            payment: 0,
            due: 3200,
            extra: 0,
            status: "DUE",
          },
          egg: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          fertilizer: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          live_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
          cull_bird: { sale: 0, payment: 0, due: 0, extra: 0, status: "PAID" },
        },
        all: { sale: 3200, payment: 0, due: 3200, extra: 0, status: "DUE" },
      },
    ],
    dealerCount: 7,
  },
];

const DEFAULT_REPORT = {
  isTypeGrouped: true,
  isEmployeeCollapsed: true,
  employees: DEFAULT_EMPLOYEES,
  meta: {
    currentPage: 1,
    perPage: 50,
    totalEmployees: DEFAULT_EMPLOYEES.length,
    from: 1,
    to: DEFAULT_EMPLOYEES.length,
    lastPage: 1,
  },
  paymentAllocation: {
    method: "proportional_by_approved_sales",
    description:
      "Payment authBy is not used. Dealer and type-wise approved payment is allocated among employees according to their approved sales proportion.",
    actualApprovedPayment: 68179415,
    allocatedPayment: 66038863,
    unallocatedPayment: 2140552,
  },
};

// ---------------------------------------------------------------------------
// Currency — Bangladeshi lakh-style grouping
// ---------------------------------------------------------------------------
function taka(n) {
  const num = Number(n) || 0;
  const neg = num < 0;
  const abs = Math.round(Math.abs(num)).toString();
  let out;
  if (abs.length <= 3) {
    out = abs;
  } else {
    const last3 = abs.slice(-3);
    const rest = abs.slice(0, -3);
    out = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + last3;
  }
  return (neg ? "-" : "") + out;
}

const STATUS_STYLE = {
  DUE: { bg: "#F6E9D8", fg: "#8A4E14", dot: "#C97D2E", label: "Due" },
  PAID: { bg: "#E3EEE6", fg: "#215339", dot: "#3F7D5C", label: "Paid" },
  EXTRA: { bg: "#E4EEF5", fg: "#1F4C6B", dot: "#2E6FA6", label: "Extra" },
};

function StatusBadge({ status, small }) {
  const s = STATUS_STYLE[status] ?? STATUS_STYLE.PAID;

  if (small) {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide"
        style={{ backgroundColor: s.bg, color: s.fg }}
      >
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: s.dot }}
        />
        {s.label}
      </span>
    );
  }

  return (
    <div
      className="flex min-w-[105px] items-center gap-2 self-stretch rounded-lg border px-2.5 py-1.5 shadow-sm"
      style={{
        backgroundColor: s.bg,
        color: s.fg,
        borderColor: `${s.dot}55`,
      }}
    >
      <span
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md"
        style={{ backgroundColor: `${s.dot}20` }}
      >
        <span
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: s.dot }}
        />
      </span>
      <div className="text-left">
        <div className="text-[9px] font-semibold uppercase tracking-wide opacity-70">
          Status
        </div>
        <div className="text-[12.5px] font-bold uppercase leading-tight">
          {s.label}
        </div>
      </div>
    </div>
  );
}
// Fixed display order + labels for the product types that show up in the data
const TYPE_LABELS = {
  feed: "Feed",
  chicks: "Chicks",
  egg: "Egg",
  fertilizer: "Fertilizer",
  live_bird: "Live Bird",
  cull_bird: "Cull Bird",
};
const TYPE_ORDER = Object.keys(TYPE_LABELS);

function sumDealers(dealers, key) {
  return dealers.reduce((acc, d) => acc + (Number(d.all?.[key]) || 0), 0);
}

// Aggregate sale/due/extra across every dealer for every employee, per
// product type. Every type gets its own chip; types with zero activity
// across the whole dataset are simply dropped.
function aggregateTypeTotals(employees) {
  const raw = {};
  TYPE_ORDER.forEach((key) => {
    raw[key] = {
      sale: 0,
      returned: 0,
      net: 0,
      payment: 0,
      balance: 0,
      due: 0,
      extra: 0,
    };
  });

  employees.forEach((employee) =>
    (employee.dealers || []).forEach((dealer) => {
      TYPE_ORDER.forEach((key) => {
        if (!dealer.types?.[key]) return;
        const amounts = ledgerAmounts(dealer.types[key]);
        Object.keys(raw[key]).forEach((field) => {
          raw[key][field] += amounts[field];
        });
      });
    }),
  );

  return TYPE_ORDER.filter((key) =>
    Object.values(raw[key]).some((value) => value !== 0),
  ).map((key) => ({ key, label: TYPE_LABELS[key], ...raw[key] }));
}

function dominantStatus(dealers) {
  const due = sumDealers(dealers, "due");
  const extra = sumDealers(dealers, "extra");
  if (due > 0.01) return "DUE";
  if (extra > 0.01) return "EXTRA";
  return "PAID";
}

// Only the product types this dealer actually has activity in (nonzero sale
// or payment) — avoids six mostly-empty rows per dealer.
function activeTypes(dealer) {
  const types = dealer.types || {};
  const keys = TYPE_ORDER.filter((k) => {
    const t = types[k];
    if (!t) return false;
    return ["sale", "return", "net", "payment", "balance", "due", "extra"].some(
      (field) => (Number(t[field]) || 0) !== 0,
    );
  });
  return keys.length ? keys : [];
}

function ledgerAmounts(data = {}) {
  const sale = Number(data.sale) || 0;
  const returned = Number(data.return) || 0;
  const net = sale - returned;
  const payment = Number(data.payment) || 0;
  const balance = net - payment;
  const due = Math.max(balance, 0);
  const extra = Math.max(-balance, 0);
  const status = due > 0.01 ? "DUE" : extra > 0.01 ? "EXTRA" : "PAID";
  return { sale, returned, net, payment, balance, due, extra, status };
}

function totalLedgerAmounts(dealers = []) {
  return dealers.reduce(
    (total, dealer) => {
      const amounts = ledgerAmounts(dealer.all);
      Object.keys(total).forEach((key) => {
        total[key] += amounts[key];
      });
      return total;
    },
    { sale: 0, returned: 0, net: 0, payment: 0, balance: 0, due: 0, extra: 0 },
  );
}
// ---------------------------------------------------------------------------
// Dealer breakdown TABLE — one row per active product type, plus an All
// total row, grouped under the dealer name/zone on the left.
// ---------------------------------------------------------------------------
function DealerTable({ dealers, zoneNames = {} }) {
  const cellNum = (v, tone) => (
    <td
      className={`px-3 py-1.5 text-right font-mono text-[12.5px] ${tone || "text-slate-800 dark:text-slate-100"}`}
    >
      {taka(v)}
    </td>
  );

  return (
    <div className="overflow-hidden overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
      <table className="w-full min-w-[1270px] border-collapse text-[12.5px]">
        <thead>
          <tr className="bg-slate-100 dark:bg-slate-800">
            {[
              "Dealer",
              "Part",
              "Bag",
              "Ton",
              "Chicks Qty",
              "Sale",
              "Return",
              "Net Sale",
              "Payment",
              "Balance",
              "Due",
              "Extra",
              "Status",
            ].map((h, i) => (
              <th
                key={h}
                className={`whitespace-nowrap px-3 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 ${i >= 2 && i <= 11 ? "text-right" : "text-left"}`}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {dealers.map((d, di) => {
            const zebraClass =
              di % 2 === 1
                ? "bg-slate-50 dark:bg-slate-800/60"
                : "bg-white dark:bg-slate-900";
            const keys = activeTypes(d);
            const parts = [
              ...keys.map((k) => ({
                key: k,
                label: TYPE_LABELS[k],
                data: d.types[k],
              })),
              { key: "all", label: "Total", data: d.all, total: true },
            ];
            return parts.map((p, pi) => {
              const amounts = ledgerAmounts(p.data);
              return (
                <tr
                  key={`${d.dealerId}-${p.key}`}
                  className={`${
                    p.total
                      ? "bg-slate-100 font-semibold dark:bg-slate-800"
                      : zebraClass
                  } ${
                    pi === 0
                      ? "border-t-2 border-slate-300 dark:border-slate-600"
                      : "border-t border-slate-200 dark:border-slate-700"
                  }`}
                >
                  {pi === 0 && (
                    <td
                      rowSpan={parts.length}
                      className="max-w-[220px] border-r border-slate-200 px-3 py-2 align-top dark:border-slate-700"
                    >
                      <div className="text-[13px] font-semibold leading-snug text-slate-800 dark:text-slate-100">
                        {d.dealerName}
                        {(d.zoneName || zoneNames[Number(d.zoneId)]) && (
                          <span className="ml-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            ({d.zoneName || zoneNames[Number(d.zoneId)]})
                          </span>
                        )}
                      </div>
                    </td>
                  )}
                  <td
                    className={`px-3 py-1.5 ${p.total ? "font-bold text-slate-900 dark:text-white" : "font-medium text-slate-600 dark:text-slate-300"}`}
                  >
                    {p.label}
                  </td>
                  {/* Quantity is supplied by the backend for Feed/Fertilizer only. */}
                  <td className="px-3 py-1.5 text-right font-mono text-[12.5px] text-slate-800 dark:text-slate-100">
                    {p.total || p.key === "feed" || p.key === "fertilizer"
                      ? qtyFormat(p.data?.qtyBag)
                      : "—"}
                  </td>
                  <td className="px-3 py-1.5 text-right font-mono text-[12.5px] text-slate-800 dark:text-slate-100">
                    {p.total || p.key === "feed" || p.key === "fertilizer"
                      ? qtyFormat(p.data?.qtyTon)
                      : "—"}
                  </td>
                  {/* Chicks Quantity - Dealer wise & Total */}
                  <td className="px-3 py-1.5 text-right font-mono text-[12.5px] font-semibold text-sky-600 dark:text-sky-400">
                    {p.total || p.key === "chicks"
                      ? formatChicksQty(p.data?.chicksQty)
                      : "—"}
                  </td>
                  {cellNum(amounts.sale)}
                  {cellNum(
                    amounts.returned,
                    "text-slate-600 dark:text-slate-300",
                  )}
                  {cellNum(amounts.net)}
                  {cellNum(
                    amounts.payment,
                    "text-slate-600 dark:text-slate-300",
                  )}
                  {cellNum(
                    amounts.balance,
                    amounts.balance > 0
                      ? "text-amber-700 dark:text-amber-300"
                      : amounts.balance < 0
                        ? "text-sky-700 dark:text-sky-300"
                        : "text-slate-400 dark:text-slate-500",
                  )}
                  {cellNum(
                    amounts.due,
                    amounts.due > 0
                      ? "text-amber-700 dark:text-amber-300"
                      : "text-slate-400 dark:text-slate-500",
                  )}
                  {cellNum(
                    amounts.extra,
                    amounts.extra > 0
                      ? "text-sky-700 dark:text-sky-300"
                      : "text-slate-400 dark:text-slate-500",
                  )}
                  <td className="px-3 py-1.5">
                    <StatusBadge status={amounts.status} small={!p.total} />
                  </td>
                </tr>
              );
            });
          })}
        </tbody>
      </table>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Pagination controls
// ---------------------------------------------------------------------------
function Pagination({ page, pageCount, pageSize, total, onPage, onPageSize }) {
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
      <span className="text-[11.5px] text-slate-500 dark:text-slate-400">
        Showing {from}–{to} of {total} dealers
      </span>
      <div className="flex items-center gap-3">
        <label className="flex items-center gap-1.5 text-[11.5px] text-slate-500 dark:text-slate-400">
          Rows
          <select
            value={pageSize}
            onChange={(e) => onPageSize(Number(e.target.value))}
            className="rounded-md border border-slate-300 bg-white px-1.5 py-1 text-[11.5px] font-medium text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
          >
            {[10, 25, 50].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-center gap-1">
          <button
            onClick={() => onPage(Math.max(1, page - 1))}
            disabled={page === 1}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 text-slate-800 transition-colors hover:bg-slate-100 disabled:opacity-35 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <ChevronLeft size={14} />
          </button>
          <span className="px-1.5 text-[11.5px] font-medium text-slate-800 dark:text-slate-100">
            {page} / {pageCount}
          </span>
          <button
            onClick={() => onPage(Math.min(pageCount, page + 1))}
            disabled={page === pageCount}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 text-slate-800 transition-colors hover:bg-slate-100 disabled:opacity-35 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Employee row — top-level collapsible section
// ---------------------------------------------------------------------------
function EmployeeRow({
  emp,
  expanded,
  onToggle,
  page,
  pageSize,
  onPage,
  onPageSize,
  zoneNames = {},
}) {
  const allDealers = emp.dealers || [];
  const employeeZoneNames = [
    ...new Set(
      allDealers
        .map((dealer) => dealer.zoneName || zoneNames[Number(dealer.zoneId)])
        .filter(Boolean),
    ),
  ];
  const totals = totalLedgerAmounts(allDealers);
  const status =
    totals.due > 0.01 ? "DUE" : totals.extra > 0.01 ? "EXTRA" : "PAID";
  const s = STATUS_STYLE[status];
  const employeeTypeTotals = aggregateTypeTotals([emp]);

  const pageCount = Math.max(1, Math.ceil(allDealers.length / pageSize));
  const clampedPage = Math.min(page, pageCount);
  const pageDealers = useMemo(
    () =>
      allDealers.slice((clampedPage - 1) * pageSize, clampedPage * pageSize),
    [allDealers, clampedPage, pageSize],
  );

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <button
        onClick={onToggle}
        className="flex w-full flex-wrap items-center gap-3 px-4 py-3.5 text-left"
        style={{ borderLeft: `4px solid ${s.dot}` }}
      >
        <ChevronRight
          size={18}
          strokeWidth={2.4}
          className="shrink-0 transition-transform duration-200"
          style={{
            color: "#5C6B62",
            transform: expanded ? "rotate(90deg)" : "rotate(0deg)",
          }}
        />
        <div className="w-[180px] min-w-[150px] shrink-0">
          <div className="flex flex-wrap items-baseline gap-2">
            <span
              className="text-[14.5px] font-bold text-slate-900 dark:text-slate-100"
              style={{ fontFamily: "Fraunces, serif" }}
            >
              {emp.employeeName}
              {employeeZoneNames.length > 0 && (
                <span className="ml-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  ({employeeZoneNames.join(", ")})
                </span>
              )}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {emp.dealerCount ?? allDealers.length} dealers
            </span>
          </div>
        </div>
        <div className="hidden min-w-0 flex-1 flex-nowrap items-stretch justify-end gap-1 lg:flex">
          {[
            ...((emp.feedQtyBag != null || emp.feedQtyTon != null) &&
            (Number(emp.feedQtyBag || 0) !== 0 ||
              Number(emp.feedQtyTon || 0) !== 0)
              ? [
                  [
                    "Feed Qty (Bag / Ton)",
                    `${qtyFormat(emp.feedQtyBag)} / ${qtyFormat(emp.feedQtyTon)}`,
                    Scale,
                    "#8A6D3B",
                  ],
                ]
              : []),
            ...((emp.fertilizerQtyBag != null ||
              emp.fertilizerQtyTon != null) &&
            (Number(emp.fertilizerQtyBag || 0) !== 0 ||
              Number(emp.fertilizerQtyTon || 0) !== 0)
              ? [
                  [
                    "Fertilizer Qty (Bag / Ton)",
                    `${qtyFormat(emp.fertilizerQtyBag)} / ${qtyFormat(emp.fertilizerQtyTon)}`,
                    Scale,
                    "#5C7A6B",
                  ],
                ]
              : []),

            ...(Number(emp.chicksQty || 0) !== 0
              ? [
                  [
                    "Chicks Qty",
                    formatChicksQty(emp.chicksQty),
                    FileStack,
                    "#0891B2",
                  ],
                ]
              : []),

            ["Sale", totals.sale, ShoppingCart, "#2E6FA6"],
            ["Return", totals.returned, RotateCcw, "#8A6D3B"],
            ["Total Net Sale", totals.net, Calculator, "#1F6B4F"],
            ["Total Balance", totals.balance, Scale, "#5B5F97"],
            ["Total Due", totals.due, CircleAlert, "#C97D2E"],
            ["Total Extra", totals.extra, CirclePlus, "#2E6FA6"],
          ].map(([label, value, Icon, color]) => (
            <div
              key={label}
              className="flex min-w-[105px] items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800/70"
            >
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md"
                style={{ backgroundColor: `${color}18`, color }}
              >
                <Icon size={13} strokeWidth={2.2} />
              </span>
              <div className="min-w-0 text-left">
                <div className="whitespace-nowrap text-[9.5px] font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                  {label}
                </div>
                <div className="whitespace-nowrap font-mono text-[12.5px] font-bold text-slate-900 dark:text-white">
                  {typeof value === "string" ? value : taka(value)}
                </div>
              </div>
            </div>
          ))}
          {employeeTypeTotals.map((type) => (
            <div
              key={type.key}
              className="flex min-w-[105px] items-center gap-2 rounded-lg border px-2.5 py-1.5"
              style={{
                borderColor: `${TYPE_ACCENT[type.key]}35`,
                backgroundColor: `${TYPE_ACCENT[type.key]}12`,
              }}
            >
              <span
                className="h-6 w-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: TYPE_ACCENT[type.key] }}
              />
              <div className="min-w-0 text-left">
                <div className="whitespace-nowrap text-[8.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                  Total {type.label}
                </div>
                <div className="whitespace-nowrap font-mono text-[12.5px] font-bold text-slate-900 dark:text-white">
                  {taka(type.net)}
                </div>
              </div>
            </div>
          ))}
          <StatusBadge status={status} />
        </div>
      </button>

      {expanded && (
        <div className="border-t border-slate-200 bg-slate-50 px-4 pb-4 pt-3 dark:border-slate-700 dark:bg-slate-950/60">
          {allDealers.length ? (
            <>
              <DealerTable dealers={pageDealers} zoneNames={zoneNames} />
              <Pagination
                page={clampedPage}
                pageCount={pageCount}
                pageSize={pageSize}
                total={allDealers.length}
                onPage={onPage}
                onPageSize={onPageSize}
              />
            </>
          ) : (
            <div className="py-3 text-[12px] text-slate-500 dark:text-slate-400">
              No dealer records for this employee.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const TYPE_ACCENT = {
  feed: "#8A6D3B",
  chicks: "#C97D2E",
  egg: "#B08A3E",
  fertilizer: "#5C7A6B",
  live_bird: "#2E6FA6",
  cull_bird: "#8A4E4E",
};

function TypeStatChip({ label, net, returned, balance, due, extra, accent }) {
  return (
    <div className="flex min-w-[130px] flex-1 items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <span
        className="h-2 w-2 shrink-0 rounded-full"
        style={{ backgroundColor: accent }}
      />
      <div className="min-w-0">
        <div className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {label}
        </div>
        <div className="truncate font-mono text-[12.5px] font-bold text-slate-800 dark:text-slate-100">
          {taka(net)}
        </div>
        <div className="text-[10px] text-slate-500 dark:text-slate-400">
          Return {taka(returned)} · Balance {taka(balance)}
        </div>
        {(due > 0 || extra > 0) && (
          <div className="text-[10px] text-slate-500 dark:text-slate-400">
            Due {taka(due)} · Extra {taka(extra)}
          </div>
        )}
      </div>
    </div>
  );
}

function SummaryCard({ icon: Icon, label, value, sub, accent }) {
  return (
    <div className="flex min-w-[180px] flex-1 items-start gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <div
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
        style={{ backgroundColor: accent + "1A" }}
      >
        <Icon size={17} style={{ color: accent }} strokeWidth={2.2} />
      </div>
      <div className="min-w-0">
        <div className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {label}
        </div>
        <div className="truncate font-mono text-[15px] font-bold text-slate-800 dark:text-slate-100">
          {value}
        </div>
        {sub && (
          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            {sub}
          </div>
        )}
      </div>
    </div>
  );
}

////
const qtyFormat = (value) =>
  Number(value || 0).toLocaleString("en-BD", {
    maximumFractionDigits: 4,
  });
////

// ---------------------------------------------------------------------------
// Root
// ---------------------------------------------------------------------------
export default function DealerLedgerReport({
  reportData,
  reloading,
  onReload,
  zoneNames = {},
}) {
  const data = reportData || DEFAULT_REPORT;
  const employees = data.employees || [];
  const pa = data.paymentAllocation || {};

  const [expandedIds, setExpandedIds] = useState(() => new Set());
  const [pageState, setPageState] = useState({});

  const toggle = (id) =>
    setExpandedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const getPageState = (id) => pageState[id] ?? { page: 1, pageSize: 10 };
  const setPage = (id, page) =>
    setPageState((prev) => ({ ...prev, [id]: { ...getPageState(id), page } }));
  const setPageSize = (id, pageSize) =>
    setPageState((prev) => ({ ...prev, [id]: { page: 1, pageSize } }));

  const typeTotals = useMemo(() => aggregateTypeTotals(employees), [employees]);

  const unallocatedByTypeEntries = pa.unallocatedByType
    ? Object.entries(pa.unallocatedByType)
        .filter(([, v]) => v)
        .map(([k, v]) => `${TYPE_LABELS[k] || k} ${taka(v)}`)
        .join(" · ")
    : null;

  return (
    <div
      className="min-h-full w-full py-6 text-slate-800"
      style={{ fontFamily: "Inter, ui-sans-serif, system-ui" }}
    >
      <div>
        <div className="flex justify-between">
          <div className="mb-1 flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-800 dark:bg-emerald-500">
              <FileStack
                size={17}
                className="text-white dark:text-slate-950"
                strokeWidth={2.2}
              />
            </div>
            <h1
              className="text-[22px] font-bold text-emerald-900 dark:text-emerald-300"
              style={{ fontFamily: "Fraunces, serif" }}
            >
              Dealer Collection Ledger
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <ReloadButton
              reloading={reloading}
              onClick={onReload}
              className="text-emerald-900 hover:text-emerald-800 dark:text-emerald-300 dark:hover:text-emerald-400"
            />
            <SimpleViewPrint
              landscape={true}
              iconClassName="h-8 w-8 text-emerald-900 dark:text-emerald-300 hover:text-emerald-800 hover:dark:text-emerald-400 "
            >
              {/* <DealerLedgerReportPrint data={data} /> */}
              <DealerLedgerReportPrint data={data} zoneNames={zoneNames} />
            </SimpleViewPrint>
          </div>
        </div>
        <p className="mb-5 text-[13px] text-slate-500 dark:text-slate-400">
          Employee-wise sale, payment and due/extra summary. Each dealer breaks
          into its active product types plus an All total row.
        </p>

        {(pa.actualApprovedPayment != null || pa.allocatedPayment != null) && (
          <div className="mb-6 flex flex-wrap gap-3">
            {pa.actualApprovedPayment != null && (
              <SummaryCard
                icon={Wallet}
                label="Approved Payment"
                value={taka(pa.actualApprovedPayment)}
                sub="Across all dealers"
                accent="#1F4E44"
              />
            )}
            {pa.allocatedPayment != null && (
              <SummaryCard
                icon={ArrowRightLeft}
                label="Allocated Payment"
                value={taka(pa.allocatedPayment)}
                sub="Split by approved sales share"
                accent="#2E6FA6"
              />
            )}
            {pa.unallocatedPayment != null && (
              <SummaryCard
                icon={CircleAlert}
                label="Unallocated"
                value={taka(pa.unallocatedPayment)}
                sub={unallocatedByTypeEntries}
                accent="#C97D2E"
              />
            )}
          </div>
        )}

        {typeTotals.length > 0 && (
          <div className="mb-6 flex flex-wrap gap-2">
            {typeTotals.map((t) => (
              <TypeStatChip
                key={t.key}
                label={t.label}
                net={t.net}
                returned={t.returned}
                balance={t.balance}
                due={t.due}
                extra={t.extra}
                accent={TYPE_ACCENT[t.key]}
              />
            ))}
          </div>
        )}

        <div className="space-y-2.5">
          {employees.map((emp) => {
            const ps = getPageState(emp.employeeId);
            return (
              <EmployeeRow
                key={emp.employeeId}
                emp={emp}
                expanded={expandedIds.has(emp.employeeId)}
                onToggle={() => toggle(emp.employeeId)}
                page={ps.page}
                pageSize={ps.pageSize}
                onPage={(p) => setPage(emp.employeeId, p)}
                onPageSize={(sz) => setPageSize(emp.employeeId, sz)}
                zoneNames={zoneNames}
              />
            );
          })}
        </div>

        <div className="mt-6 text-center text-[11px] text-slate-500 dark:text-slate-400">
          {data.meta?.totalEmployees ?? employees.length} employees
        </div>
      </div>
    </div>
  );
}
