import React from 'react';
import NameValue from './NameValue';

const FeedDraftData = ({ data }) => {
  return (
    <div>
      {data.feed_draft_details.map((detail, index) => (
        <div
          key={index}
          className='grid grid-cols-6 px-4 border border-gray-300'
          style={{ fontSize: 'smaller' }}
        >
          <NameValue name='Product' value={`${detail.product?.productName}`} />
          <NameValue name='Trade Price' value={detail.tradePrice} />
          <NameValue name='Sale Price' value={detail.salePrice} />
          <NameValue name='Quantity' value={detail.qty} />
          <NameValue name='Unit' value={`${detail.unit?.name}`} />
          <NameValue name='Unit Batch No' value={detail.unitBatchNo} />
        </div>
      ))}
    </div>
  );
};

export default FeedDraftData;
