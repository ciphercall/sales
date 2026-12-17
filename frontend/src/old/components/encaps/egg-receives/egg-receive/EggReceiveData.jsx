import NameValue from './NameValue';

const EggReceiveData = ({ data }) => {
  return (
    <div>
      <h1 className='text-xl my-4 px-4'>Egg Receive Details</h1>
      {data.details.map((detail, index) => (
        <div
          className='grid grid-cols-6 px-4 border border-gray-300'
          style={{ fontSize: 'smaller' }}
        >
          <NameValue name='Product' value={`${detail.product?.productName}`} />
          <NameValue name='Tr Qty' value={detail.trQty} />
          <NameValue name='R Qty' value={detail.rQty} />
          <NameValue name='D Qty' value={detail.deviationQty} />
          <NameValue name='Batch No' value={detail.batchNo} />
          <NameValue name='Note' value={detail.note} />
        </div>
      ))}
    </div>
  );
};

export default EggReceiveData;
