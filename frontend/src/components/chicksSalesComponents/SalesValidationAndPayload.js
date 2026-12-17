// Validation functions
const validateSalesBooking = (formData) => {
  const errors = {};

  if (!formData.salesPoint) {
    errors.salesPoint = "Sales point is required";
  }

  if (!formData.salesPerson) {
    errors.salesPerson = "Sales person is required";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

const validateCreateOrder = (formData, todayOrderConform) => {
  const errors = {};

  // Required fields validation
  if (!formData.dealerId) {
    errors.dealerId = "Dealer selection is required";
  }

  if (!formData.salesType) {
    errors.salesType = "Sales type is required";
  }

  if (!formData.paymentType) {
    errors.paymentType = "Payment type is required";
  }

  if (!formData.invoiceDate) {
    errors.invoiceDate = "Invoice date is required";
  }

  if (!formData.dueDate) {
    errors.dueDate = "Due date is required";
  } else if (
    formData.invoiceDate &&
    new Date(formData.dueDate) < new Date(formData.invoiceDate)
  ) {
    errors.dueDate = "Due date cannot be before invoice date";
  }

  if (formData.isAuthorized && !formData.priceOwnerId) {
    errors.priceOwnerId =
      "Authorizer must be selected when authorization is enabled";
  }

  if (!formData.zoneId) {
    errors.zoneId = "Zone is required";
  }

  if (todayOrderConform && formData.dealerId) {
    errors.todayConformDelar =
      "This dealer already has a pending order this sector today 🚚";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

const validateProductSales = (addProducts) => {
  const errors = {};

  if (!addProducts || addProducts.length === 0) {
    errors.products = "At least one product is required";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

const validateSalesCheckout = (checkoutData) => {
  const errors = {};

  if (!checkoutData.total || isNaN(checkoutData.total)) {
    errors.total = "Valid total amount is required";
  }

  if (checkoutData.vat && isNaN(checkoutData.vat)) {
    errors.vat = "VAT must be a number";
  }

  if (checkoutData.discount && isNaN(checkoutData.discount)) {
    errors.discount = "Discount must be a number";
  }

  if (checkoutData.fixedDiscount && isNaN(checkoutData.fixedDiscount)) {
    errors.fixedDiscount = "Fixed discount must be a number";
  }

  if (checkoutData.grossTotal && isNaN(checkoutData.grossTotal)) {
    errors.grossTotal = "Gross total must be a number";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

const validateDelivery = (dealerData) => {
  const errors = {};

  // contactAddress,contactEmail, contactName, contactNumber, route
  if (!dealerData.contactAddress) {
    errors.contactAddress = "Contact address is required";
  }

  if (!dealerData.contactName) {
    errors.contactName = "Contact name is required";
  }

  if (!dealerData.contactNumber) {
    errors.contactNumber = "Contact number is required";
  }

  if (!dealerData.route) {
    errors.route = "Route is required";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

// create export for use in other files
export {
  validateDelivery,
  validateSalesBooking,
  validateCreateOrder,
  validateProductSales,
  validateSalesCheckout,
};
