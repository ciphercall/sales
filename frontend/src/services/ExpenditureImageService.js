import TrImageService from "./TrImageService";

const trImageService = new TrImageService();

export const EXPENDITURE_IMAGE_TYPE = "Expenditure Voucher";

const asArray = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) {
    return response.data.data;
  }
  return [];
};

export const getExpenditureImage = async (voucherId) => {
  if (!voucherId) return null;

  const response = await trImageService.getByTransaction(
    EXPENDITURE_IMAGE_TYPE,
    voucherId,
  );

  const images = asArray(response);

  return [...images].sort((a, b) => Number(b.id) - Number(a.id))[0] || null;
};

export const getExpenditureImagesByIds = async (ids) => {
  if (!Array.isArray(ids) || ids.length === 0) {
    return {};
  }

  const response = await trImageService.getByTransactionIds(
    EXPENDITURE_IMAGE_TYPE,
    ids,
  );

  const images = asArray(response);
  const result = {};

  images.forEach((image) => {
    const id = String(image.trId);

    if (!result[id] || Number(image.id) > Number(result[id].id)) {
      result[id] = image;
    }
  });

  return result;
};

export const saveExpenditureImage = async ({
  voucherId,
  voucherNo,
  voucherDate,
  file,
  existingImage = null,
}) => {
  if (!file) return existingImage;

  const formData = new FormData();

  formData.append("trType", EXPENDITURE_IMAGE_TYPE);
  formData.append("trId", String(voucherId));
  formData.append("trfId", voucherNo);
  formData.append("date", voucherDate);
  formData.append("image", file);

  // Existing image থাকলে replace হবে।
  const currentImage = existingImage || (await getExpenditureImage(voucherId));

  if (currentImage?.id) {
    const response = await trImageService.update(currentImage.id, formData);

    if (response?.success === false) {
      throw new Error(response.message || "Image update failed.");
    }

    return response?.data || null;
  }

  // Existing image না থাকলে create হবে।
  const response = await trImageService.store(formData);

  if (response?.success === false) {
    throw new Error(response.message || "Image upload failed.");
  }

  return response?.data || null;
};
