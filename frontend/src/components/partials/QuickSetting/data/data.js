// data.js
import ReceivePayment from "@/assets/images/quickLogo/ReceivePayment.png";
import OrderCheckOut from "@/assets/images/quickLogo/check-out.png";
import chicks from "@/assets/images/quickLogo/chick.png";
import eggSales from "@/assets/images/quickLogo/eggSales.png";
import chickenFeed from "@/assets/images/quickLogo/chicken.png";

// color
// bg-gradient-to-r from-orange-400 via-pink-500 to-purple-600
// bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-600
// bg-gradient-to-r from-green-400 via-emerald-500 to-teal-600
// bg-gradient-to-r from-sky-400 via-indigo-500 to-violet-600

export const cardData = [
  {
    id: 1,
    title: "Payment",
    logo: ReceivePayment,
    color: "bg-gradient-to-r from-green-400 via-emerald-500 to-teal-600",
  },
  {
    id: 2,
    title: "C.Order",
    logo: chicks,
    color: "bg-gradient-to-r from-orange-400 via-pink-500 to-purple-600",
    http: "/chicks-sale-create",
  },
  {
    id: 3,
    title: "Invoice",
    logo: eggSales,
    color: "bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-600",
  },
  {
    id: 3,
    title: "Request",
    logo: chickenFeed,
    color: "bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-600",
  },
];
