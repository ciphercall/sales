import React from 'react';
import NameValue from './NameValue';

const SalesReturnData = ({ data }) => {
  return (
    <div>
      {/* <h1 className='text-xl my-4 text-gray-900 dark:text-white'>
        Sales Return Details
      </h1> */}
      {data.sales_return_details.map((detail, index) => (
        <div
          key={index}
          className='grid grid-cols-7 px-4 border border-gray-300'
          style={{ fontSize: 'smaller' }}
        >
          <NameValue name='Product' value={`${detail.product?.productName}`} />
          <NameValue name='Unit' value={`${detail.unit?.name}`} />
          <NameValue name='Trade Price' value={detail.tradePrice} />
          <NameValue name='Sale Price' value={detail.salePrice} />
          <NameValue name='S Quantity' value={detail.qty} />
          <NameValue name='R Quantity' value={detail.rQty} />
          {/* <NameValue name='Discount' value={detail.discount} /> */}
          <NameValue name='Note' value={detail.note} />
        </div>
      ))}
    </div>
  );
};

export default SalesReturnData;
