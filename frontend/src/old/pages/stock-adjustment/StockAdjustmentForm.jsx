import React, { useEffect, useState } from 'react';
import Select from '@/old/components/ui/Select.jsx';
import Textinput from '@/old/components/ui/Textinput.jsx';
import Textarea from '@/old/components/ui/Textarea.jsx';
import Button from '@/old/components/ui/Button.jsx';
import dayjs from 'dayjs';
// For alert
import { toast } from 'react-toastify';
import Select2 from 'react-select';
import Alert from '@/old/components/ui/Alert.jsx';
import Checkbox from '@/old/components/ui/Checkbox.jsx';
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline'; // Import the search icon
// Services
import { Link, useNavigate } from 'react-router-dom';
import ProductService from '@/services/ProductService.js';
import CategoryService from '@/services/CategoryService.js';
import StockAdjustmentService from '@/services/StockAdjustmentService.js';
import EmployeeService from '@/services/EmployeeService.js';
import SectorService from '@/services/SectorService.js';
import Icon from '@/old/components/ui/Icon.jsx';
import { IoMdAddCircle } from 'react-icons/io';
import { MdDeleteSweep } from 'react-icons/md';
import { FaTimesCircle } from 'react-icons/fa';
import ChildCategoryService from '@/services/ChildCategoryService.js';
import SubCategoryService from '@/services/SubCategoryService.js';
// Redux
import { handleSidebarCollapsed } from '@/store/layout.js';
import { useDispatch } from 'react-redux';
import { sectorLabel } from "@/services/SectorService.js";
import { getErrorMessage } from "@/lib/errorEnvelope";

