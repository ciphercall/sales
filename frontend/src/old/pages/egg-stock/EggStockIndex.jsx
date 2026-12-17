// General imports
import React, { useState, useMemo, useEffect } from 'react';
import Card from '@/old/components/ui/Card.jsx';
import ReactSelect from 'react-select';
import Flatpickr from 'react-flatpickr';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { useDispatch, useSelector } from 'react-redux';
import Button from '@/old/components/ui/Button.jsx';
import dayjs from 'dayjs';
import EggStockService from '@/services/EggStockService.js';
import SectorService from '@/services/SectorService.js';
import { sectorLabel, toSectorCode } from '@/services/SectorService.js';
import ProductService from '@/services/ProductService.js';
import ChildCategoryService from '@/services/ChildCategoryService.js';
import { handleSidebarCollapsed } from '@/store/layout.js';
import Renderer from '@/old/components/ui/authorization/Renderer.jsx';
import permissions from '@/old/constant/permissions.js';
import QSURL from '@/services/QSURL.js';
import { Link } from 'react-router-dom';
import { FiRotateCw } from 'react-icons/fi';

const EggStockIndex = () => {
  const { width } = useSelector((state) => state.layout);
  const dispatch = useDispatch();

  // egg stock list
  const [eggstocks, setEggStocks] = useState([]);
  const [lastClosingBalances, setLastClosingBalances] = useState([]);
  const [getLoading, setGetLoading] = useState(false);

  // Supplementary form states
  const [sectors, setSectors] = useState([]);
  const [products, setProducts] = useState([]);
  const [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState('');

  async function getAll(
    filterSector,
    filterChildCategory,
    filterProduct,
    start,
    end
  ) {
    setGetLoading(true);
    try {
      start = start ? dayjs(start).format('YYYY-MM-DD') : '';
      end = dayjs(end).format('YYYY-MM-DD');
      const data = await new EggStockService().getAll(
        filterSector,
        filterChildCategory,
        filterProduct,
        start,
        end
      );

      const today = dayjs().format('YYYY-MM-DD');
      const yesterday = dayjs().subtract(1, 'day').format('YYYY-MM-DD');

      const eggStocksWithOpening = data.map((stock) => {
        const isToday = dayjs(stock.trDate).isSame(today, 'day');
        const lastClosing = data.find((s) =>
          dayjs(s.trDate).isSame(yesterday, 'day')
        )?.closing;

        return {
          ...stock,
          opening: isToday ? lastClosing : stock.closing,
        };
      });

      setEggStocks(eggStocksWithOpening);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  async function getSupplements() {
    try {
      const secData = await new SectorService().getSecList();
      const proData = await new ProductService().getChildCateProApproveList();
      const chiData = await new ChildCategoryService().getChildCateList();

      const secs = secData?.map((sec) => ({
        label: `${sectorLabel(sec)} (${!!Number(sec?.isSalesPoint) ? 'SalesPoint' : 'Not SalesPoint'})`,
        value: sec?.id,
      }));

      const pros = proData?.map((pro) => ({
        label: pro?.productName,
        value: pro?.id,
        childCateId: pro?.childCategoryId,
        childCateName: pro?.childCategoryName,
      }));

      const chis = chiData?.map((chi) => ({
        label: `${chi?.childCategoryName}-(${chi?.subCategoryName})`,
        value: chi?.id,
      }));

      setSectors(secs);
      setProducts(pros);
      setChildCategories(chis);
    } catch (err) {
      console.log(err);
    }
  }

  const calculateLastClosingBalances = (data) => {
    const grouped = {};

    data.forEach((row) => {
      const sector = row.sectorName;
      const product = row.productName;
      const trDate = dayjs(row.trDate);

      if (!grouped[sector]) {
        grouped[sector] = {};
      }

      if (
        !grouped[sector][product] ||
        trDate.isAfter(dayjs(grouped[sector][product].trDate))
      ) {
        grouped[sector][product] = row;
      }
    });

    return Object.entries(grouped).flatMap(([sector, products]) =>
      Object.entries(products).map(([product, row]) => ({
        sector,
        product,
        lastClosingBalance: row.closingBalance,
      }))
    );
  };

  useEffect(() => {
    getAll();
    getSupplements();
    dispatch(handleSidebarCollapsed(true));
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);

  useEffect(() => {
    const latestClosingBalances = calculateLastClosingBalances(eggstocks);
    setLastClosingBalances(latestClosingBalances);
  }, [eggstocks]);

  const data = useMemo(
    () =>
      eggstocks?.map((egs) => ({
        ...egs,
        product: `${egs?.product?.productName}`,
        sector: sectorLabel(egs?.sector),

        sectorCode: toSectorCode(egs?.sector),
      })),
    [eggstocks]
  );

  // Filtering states
  const [filterSector, setFilterSectorId] = useState(null);
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs());

  const filteredProducts = useMemo(() => {
    const filtered = products.filter(
      (pro) =>
        pro.childCateId === (filterChildCategory?.value || childCategoryId)
    );
    //console.log('Filtered Products:', filtered);
    return filtered;
  }, [products, filterChildCategory, childCategoryId]);

  // Group the latest closing balances by sector
  const groupedBySector = useMemo(() => {
    const groups = {};
    lastClosingBalances.forEach((item) => {
      if (!groups[item.sector]) {
        groups[item.sector] = [];
      }
      groups[item.sector].push(item);
    });
    return groups;
  }, [lastClosingBalances]);

  // Define separate background and font colors for the tables
  const tableStyles = {
    backgroundColor: '#f0f8ff', // Light blue background (change as needed)
    color: '#333333', // Dark font color (change as needed)
  };

  // Total Latest closingBalance
  const sectorWiseTotalClosingBalance = useMemo(() => {
    const totals = {};
    lastClosingBalances.forEach((item) => {
      if (!totals[item.sector]) {
        totals[item.sector] = 0;
      }
      totals[item.sector] += parseFloat(item.lastClosingBalance) || 0;
    });
    return totals;
  }, [lastClosingBalances]);

  const handleResetFilters = () => {
    // Clear all filter states
    setFilterSectorId(null);
    setFilterChildCategoryId(null);
    setFilterProductId(null);
    setStart(null);
    setEnd(dayjs());

    // Reset pagination and fetch all data
    setPagination({
      first: 0,
      rows: 50,
      page: 0,
      totalRecords: 0,
    });

    // Reload all data unfiltered
    // getAll('', '', '', '', '', '', '', '', dayjs(), 1, 50);
  };
  return (
    <div>
      <h4>Search Egg Stocks</h4>
      <div className='running-filter-border grid grid-cols-1 md:grid-cols-5 gap-2 rounded-xl p-4 shadow-neutral-400 my-4 border-[1px] border-primary-500'>
        <div className='z-10'>
          <label className='form-label'>Sector</label>
          <ReactSelect
            className='react-select'
            classNamePrefix='select'
            options={sectors}
            value={filterSector}
            onChange={setFilterSectorId}
          />
        </div>
        <div className='z-10'>
          <label className='form-label'> Child Category</label>
          <ReactSelect
            className='react-select'
            classNamePrefix='select'
            options={childCategories}
            value={filterChildCategory}
            onChange={(selected) => {
              //console.log('Selected ChildCategoryID:', selected?.value);
              setFilterChildCategoryId(selected);
              setChildCategoryId(selected?.value || '');
              setFilterProductId(null); // Reset Product selection
            }}
          />
        </div>
        <div className='z-10'>
          <label className='form-label'>Product</label>
          <ReactSelect
            className='react-select'
            classNamePrefix='select'
            options={filteredProducts}
            value={filterProduct}
            onChange={setFilterProductId}
          />
        </div>
        <div>
          <label className='form-label'>Start Date</label>
          <Flatpickr
            value={start}
            className='form-control py-2'
            onChange={(date) => setStart(date)}
          />
        </div>
        <div>
          <label className='form-label'>End Date</label>
          <Flatpickr
            value={end}
            className='form-control py-2'
            onChange={(date) => setEnd(date)}
          />
        </div>
        <div className='flex flex-wrap gap-2 items-end mt-2'>
          <Button
            className='btn-sm flex items-center justify-center gap-2 text-white bg-gradient-to-br from-purple-600 to-blue-500 hover:bg-gradient-to-bl focus:ring-4 focus:outline-none focus:ring-blue-300 dark:focus:ring-blue-800 font-medium rounded-lg text-sm px-5 py-2 transition-all duration-150'
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() =>
              getAll(
                filterSector?.value,
                filterChildCategory?.value,
                filterProduct?.value,
                start,
                end
              )
            }
          >
            Search
          </Button>
          {/* Reset Button */}
          <Button
            className='btn-sm flex items-center justify-center gap-2 text-white bg-gradient-to-r from-purple-500 via-purple-600 to-purple-700 hover:bg-gradient-to-br focus:ring-4 focus:outline-none focus:ring-purple-300 dark:focus:ring-purple-800 font-medium rounded-lg text-sm px-5 py-2 transition-all duration-150'
            onClick={handleResetFilters}
          >
            <FiRotateCw className='text-base' />
            Reset
          </Button>
        </div>
      </div>
      <div className='flex justify-end my-2 gap-4'>
        <Renderer permissions={[permissions.eggStock.print]}>
          <Link
            to={new QSURL('/_print/old-egg-inventory/egg-stock-print')
              .append('filterSector', filterSector?.value)
              .append('filterChildCategory', filterChildCategory?.value)
              .append('filterProduct', filterProduct?.value)
              .append('start', start ? dayjs(start).format('YYYY-MM-DD') : '')
              .append('end', end ? dayjs(end).format('YYYY-MM-DD') : '')
              .get()}
          >
            <Button
              text={'Print'}
              icon={'heroicons:printer'}
              className='bg-success-600 btn-sm'
              textColor='text-black'
            />
          </Link>
        </Renderer>
      </div>

      {/* Modified Section: Dynamic Tables by Sector for Latest Closing Balances */}
      <Card>
        <h4 className='text-lg font-bold mb-4'>
          Total Stock (Latest Closing Balance)
        </h4>
        {Object.entries(groupedBySector).map(([sector, group]) => (
          <div key={sector} className='mb-6'>
            <h5 className='text-md font-semibold mb-2'>{sector}</h5>
            <DataTable
              value={group}
              showGridlines
              stripedRows
              size='small'
              paginator
              rows={50}
              rowsPerPageOptions={[50, 100, 150]}
              style={tableStyles}
              className='custom-table text-sm'
            >
              <Column
                field='sector'
                header='Sector'
                className='min-w-28 border border-gray-300'
              />
              <Column
                field='product'
                header='Product'
                className='min-w-48 border border-gray-300'
              />
              <Column
                field='lastClosingBalance'
                header='Closing Balance'
                className='min-w-20 border border-gray-300'
                body={(rowData) => (
                  <span style={{ fontWeight: 'bold' }}>
                    {rowData.lastClosingBalance}
                  </span>
                )}
                footer={
                  <span style={{ fontWeight: 'bold', color: 'green' }}>
                    Total Closing Balance:{' '}
                    {sectorWiseTotalClosingBalance[sector] || 0}
                  </span>
                }
              />
            </DataTable>
          </div>
        ))}
      </Card>

      <Card>
        <h4 className='text-lg font-bold mb-4'>Egg Stocks</h4>
        <DataTable
          value={data}
          showGridlines
          stripedRows
          size='small'
          paginator
          rows={50}
          className={`custom-table text-sm`}
          rowsPerPageOptions={[50, 100, 150]}
        >
          <Column
            field='id'
            header='ID'
            className='min-w-16 border border-gray-300'
          />
          <Column
            field='sectorName'
            header='Sector'
            className='min-w-28 border border-gray-300'
          />
          <Column
            field='productName'
            header='Product'
            className='min-w-48 border border-gray-300'
            body={(rowData) => (
              <span style={{ fontWeight: 'bold' }}>{rowData.productName}</span>
            )}
          />
          <Column
            field='trDate'
            header='Stock Date'
            className='min-w-40 border border-gray-300'
            body={(rowData) => (
              <span style={{ fontWeight: 'bold' }}>
                {dayjs(rowData.trDate).format('MMMM D, YYYY')}
              </span>
            )}
          />
          <Column
            field='opening'
            header='Opening Stock'
            className='min-w-20 border border-gray-300'
            body={(rowData) => (
              <span style={{ fontWeight: 'bold' }}>
                {rowData.openingBalance}
              </span>
            )}
          />
          <Column
            field='closingBalance'
            header='Closing Balance'
            className='min-w-20 border border-gray-300'
            body={(rowData) => (
              <span style={{ fontWeight: 'bold' }}>
                {rowData.closingBalance}
              </span>
            )}
          />
          <Column
            field='lockQty'
            header='Lock Qty'
            className='min-w-20 border border-gray-300'
            body={(rowData) => (
              <span style={{ fontWeight: 'bold' }}>{rowData.lockQty}</span>
            )}
          />
        </DataTable>
      </Card>
    </div>
  );
};

export default EggStockIndex;
