import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import Card from "@/components/ui/Card";
import BasicArea from "../chart/appex-chart/BasicArea";
import Button from "../../components/ui/Button";
import defaultVector from "../../assets/images/avatar/no-image.svg";
import dayjs from "dayjs";

// import images
import ProfileImage from "@/assets/images/users/user-1.jpg";
import ProductService from "@/services/ProductService";
import CategoryService from "@/services/CategoryService";
import SubCategoryService from "@/services/SubCategoryService";
import ChildCategoryService from "@/services/ChildCategoryService";
import UnitService from "@/services/UnitService";
import CompanyService from "@/services/CompanyService";
import KeyValuePair from "@/components/ui/KeyValuePair";

const ProductImage = ({ imageUrl }) => {
  const handleImageError = (e) => {
    // Set the src to the default vector image URL
    e.target.src = defaultVector;
  };

  return (
    <div className="inline-flex items-center">
      <img
        src={imageUrl}
        className="mx-4 mb-4 h-[50px] w-[50px] rounded-full object-cover"
        alt="Product"
        onError={handleImageError}
      />
    </div>
  );
};

const ProductDetail = () => {
  const params = useParams();
  const { id } = params;

  const [details, setDetails] = useState(null);

  async function getOne(id) {
    try {
      const data = await new ProductService().getOne(id);
      setDetails(data);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    getOne(id);
  }, []);

  return (
    <>
      <div className="my-2 flex justify-end gap-4">
        {/* <Link to={`/_print/product-d-print/${details?.id}`}>
        <Button
          text={'Print Product Details'}
          icon={'heroicons:printer'}
          className='bg-success-600 btn-sm'
          textColor='text-black'
        />
      </Link> */}
        <Link to="/products-index">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500"
          />
        </Link>
      </div>
      <br />
      <div className="rounded-t-md bg-slate-50 px-6 pb-6 pt-6 dark:bg-slate-800">
        <h6 className="mb-4 text-lg font-semibold">Product Details</h6>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-2">
          <div className="col-span-1">
            <ProductImage imageUrl={details?.image} />
            <KeyValuePair value={details?.productName} name="Product Name" />
            <KeyValuePair value={details?.productType} name="Product Type" />
            <KeyValuePair value={details?.qrCode} name="Qr Code" />
            <KeyValuePair value={details?.company?.nameEn} name={"Company"} />
            <KeyValuePair value={details?.category?.name} name={"Category"} />
            <KeyValuePair
              value={details?.subCategory?.subCategoryName}
              name={"SubCategory"}
            />
            <KeyValuePair
              value={details?.childCategory?.childCategoryName}
              name={"ChildCategory"}
            />
            <KeyValuePair value={details?.unit?.name} name={"Unit"} />
            <KeyValuePair value={details?.sizeOrWeight} name="Size Or Weight" />
          </div>
          <div className="col-span-1">
            <KeyValuePair value={details?.shortName} name="Short Name" />
            <KeyValuePair value={details?.sn} name="sn" />
            <KeyValuePair value={details?.batchNo} name="Batch No" />
            <KeyValuePair value={details?.basePrice} name="Base Price" />
            <KeyValuePair value={details?.productForm} name="Product Form" />
            <KeyValuePair value={details?.warranty} name="Warranty" />
            <KeyValuePair value={details?.minStock} name="MinStock" />
            <KeyValuePair value={details?.description} name="Description" />
            <KeyValuePair value={details?.crBy} name="CrBy" />
            <KeyValuePair value={details?.appBy} name="AppBy" />
            <KeyValuePair value={details?.status} name="Status" />
          </div>
        </div>
      </div>
    </>
  );
};

export default ProductDetail;
