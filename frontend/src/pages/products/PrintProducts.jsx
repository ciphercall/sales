import { useState, useEffect } from "react";
import Card from "@/components/ui/Card";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";

// Services
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import ProductService from "@/services/ProductService";

const columns = [
  "ID",
  // 'Product Id',
  "P ID & ShortName",
  "SN",
  "Qr code",
  "Batch No",
  "P Name",
  "P Type",
  "Company",
  "Category",
  "S-Category",
  // "Image",
  "C-Category",
  "Unit",
  "SizeOrWeight",
  "Base Price",
  "P Form",
  "Warranty",
  "MinStock",
  "Description",
  "Status",
];

const PrintProducts = () => {
  // products list
  const [products, setProducts] = useState([]);

  // This gets the params from URL
  const [searchParams] = useSearchParams();

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let filterProductId,
        filterProductName,
        filterCategory,
        filterSubCategory,
        filterChildCategory,
        filterStatus;
      // if sp exists then take the values conditionally
      if (sp) {
        filterProductId = sp.get("filterProductId");
        filterProductName = sp.get("filterProductName");
        filterCategory = sp.get("filterCategory");
        filterSubCategory = sp.get("filterSubCategory");
        filterChildCategory = sp.get("filterChildCategory");
        filterStatus = sp.get("filterStatus");
      }
      const data = await new ProductService().getAll(
        filterProductId,
        filterProductName,
        filterCategory,
        filterSubCategory,
        filterChildCategory,
        filterStatus,
      );
      setProducts(data);
    } catch (err) {
      console.log(err);
    }
  }

  function print() {
    window.print();
  }

  // Runs once, to get data
  useEffect(() => {
    // Call with params from URL
    getAll(searchParams);
  }, []);

  return (
    <div>
      <LetterHead />

      <div className="flex gap-4 print:hidden">
        <Button
          onClick={() => print()}
          text={"Print"}
          icon={"heroicons:printer"}
          className="btn-sm bg-success-600 text-white"
        />
        <Link to="/products-index">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>

      <table className="mt-4 min-w-full table-fixed border-collapse border border-slate-600 dark:border-slate-700">
        <thead>
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white">
          {products.map((pro, i) => (
            <tr key={i}>
              <Td>{pro.id}</Td>
              {/* <Td>{pro.productId}</Td> */}
              <Td>
                {" "}
                <strong>PID:</strong>
                {pro.productId || "N/A"} <br /> <strong>SName:</strong>{" "}
                {pro?.shortName || "N/A"}
              </Td>
              <Td>{pro.sn}</Td>
              <Td>{pro.qrCode}</Td>
              <Td>{pro.batchNo}</Td>
              <Td>{pro.productName}</Td>
              <Td>{pro.productType}</Td>
              <Td>{pro.company?.nameEn}</Td>
              <Td>{pro.category?.name}</Td>
              <Td>{pro.subCategory?.subCategoryName}</Td>
              <Td>{pro.childCategory?.childCategoryName}</Td>
              <Td>{pro.unit?.name}</Td>
              <Td>{pro.sizeOrWeight}</Td>
              {/* <Td>
                <img src={pro.image} />
              </Td> */}
              <Td>{pro.basePrice}</Td>
              <Td>{pro.productForm}</Td>
              <Td>{pro.warranty}</Td>
              <Td>{pro.minStock}</Td>
              <Td>{pro.description}</Td>
              <Td>{pro.status}</Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PrintProducts;
