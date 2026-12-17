import NameValue from "./NameValue";

const ChicksProductionData = ({ data }) => {
  return (
    <div>
      <h1 className="my-4 px-4 text-xl">Chicks Production Details</h1>

      {/*  */}
      {data?.details?.length > 0 ? (
        data.details.map((detail, index) => (
          <div
            className="grid grid-cols-8 border border-gray-300 px-4"
            style={{ fontSize: "smaller" }}
          >
            <NameValue
              name="Product"
              value={`${detail.product?.productName}`}
            />
            <NameValue name="Setting" value={detail.settingId} />
            <NameValue name="Breed" value={detail.breed?.breedName} />
            <NameValue name="Chicks Type" value={detail.chicksType} />
            <NameValue name="Batch No" value={detail.batchNo} />
            <NameValue name="Grade" value={detail.grade} />
            <NameValue name="Approx Qty" value={detail.approxQty} />
            <NameValue name="Final Qty" value={detail.finalQty} />
          </div>
        ))
      ) : (
        <p className="px-4 text-gray-500">No details found.</p>
      )}
    </div>
  );
};

export default ChicksProductionData;
