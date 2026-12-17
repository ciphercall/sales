import NameValue from "./NameValue";

const ChicksBookingData = ({ data }) => {
  return (
    <div>
      {data.chicks_bookings.map((detail, index) => (
        <div
          className="grid grid-cols-5 border border-gray-300 px-4"
          style={{ fontSize: "smaller" }}
        >
          <NameValue name="Product" value={`${detail.product?.productName}`} />
          <NameValue name="B Qty" value={detail.bQty} />
          <NameValue name="Mrp" value={detail.mrp} />
          <NameValue name="Sale Price" value={detail.salePrice} />
          <NameValue name="Note" value={detail.note} />
        </div>
      ))}
    </div>
  );
};

export default ChicksBookingData;
