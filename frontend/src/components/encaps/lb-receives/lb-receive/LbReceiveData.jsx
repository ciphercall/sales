import NameValue from "./NameValue";

const LbReceiveData = ({ data }) => {
  return (
    <div>
      <h1 className="my-4 px-4 text-xl">Lb Receive Details</h1>
      {data.details.map((detail, index) => (
        <div
          className="grid grid-cols-6 border border-gray-300 px-4"
          style={{ fontSize: "smaller" }}
        >
          <NameValue name="Product" value={`${detail.product?.productName}`} />
          <NameValue
            name="Tr Qty"
            value={
              // {detail.trQty}
              `${detail.trQty} Kg (${detail.trPcsQty} Pcs)`
            }
          />
          <NameValue
            name="R Qty"
            value={
              // {detail.rQty}
              `${detail.rQty} Kg (${detail.rPcsQty} Pcs)`
            }
          />
          <NameValue
            name="D Qty"
            value={detail.deviationQty}
            // {`${detail.dBagQty} Bag (${detail.deviationQty} Kg)`}
          />
          <NameValue name="Batch No" value={detail.batchNo} />
          <NameValue name="Note" value={detail.note} />
        </div>
      ))}
    </div>
  );
};

export default LbReceiveData;
