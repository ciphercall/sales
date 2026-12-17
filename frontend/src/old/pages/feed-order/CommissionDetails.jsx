import NameValue from '@/old/components/ui/NameValue.jsx';
import React from 'react';
// import NameValue from "./NameValue";

const DealerCommissionDetails = ({ data }) => {
  //   const commissionProducts = data?.products || [];

  console.log('commission hola', data);
  //console.log('All', commissionProducts);

  return (
    <div className='relative flex flex-col gap-2 max-h-[70vh] w-[50vw] overflow-y-auto'>
      {data.length > 0 ? (
        data.map((detail, index) => (
          <div
            key={index}
            className='flex gap-1 border border-gray-300'
            style={{ fontSize: 'smaller' }}
          >
            <div className='flex-1 border-r p-4 flex flex-col gap-2'>
              {/* <p className='border-b pb-1 text-start font-medium'> */}
              <p className='border-b pb-1 text-start  font-bold'>
                Product Details: {detail.productName}
              </p>
              {/* <h6 className='text-start text-base font-semibold border-b pb-1'>
                Product Details: {detail.productName}
              </h6> */}
              {/* <div className='flex items-center gap-2'>
                <p className='font-medium w-40'>Name: </p>
                <p className='font-medium text-emerald-400'>
                  {detail.productName}
                </p>
              </div> */}
              <div className='flex items-center gap-2'>
                <p className='font-medium w-40'>G.Comm: </p>
                <p className='font-medium text-emerald-400'>
                  {/* {detail.generalCommissionPercentagePerBag} */}
                  {detail.generalCommissionPercentagePerBagA}
                </p>
              </div>
              <div className='flex items-center gap-2'>
                <p className='font-medium w-40'>cash Inc: </p>
                <p className='font-medium text-emerald-400'>
                  {detail.cashIncentivePerBag}
                </p>
              </div>
              <div className='flex items-center gap-2'>
                <p className='font-medium w-40'>M Inc: </p>
                <p className='font-medium text-emerald-400'>
                  {detail.monthlyTargetPerBagCashAmount}
                </p>
              </div>
              <div className='flex items-center gap-2'>
                <p className='font-medium w-40'>Y Inc: </p>
                <p className='font-medium text-emerald-400'>
                  {detail.yearlyTargetPerBagCashAmount}
                </p>
              </div>
              <div className='flex items-center gap-2'>
                <p className='font-medium w-40'>Sp Dis: </p>
                <p className='font-medium text-emerald-400'>
                  {detail.specialTargetPerBagCashAmount}
                </p>
              </div>
              <div className='flex items-center gap-2'>
                <p className='font-medium w-40'>Transport: </p>
                <p className='font-medium text-emerald-400'>
                  {detail.perBagTransportDiscountAmount}
                </p>
              </div>
              <div className='border-b flex items-center gap-2 pb-2'>
                <p className='font-medium w-40'>I CashBack(+) </p>
                <p className='font-medium text-emerald-400'>
                  {detail.incentiveCashBack}
                </p>
              </div>
              <div className='flex items-center gap-2'>
                <p className='font-medium w-40'>Total Price: </p>
                <p className='font-medium text-emerald-400'>
                  {detail.basePrice}
                </p>
              </div>
            </div>
            <div className='flex-1 flex gap-4 p-4'>
              <div className='flex-1 flex flex-col gap-2'>
                <p className='border-b pb-1 text-center font-bold'>
                  Target(
                  {Number(detail.monthlyTargetQuantity) +
                    Number(detail.yearlyTargetQuantity) +
                    Number(detail.specialTargetQuantity) +
                    Number(detail.incentiveCashBack) +
                    Number(detail.specialTargetQuantity)}
                  )
                </p>
                <div className='flex items-center gap-2'>
                  <p className='font-medium w-40'>MTargetQty: </p>
                  <p className='font-medium text-emerald-400'>
                    {detail.monthlyTargetQuantity}
                  </p>
                </div>
                <div className='flex items-center gap-2'>
                  <p className='font-medium w-40'>YTargetQty: </p>
                  <p className='font-medium text-emerald-400'>
                    {detail.yearlyTargetQuantity}
                  </p>
                </div>
                <div className='flex items-center gap-2'>
                  <p className='font-medium w-40'>SpTargetQty: </p>
                  <p className='font-medium text-emerald-400'>
                    {detail.specialTargetQuantity}
                  </p>
                </div>
              </div>
              <div className='flex-1 flex-col gap-2'>
                <p className='border-b pb-1 text-center font-medium'>
                  Achieve(10)
                </p>
                <div className='flex flex-col gap-2 translate-y-2 items-center'>
                  <p>0</p>
                  <p>1</p>
                  <p>2</p>
                </div>
              </div>
            </div>
          </div>
        ))
      ) : (
        <div>No commission products available.</div>
      )}
    </div>
  );
};

export default DealerCommissionDetails;