// Helper function to generate unique ID
const generateUniqueId = () => {
  return `ADJ-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
};

const StockAdjustmentForm = () => {
  // Supplementary states
  const [employees, setEmployees] = useState([]);
  const [salesPoints, setSalesPoints] = useState([]);
  const [productCategory, setProductCategory] = useState([]);
  const [productCategoryId, setProductCategoryId] = useState('');
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [firstProductStock, setFirstProductStock] = useState('');
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [supLoading, setSupLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});
  const [salesPoint, setSalesPoint] = useState('');
  const [adjustmentType, setAdjustmentType] = useState('');
  const [adjCategory, setAdjCategory] = useState('');
  // const [adjustmentBy, setAdjustmentBy] = useState('');
  const [adjustmentReason, setAdjustmentReason] = useState('');
  // const [adjustmentDate, setAdjustmentDate] = useState('');
  const [adjustmentDate, setAdjustmentDate] = useState(
    dayjs().format('YYYY-MM-DD')
  );
  const [remarks, setRemarks] = useState('');
  const [adjustedBy, setAdjustedBy] = useState('');
  const [productId, setProductId] = useState('');
  const [qty, setQty] = useState(1);
  const [price, setPrice] = useState('');
  const [subTotal, setSubTotal] = useState(0);
  const [tAmountRecover, setTAmountRecover] = useState('');
  const [crBy, setCrBy] = useState('');
  const [appBy, setAppBy] = useState('');
  const [status, setStatus] = useState('');
  const [adjustmentList, setAdjustmentList] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [childCategories, setChildCategories] = useState([]);
  const [subCategoryId, setSubCategoryId] = useState('');
  const [childCategoryId, setChildCategoryId] = useState('');

  console.log('child category id oiy', childCategoryId);

  const [productData, setProductData] = useState([]);
  const [fields, setFields] = useState([
    {
      firstProductId: '',
      firstProductStock: '',
      firstProductAdjustmentType: 0,
      secondProductId: '',
      secondProductStock: '',
      secondProductAdjustmentType: 1,
      adjustStock: '',
      // adjustmentType: "",
      remarks: '',
    },
  ]);
  const [productStockMap, setProductStockMap] = useState({});
  const [selectedFirstProducts, setSelectedFirstProducts] = useState([]);
  const [rawProductData, setRawProductData] = useState([]);

  const navigate = useNavigate();
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  async function getSupplements() {
    try {
      const categoryData = await new CategoryService().getCateList();
      const chiData = await new ChildCategoryService().getAll();
      console.log('Child Categories:', chiData);
      const subData = await new SubCategoryService().getAll();
      console.log('subData Categories:', subData);
      const proData = await new ProductService().getApproveProList();
      const empData = await new EmployeeService().getSalesEmpList();
      const secData = await new SectorService().getSecList();

      const categoryLists = categoryData?.map((cat) => ({
        label: cat?.name,
        value: cat?.id,
      }));

      const optProducts = proData?.map((item, i) => ({
        //label: item?.productName,
        label: item?.shortName,
        value: item?.id || i,
        cateId: item?.category?.id,
      }));

      const emps = empData?.map((emp) => ({
        label: `${emp?.employeeName}`,
        value: emp?.employeeId,
      }));

      const secs = secData?.map((sec) => ({
        //label: `${sec?.name} (${!!Number(sec?.isFarm) ? 'Farm' : 'Not Farm'})`,
        label: `${sectorLabel(sec)} (${!!Number(sec?.isSalesPoint) ? 'SalesPoint' : 'Not SalesPoint'})`,
        value: sec?.id,
      }));

      setSubCategories(
        subData?.map((sub) => ({
          label: sub?.subCategoryName,
          value: sub?.id,
          cateId: sub?.category?.id,
        }))
      );

      setChildCategories(
        chiData?.map((chi) => ({
          label: chi?.childCategoryName,
          value: chi?.id,
          subCateId: chi?.subCategory?.id,
        }))
      );

      setProductCategory(categoryLists);
      setProducts(optProducts);
      setEmployees(emps);
      setSalesPoints(secs);
    } catch (err) {
      console.log(err);
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          'Failed to load supplements!'
      );
    }
  }

  useEffect(() => {
    getSupplements();
    dispatch(handleSidebarCollapsed(true));
    // Detect dark mode based on a CSS class or theme setting
    setIsDarkMode(
      window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches
    );
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);

  const handleSearch = (searchTerm) => {
    const results = products.filter((product) =>
      // product.productName.toLowerCase().includes(searchTerm.toLowerCase())
      product.shortName.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredProducts(results);
  };

  const calculateTotal = (qty, price) => {
    setSubTotal(qty * price);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      setSuccess('');
      setError('');
      setValMsgs({});

      const payload = {
        salesPoint: salesPoint,
        categoryId: productCategoryId.value,
        subCategoryId: subCategoryId,
        childCategoryId: childCategoryId,
        adjustmentType: adjustmentType,
        adjCategory: adjCategory,
        adjustmentDate: adjustmentDate,
        // adjustmentBy: adjustmentBy,
        fields: fields,
      };

      console.log('submit data', payload);

      new StockAdjustmentService().create(payload);

      // Generate a unique adjId for this batch of records
      // const uniqueAdjId = generateUniqueId();

      // Map each field to create individual records
      // const records = fields.map((field) => ({
      //   adjId: uniqueAdjId, // Use the same unique adjId for all records in this batch
      //   sectorId: salesPoint,
      //   productId: field.firstProductId,
      //   date: adjustmentDate,
      //   initialQty: field.initialQty, // Use initial quantity
      //   adjQty: field.adjustStock,
      //   finalQty: field.firstProductStock, // Use final quantity after adjustments
      //   adjType: adjustmentType,
      //   note: field.remarks,
      //   crBy: crBy || "1", // Replace with actual user ID if available
      //   appBy: null,
      //   status: "pending",
      // }));

      // await Promise.all(
      //   records.map((record) => new StockAdjustmentService().create(record))
      // );

      setSuccess('Egg adjustment records created successfully!');
      toast.success('Egg adjustment records created successfully!');
      navigate('/old-egg-inventory/stock-adj-index');
      // Reset form fields and selected products after successful creation
      resetFormFields();
    } catch (err) {
      console.log(err);
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      setValMsgs(err?.response?.data?.errors);
    }
    setLoading(false);
  };

  const resetFormFields = () => {
    setSalesPoint('');
    setAdjustmentType('');
    setAdjCategory('');
    setAdjustmentReason('');
    setAdjustmentDate('');
    setRemarks('');
    // setAdjustedBy('');
    setProductId('');
    setQty('');
    setPrice('');
    setSubTotal('');
    setTAmountRecover('');
    setCrBy('');
    setAppBy('');
    setStatus('');

    // Clear fields and selectedFirstProducts
    setFields([
      {
        firstProductId: '',
        firstProductStock: '',
        firstProductAdjustmentType: 0,
        secondProductId: '',
        secondProductStock: '',
        secondProductAdjustmentType: 1,
        adjustStock: '',
        // adjustmentType: "",
        remarks: '',
      },
    ]);
    setSelectedFirstProducts([]); // Reset selected products for the first dropdown
  };

  const handleFieldChange = async (e, index) => {
    const { name, value } = e.target;
    const updatedFields = [...fields];
    const previousProductId = fields[index].firstProductId;

    updatedFields[index][name] = value;

    console.log('name', name);
    console.log('value', value);

    if ((name === 'firstProductId' || name === 'secondProductId') && value) {
      const productId = value;
      const existingStock = productStockMap[productId];

      if (!existingStock) {
        try {
          // const productService = new ProductService();
          // const productDetails = await productService.getOne(productId);

          const product = rawProductData.find(
            (product) => product.id === productId
          );

          const stock = product.closingBalance;

          setProductStockMap((prevMap) => ({
            ...prevMap,
            [productId]: { originalStock: stock || 0 },
          }));

          // const stock = productDetails.minStock || "0";

          if (name === 'firstProductId') {
            updatedFields[index].firstProductStock = stock;
            updatedFields[index].originalFirstProductStock = stock;

            // Set initialQty if not yet set
            if (!updatedFields[index].initialQty) {
              updatedFields[index].initialQty = stock;
            }
          } else if (name === 'secondProductId') {
            updatedFields[index].secondProductStock = stock;
            updatedFields[index].originalSecondProductStock = stock;

            // Set initialQty if not yet set
            if (!updatedFields[index].initialQty) {
              updatedFields[index].initialQty = stock;
            }
          }
        } catch (error) {
          console.error('Failed to fetch product details', error);
        }
      } else {
        const stock = existingStock.originalStock || '0';
        if (name === 'firstProductId') {
          updatedFields[index].firstProductStock = stock;
          updatedFields[index].originalFirstProductStock = stock;

          if (!updatedFields[index].initialQty) {
            updatedFields[index].initialQty = stock;
          }
        } else if (name === 'secondProductId') {
          updatedFields[index].secondProductStock = stock;
          updatedFields[index].originalSecondProductStock = stock;

          if (!updatedFields[index].initialQty) {
            updatedFields[index].initialQty = stock;
          }
        }
      }

      if (name === 'firstProductId') {
        setSelectedFirstProducts((prevSelected) => {
          const updatedSelected = [...prevSelected];

          if (previousProductId) {
            const previousIndex = updatedSelected.indexOf(previousProductId);
            if (previousIndex > -1) {
              updatedSelected.splice(previousIndex, 1);
            }
          }

          if (value) {
            updatedSelected.push(value);
          }

          return updatedSelected;
        });
      }
    }

    if (name === 'adjustStock' && value) {
      const adjustStockValue = Number(value) || 0;
      const originalFirstStock =
        Number(updatedFields[index].originalFirstProductStock) || 0;
      const originalSecondStock =
        Number(updatedFields[index].originalSecondProductStock) || 0;

      if (originalFirstStock >= adjustStockValue) {
        updatedFields[index].firstProductStock = (
          originalFirstStock - adjustStockValue
        ).toString();
        updatedFields[index].secondProductStock = (
          originalSecondStock + adjustStockValue
        ).toString();

        setProductStockMap((prevMap) => ({
          ...prevMap,
          [updatedFields[index].firstProductId]: {
            originalStock: originalFirstStock - adjustStockValue,
          },
          [updatedFields[index].secondProductId]: {
            originalStock: originalSecondStock + adjustStockValue,
          },
        }));
      } else {
        console.error('Not enough stock in first product to adjust.');
      }
    }

    setFields(updatedFields);
  };

  const addNewField = () => {
    setFields([
      ...fields,
      {
        firstProductId: '',
        firstProductStock: '',
        firstProductAdjustmentType: 0,
        secondProductId: '',
        secondProductStock: '',
        secondProductAdjustmentType: 1,
        // adjustmentType: "",
        remarks: '',
      },
    ]);
  };

  const removeLastField = () => {
    const updatedFields = [...fields];

    if (updatedFields.length > 0) {
      const lastField = updatedFields[updatedFields.length - 1];
      const firstProductId = lastField.firstProductId;
      const secondProductId = lastField.secondProductId;
      const adjustStockValue = Number(lastField.adjustStock);

      if (firstProductId && productStockMap[firstProductId]) {
        setProductStockMap((prevMap) => {
          const updatedFirstProductStock =
            prevMap[firstProductId].originalStock + adjustStockValue;
          return {
            ...prevMap,
            [firstProductId]: {
              originalStock: updatedFirstProductStock,
            },
          };
        });
      }

      if (secondProductId && productStockMap[secondProductId]) {
        setProductStockMap((prevMap) => {
          const updatedSecondProductStock =
            prevMap[secondProductId].originalStock - adjustStockValue;
          return {
            ...prevMap,
            [secondProductId]: {
              originalStock: updatedSecondProductStock,
            },
          };
        });
      }

      if (firstProductId) {
        setSelectedFirstProducts((prevSelected) =>
          prevSelected.filter((productId) => productId !== firstProductId)
        );
      }

      updatedFields.pop();
      setFields(updatedFields);
    }
  };

  const dummyRegister = () => {};

  const handleCategoryChange = (e) => {
    setProductCategoryId(e.target.value);
    setSubCategoryId('');
    setChildCategoryId('');
    // setRows([]);
  };

  const handleSubCategoryChange = (e) => {
    setSubCategoryId(e.target.value);
    setChildCategoryId('');
    // setRows([]);
    // console.log('Subcategory ID:', e.target.value);
  };

  const handleChildCategoryChange = async (selectedOption) => {
    setChildCategoryId(selectedOption);

    // if (!sector) {
    //   setValMsgs((prev) => ({ ...prev, sector: 'Sector is required' }));
    //   return;
    // }

    try {
      const productData = await new ProductService().getProductsByChildCategory(
        selectedOption.value,
        salesPoint
      );

      const productWithStock = await new ProductService().getProductsWithStock(
        parseInt(selectedOption.value),
        salesPoint
      );

      console.log('child category id', childCategoryId);
      console.log('salesPoint ggg', salesPoint);

      console.log('product with stock', productWithStock);

      const productOptions = productWithStock?.data?.map((item) => ({
        //label: `${item.productName} (${item.closingBalance})`,
        label: `${item.shortName} (${item.closingBalance})`,
        value: item?.id,
        stock: item.closingBalance,
      }));

      setRawProductData(productData);
      // setRows(
      //   productData.map((product) => ({
      //     productId: product.id,
      //     productName: product.productName,
      //     qty: '',
      //     closingBalance: product.closingBalance || 0,
      //     lockquantity: product.lockquantity || 0,
      //   }))
      // );
      const data = productData?.map((item, i) => ({
        //label: item?.productName,
        label: item?.shortName,
        value: item?.id || i,
        cateId: 1,
      }));
      setProductData(productOptions);
      // console.log("productDatachild", data);
      // console.log("productData", productData);
    } catch (err) {
      console.log('Error fetching products:', err);
    }
  };

  console.log('filds', fields);
  console.log('product data', rawProductData);

  return (
    <form
      className='text-base text-slate-600 dark:text-slate-300'
      onSubmit={handleCreate}
    >
      <div className='flex justify-end'>
        <Link to='/old-egg-inventory/stock-adj-index'>
          <Button
            text='Back'
            icon='heroicons:arrow-left'
            className='btn-sm bg-primary-500 '
          />
        </Link>
      </div>
      <h5 className=''>Create Stock Adjustment</h5>

      <div className='grid grid-cols-4 gap-2 rounded-lg p-4 shadow-neutral-400 my-4 bg-white dark:bg-[#0F172A] dark:border border-blue-600'>
        <div className='w-full'>
          <label className='form-label mb-0 my-2'>Sales Point</label>
          <Select
            placeholder='Select Point'
            options={salesPoints}
            value={salesPoint}
            onChange={(e) => setSalesPoint(e.target.value)}
            register={dummyRegister}
            className='form-label mb-0'
          />
        </div>
        <div className='w-full'>
          <label className='form-label mb-0 my-2'>Product Category</label>
          <Select
            //label='Product Category'
            placeholder='Product Category'
            options={productCategory}
            value={productCategoryId}
            onChange={handleCategoryChange}
            register={dummyRegister}
          />
        </div>
        <div className='w-full'>
          <label className='form-label mb-0 my-2'>SubCategory</label>
          <Select
            options={subCategories.filter(
              (sub) => sub.cateId === parseInt(productCategoryId)
            )}
            value={subCategoryId}
            onChange={handleSubCategoryChange}
          />
        </div>
        <div className='w-full'>
          <label className='form-label mb-0 my-2'>Child Category</label>
          <Select2
            className='react-select'
            classNamePrefix='select'
            options={childCategories.filter(
              (child) => child.subCateId === parseInt(subCategoryId)
            )}
            value={childCategoryId}
            onChange={handleChildCategoryChange}
          />
        </div>
        <Select
          label='Adjustment Category'
          placeholder='Adjustment Category'
          options={[
            {
              label: ' Due to Broken,Liquid Occured',
              value: ' Due to Broken,Liquid Occured',
            },
            { label: ' Due to Wastage', value: ' Due to Wastage' },
            { label: ' Wrong Sale', value: ' Wrong Sale' },
            {
              label: ' Received in Wrong Grading',
              value: ' Received in Wrong Grading',
            },
            { label: ' Wrong Transfer', value: ' Wrong Transfer' },
            { label: ' Wrong Production', value: ' Wrong Production' },
          ]}
          value={adjCategory}
          onChange={(e) => setAdjCategory(e.target.value)}
          register={dummyRegister}
        />
        <Textinput
          label='Adjustment Date'
          placeholder='Adjustment Date'
          type='date'
          value={adjustmentDate}
          //onChange={(e) => setAdjustmentDate(e.target.value)}
          register={dummyRegister}
          required
        />
        {/* <Select
          label='Adjusted By'
          placeholder='Adjusted By'
          options={employees}
          value={adjustmentBy}
          onChange={(e) => setAdjustmentBy(e.target.value)}
          register={dummyRegister}
        /> */}
      </div>

      <h5 className='text-center mt-9'>Adjust Product Stock</h5>

      {fields.map((field, i) => (
        <div
          key={i}
          className='w-full flex gap-2 rounded-lg p-4 shadow-neutral-400 my-4 bg-white dark:bg-[#0F172A] dark:border border-blue-600'
        >
          <div className='flex-grow'>
            <label className='block text-sm mb-1 font-medium'>
              Product (-)
            </label>
            <Select2
              className='react-select flex-grow'
              classNamePrefix='select'
              label='Product'
              placeholder='Select Product'
              // options={productData?.filter(
              //   (p) => !selectedFirstProducts.includes(p.value)
              // )}
              options={productData?.map((p) => p)}
              isClearable
              name='firstProductId'
              value={
                productData.find((p) => p.value === field.firstProductId) ||
                null
              }
              onChange={(selectedOption) => {
                const event = {
                  target: {
                    name: 'firstProductId',
                    value: selectedOption ? selectedOption.value : '',
                  },
                };
                handleFieldChange(event, i);
              }}
              register={dummyRegister}
            />
          </div>
          <div>
            <Textinput
              label='Stock (-)'
              placeholder='Stock'
              type='number'
              value={field.firstProductStock}
              readonly={true}
              className='min-w-20 max-w-24'
              classLabel='mb-1 text-sm text-gray-600 font-medium'
              name='firstProductStock'
              register={dummyRegister}
            />
          </div>
          <div className='flex-grow'>
            <label className='block text-sm mb-1 font-medium'>
              Product (+)
            </label>
            <Select2
              className='react-select flex-grow'
              classNamePrefix='select'
              label='Product'
              placeholder='Select Product'
              options={productData?.filter(
                (p) => p.value !== field.firstProductId
              )}
              isClearable
              name='secondProductId'
              value={
                productData.find((p) => p.value === field.secondProductId) ||
                null
              }
              onChange={(selectedOption) => {
                const event = {
                  target: {
                    name: 'secondProductId',
                    value: selectedOption ? selectedOption.value : '',
                  },
                };
                handleFieldChange(event, i);
              }}
              register={dummyRegister}
            />
          </div>
          <div>
            <Textinput
              label='Stock (+)'
              placeholder='Stock'
              type='number'
              value={field.secondProductStock}
              readonly={true}
              className='min-w-20 max-w-24'
              classLabel='mb-1 text-sm text-gray-600 font-medium'
              name='secondProductStock'
              register={dummyRegister}
            />
          </div>
          <Textinput
            label='Adjust Stock'
            placeholder='Adjust Stock'
            type='number'
            value={field.adjustStock}
            name='adjustStock'
            className='max-w-28'
            classLabel='mb-1 text-sm text-gray-600 font-medium'
            onChange={(e) => handleFieldChange(e, i)}
            register={dummyRegister}
          />
          {/* <div className="flex-grow">
            <Select
              label="Adjusted For"
              placeholder="Adjusted For"
              options={[
                { label: "Broken", value: "Broken" },
                { label: "Wastage", value: "Wastage" },
              ]}
              register={dummyRegister}
              className="flex-grow"
              value={field.adjustmentType}
              classLabel="mb-1 text-sm text-gray-600 font-medium"
              onChange={(e) => handleFieldChange(e, i)}
              name="adjustmentType"
            />
          </div> */}
          <div className='flex flex-col gap-1'>
            <label htmlFor='' className='text-sm'>
              Remarks
            </label>
            {/* <Textarea
              placeholder='Remarks'
              value={field.remarks}
              onChange={(e) => handleFieldChange(e, i)}
              name='remarks'
              className='border focus:outline-gray-400 rounded p-2 bg-transparent'
              register={dummyRegister}
            /> */}
            <textarea
              placeholder='Remarks'
              value={field.remarks}
              onChange={(e) => handleFieldChange(e, i)}
              name='remarks'
              id=''
              className='border focus:outline-gray-400 rounded p-2 bg-transparent'
              {...dummyRegister}
            ></textarea>
          </div>
        </div>
      ))}

      {success && <Alert label={success} className='alert-success my-2' />}
      {error && <Alert label={error} className='alert-danger my-2' />}

      <div className='flex justify-between'>
        <div className='flex items-center gap-2'>
          <Button
            className=' !bg-green-600 text-white py-2 px-3'
            type='button'
            isLoading={loading}
            onClick={addNewField}
          >
            Add New Field
          </Button>
          <Button
            className=' !bg-red-600 text-white py-2 px-3'
            type='button'
            isLoading={loading}
            onClick={removeLastField}
          >
            Remove Field
          </Button>
        </div>
        <Button className=' btn-primary' type='submit' isLoading={loading}>
          Create
        </Button>
      </div>
    </form>
  );
};

export default StockAdjustmentForm;
