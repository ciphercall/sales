import NameValue from "./NameValue";

const LbTransferData = ({ data }) => {
  return (
    <div>
      {/* <h1 className='text-xl my-4 px-4'>Bird Transfer Details</h1> */}
      {data.details.map((detail, index) => (
        <div
          className="grid grid-cols-4 border border-gray-300 px-4"
          style={{ fontSize: "smaller" }}
        >
          <NameValue name="Product" value={`${detail.product?.productName}`} />
          <NameValue
            name="Qty"
            value={`${detail.qty} Kg (${detail.pcsQty} Pcs)`}
          />
          <NameValue name="Transfer For" value={detail.transferFor} />
          <NameValue name="Note" value={detail.note} />
        </div>
      ))}
    </div>
  );
};

export default LbTransferData;
