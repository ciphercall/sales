import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '@/old/components/ui/Icon.jsx';
import Card from '@/old/components/ui/Card.jsx';
import BasicArea from '@/old/pages/chart/appex-chart/BasicArea.jsx';
import Button from '@/old/components/ui/Button.jsx';

// import images
import ProfileImage from '@/assets/images/users/user-1.jpg';
import KeyValuePair from '@/old/components/ui/KeyValuePair.jsx';
import LetterHead from '@/old/components/encaps/print/LetterHead.jsx';
import DealerService from '@/services/DealerService.js';
import dayjs from 'dayjs';

export const ProfileInfoCard = ({ icon, name, value }) => {
  return (
    <>
      <li className='flex space-x-3 rtl:space-x-reverse'>
        <div className='flex-none text-2xl text-slate-600 dark:text-slate-300'>
          {icon}
        </div>
        <div className='flex-1'>
          <div className='uppercase text-xs text-slate-500 dark:text-slate-300 mb-1 leading-[12px]'>
            {name?.toUpperCase()}
          </div>
          <a className='text-base text-slate-600 dark:text-slate-50'>{value}</a>
        </div>
      </li>
    </>
  );
};

const PrintDealerDetails = () => {
  const params = useParams();
  const { id } = params;

  function print() {
    window.print();
  }
  const [details, setDetails] = useState(null);

  async function getOne(id) {
    try {
      const data = await new DealerService().getOne(id);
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
      <div>
        <LetterHead />
        <div className='flex print:hidden gap-4'>
          <Button
            onClick={() => print()}
            text={'Print'}
            icon={'heroicons:printer'}
            className='bg-success-600 btn-sm text-white'
          />
          <Link to={`/old-dealer-info/dealer-details/${details?.id}`}>
            <Button
              text='Back'
              icon='heroicons:arrow-left'
              className='btn-sm bg-primary-500 text-white'
            />
          </Link>
        </div>
        <br />
        <div>
          <div className='space-y-5 profile-page'>
            <div className='profiel-wrap px-[35px] pb-10 md:pt-[84px] pt-10 rounded-lg bg-white dark:bg-slate-800 lg:flex lg:space-y-0 space-y-6 justify-between items-end relative z-[1]'>
              <div className='bg-slate-900 dark:bg-slate-700 absolute left-0 top-0 md:h-1/3 h-[150px] w-full z-[-1] rounded-t-lg'></div>
              <div className='profile-box flex-none md:text-start text-center'>
                <div className='md:flex items-end md:space-x-6 rtl:space-x-reverse'>
                  <div className='flex-1'>
                    <div className='text-base  text-slate-900 dark:text-slate-300 font-medium'>
                      Trade License No: {details?.tradeLicenseNo}
                    </div>
                  </div>
                </div>
              </div>
              <div className='profile-info-500 md:flex md:text-start text-center flex-1 max-w-[516px] md:space-y-0 space-y-4'>
                <div className='flex-1'>
                  <div className='text-base text-slate-900 dark:text-slate-300 font-medium '>
                    {details?.dealerCode}
                  </div>
                  <div className='text-sm text-slate-600 font-light dark:text-slate-300'>
                    Dealer Code
                  </div>
                </div>
                <div className='flex-1'>
                  <div className='text-base text-slate-900 dark:text-slate-300 font-medium '>
                    {details?.contactPerson}
                  </div>
                  <div className='text-sm text-slate-600 font-light dark:text-slate-300'>
                    Contact Person
                  </div>
                </div>
                <div className='flex-1'>
                  <div className='text-base text-slate-900 dark:text-slate-300 font-medium '>
                    {details?.phone}
                  </div>
                  <div className='text-sm text-slate-600 font-light dark:text-slate-300'>
                    Mobile
                  </div>
                </div>
                <div className='flex-1'>
                  <div className='text-base text-slate-900 dark:text-slate-300 font-medium '>
                    {details?.email}
                  </div>
                  <div className='text-sm text-slate-600 font-light dark:text-slate-300'>
                    Email
                  </div>
                </div>
              </div>
            </div>

            <div className='grid grid-cols-12 gap-2'>
              <div className='lg:col-span-4 col-span-12'>
                <Card title='Dealer Info'>
                  <ul className='list space-y-8'>
                    {/* <ProfileInfoCard
                      icon={<Icon icon='heroicons:code-bracket-square' />}
                      name='Dealer code'
                      value={details?.dealerCode}
                    /> */}
                    <ProfileInfoCard
                      icon={<Icon icon='heroicons:check-badge' />}
                      name='Is Due Able'
                      value={details?.isDueable ? 'DueAble' : 'Not DueAble'}
                    />
                    <ProfileInfoCard
                      icon={
                        <Icon icon='heroicons:ellipsis-horizontal-circle' />
                      }
                      name='Due Limit'
                      value={details?.dueLimit}
                    />
                    <ProfileInfoCard
                      icon={<Icon icon='heroicons:bolt' />}
                      name='Zone'
                      value={details?.zone?.zoneName}
                    />
                    <ProfileInfoCard
                      icon={<Icon icon='heroicons:bolt' />}
                      name='Division'
                      value={details?.division?.name}
                    />
                    <ProfileInfoCard
                      icon={<Icon icon='heroicons:bolt' />}
                      name='District'
                      value={details?.district?.name}
                    />
                    <ProfileInfoCard
                      icon={<Icon icon='heroicons:bolt' />}
                      name='Upazila'
                      value={details?.upazila?.name}
                    />
                    <ProfileInfoCard
                      icon={<Icon icon='heroicons:user-circle' />}
                      name='Reference By'
                      value={details?.referenceBy}
                    />
                    <ProfileInfoCard
                      icon={<Icon icon='heroicons:user-circle' />}
                      name='Created By'
                      value={details?.crBy}
                    />
                    <ProfileInfoCard
                      icon={<Icon icon='heroicons:user-circle' />}
                      name='Approved By'
                      value={details?.appBy}
                    />
                    <ProfileInfoCard
                      icon={<Icon icon='heroicons:information-circle' />}
                      name='Status'
                      value={details?.status}
                    />
                  </ul>
                </Card>
              </div>
              <div className='lg:col-span-8 col-span-12'>
                <Card className='text-left'>
                  <div className='flex-1'>
                    <div className='text-sm text-slate-600 font-light dark:text-slate-300'>
                      Trade Name:
                      <div className='text-base text-slate-900 dark:text-slate-300 font-medium mb-1'>
                        {details?.tradeName}
                      </div>
                      <div className='text-base text-slate-900 dark:text-slate-300 font-medium mb-1'>
                        {details?.tradeNameBn}
                      </div>
                    </div>
                  </div>
                </Card>
                <Card className='text-left'>
                  <div className='flex-1'>
                    <div className='text-sm text-slate-600 font-light dark:text-slate-300'>
                      Address:
                      <div className='text-base text-slate-900 dark:text-slate-300 font-medium mb-1'>
                        {details?.address}
                      </div>
                      <div className='text-base text-slate-900 dark:text-slate-300 font-medium mb-1'>
                        {details?.addressBn}
                      </div>
                    </div>
                  </div>
                </Card>
                {/* <Card className='text-left'>
                  <div className='flex-1'>
                    <div className='text-sm text-slate-600 font-light dark:text-slate-300'>
                      Contact Person:
                      <div className='text-base text-slate-900 dark:text-slate-300 font-medium mb-1'>
                        {details?.contactPerson}
                      </div>
                    </div>
                  </div>
                </Card> */}
                <Card className='text-left'>
                  <div className='flex-1'>
                    <div className='text-sm text-slate-600 font-light dark:text-slate-300'>
                      Shipping Address:
                      <div className='text-base text-slate-900 dark:text-slate-300 font-medium mb-1'>
                        {details?.shippingAddress}
                      </div>
                    </div>
                  </div>
                </Card>
                <Card className='text-left'>
                  <div className='flex-1'>
                    <div className='text-sm text-slate-600 font-light dark:text-slate-300'>
                      Guarantor:
                      <div className='text-base text-slate-900 dark:text-slate-300 font-medium mb-1'>
                        {details?.guarantor}
                      </div>
                    </div>
                  </div>
                </Card>
                <Card className='text-left'>
                  <div className='flex-1'>
                    <div className='text-sm text-slate-600 font-light dark:text-slate-300'>
                      Guarantor Person:
                      <div className='text-base text-slate-900 dark:text-slate-300 font-medium mb-1'>
                        {details?.guarantorPerson}
                      </div>
                    </div>
                  </div>
                </Card>
                <Card className='text-left'>
                  <div className='flex-1'>
                    <div className='text-sm text-slate-600 font-light dark:text-slate-300'>
                      guarantor By Check:
                      <div className='text-base text-slate-900 dark:text-slate-300 font-medium mb-1'>
                        {details?.guarantorByCheck?.checkNumber},{' '}
                        {details?.guarantorByCheck?.bankName}
                      </div>
                    </div>
                  </div>
                </Card>
                <Card className='text-left'>
                  <div className='flex-1'>
                    <div className='text-sm text-slate-600 font-light dark:text-slate-300'>
                      Dealer Type:
                      <div className='text-base text-slate-900 dark:text-slate-300 font-medium mb-1'>
                        {details?.dealerType}
                      </div>
                    </div>
                  </div>
                </Card>
                <Card className='text-left'>
                  <div className='flex-1'>
                    <div className='text-sm text-slate-600 font-light dark:text-slate-300'>
                      Dealer Group:
                      <div className='text-base text-slate-900 dark:text-slate-300 font-medium mb-1'>
                        {details?.dealerGroup}
                      </div>
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default PrintDealerDetails;
