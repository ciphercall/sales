import GenericLetterHead from "@/old/components/ui/print/GenericLetterHead.jsx";
import logo from "@/assets/images/logo/logo.svg";

import React from "react";

const LetterHead = () => {
  return (
    <GenericLetterHead
      logo={logo}
      name="Demo Trading Ltd."
      line1="OFFICE: 123 Business Avenue, Suite 500, Dhaka-1217.
  +880 1700-000001 (Office) +880 1700-000013 (IP)"
      line2="FACTORY: 45 Industrial Estate, Gazipur, Mobile : +880 1700-000002"
    />
  );
};

export default LetterHead;
// import React from "react";
// import data from "../../../assets/images/data/logo.svg";

// const LetterHead = () => {
//   return (
//     <div className="letterhead">
//       {/* Logo Section */}
//       <div className="data-container">
//         <img src={data} alt="Company Logo" className="data" />
//       </div>

//       {/* Company Info */}
//       <div className="company-info">
//         <h2 className="company-name">Demo Trading Ltd.</h2>
//         <p className="company-line">
//           OFFICE: 123 Business Avenue, Suite 500, Dhaka-1217.
//           <br />
//           +880 1700-000001 (Office) | +880 1700-000013 (IP)
//         </p>
//         <p className="company-line">
//           FACTORY: 45 Industrial Estate, Gazipur.
//           <br />
//           Mobile: +880 1700-000002
//         </p>
//       </div>

//       {/* CSS for styling */}
//       <style>
//         {`
//           .letterhead {
//             display: flex;
//             align-items: center;
//             justify-content: space-between;
//             border-bottom: 2px solid black;
//             padding-bottom: 8px;
//             margin-bottom: 10px;
//             text-align: center;
//           }

//           .data-container {
//             flex: 1;
//             text-align: left;
//           }

//           .data {
//             max-width: 100px;
//             height: auto;
//           }

//           .company-info {
//             flex: 3;
//             text-align: center;
//           }

//           .company-name {
//             font-size: 18px;
//             font-weight: bold;
//             margin: 0;
//             color: #333;
//           }

//           .company-line {
//             font-size: 12px;
//             margin: 3px 0;
//             color: #555;
//           }

//           @media print {
//             .letterhead {
//               border-bottom: 1px solid black;
//               text-align: center;
//             }
//             .data {
//               max-width: 70px;
//             }
//             .company-name {
//               font-size: 14px;
//             }
//             .company-line {
//               font-size: 10px;
//             }
//           }
//         `}
//       </style>
//     </div>
//   );
// };

// export default LetterHead;
