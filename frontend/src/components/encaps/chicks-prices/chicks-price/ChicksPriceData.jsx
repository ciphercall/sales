import NameValue from "./NameValue";

const ChicksPriceData = ({ data }) => {
  return (
    <div>
      <h1 className="my-4 px-4 text-xl">Chicks Price Details</h1>
      {data.price_details.map((detail, index) => (
        <div
          key={index}
          className="grid grid-cols-5 border border-gray-300 px-4"
          style={{ fontSize: "smaller" }}
        >
          <NameValue name="Product" value={`${detail.product?.productName}`} />
          <NameValue name="Qty" value={detail.qty} />
          <NameValue name="Daily Price Id" value={detail.dailyPriceId} />
          <NameValue name="D Price" value={detail.dPrice} />
          <NameValue name="C Price" value={detail.cPrice} />
        </div>
      ))}
    </div>
  );
};

export default ChicksPriceData;
