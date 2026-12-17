import ServiceBase from "./ServiceBase";

class ProductService extends ServiceBase {
  async getAll(
    productId = "",
    productName = "",
    categoryId = "",
    subCategoryId = "",
    childCategoryId = "",
    status = "",
  ) {
    try {
      // const url = `${this.baseURL}/api/v2/products`;
      const url = `${this.baseURL}/api/v2/products?productId=${
        productId || ""
      }&productName=${productName || ""}&categoryId=${
        categoryId || ""
      }&subCategoryId=${subCategoryId || ""}&childCategoryId=${
        childCategoryId || ""
      }&status=${status}`;

      const res = await this.axios.get(url);
      // console.log(res);

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/products/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/products`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v2/products/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/products/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v2/pro/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getProList() {
    try {
      const url = `${this.baseURL}/api/v2/get-pro-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getApproveProList(
    productId = "",
    productName = "",
    shortName = "",
    categoryId = "",
    status = "approved",
  ) {
    try {
      const url = `${this.baseURL}/api/v2/products?productId=${
        productId || ""
      }&productName=${productName || ""}&shortName=${
        shortName || ""
      }&categoryId=${categoryId || ""}&status=${status}`;

      const res = await this.axios.get(url);
      //console.log(res);

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getProductsWithStock(id, sector) {
    try {
      const url = `${this.baseURL}/api/v2/pro/c-category/${id}?sectorId=${sector}`;

      const res = await this.axios.get(url);
      //console.log(res);

      return res?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getProCateList() {
    try {
      const url = `${this.baseURL}/api/v2/get-cate-pro-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  // async getProductsByChildCategory(id) {
  //   try {
  //     const url = `${this.baseURL}/api/v2/products/child-category/${id}`;
  //     console.log('Constructed URL:', url);
  //     const res = await this.axios.get(url);
  //     console.log('API Response:', res);
  //     return res?.data?.data || [];
  //   } catch (err) {
  //     throw err;
  //   }
  // }

  async getProductsByChildCategory(childCategoryId, sectorId) {
    try {
      // console.log(
      //   'Received parameters - childCategoryId:',
      //   childCategoryId,
      //   'sectorId:',
      //   sectorId
      // );

      if (!sectorId) {
        throw new Error("sectorId is required");
      }

      const url = `${this.baseURL}/api/v2/products/child-category/${childCategoryId}?sectorId=${sectorId}`;
      console.log("Constructed URL:", url);
      const res = await this.axios.get(url);
      console.log("API Response:", res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getProductById(productId) {
    try {
      const data = await this.getOne(productId);
      // console.log('data', data);

      const unitId = data?.unit?.id;
      const unitName = data?.unit?.name;
      return { unitId, unitName };
    } catch (err) {
      console.error("Error fetching product data:", err);
      return { unitId: "", unitName: "" };
    }
  }

  async getProductDetailsById(productId) {
    try {
      const data = await this.getOne(productId);
      return data;
    } catch (err) {
      console.error("Error fetching product data:", err);
    }
  }

  // filtering childCategory to product eggStock
  async getChildCateProApproveList() {
    try {
      const url = `${this.baseURL}/api/v2/getChildCateProList`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  //Feed sales
  async getFeedProductsWithStock(id, sector) {
    try {
      const url = `${this.baseURL}/api/v2/pro/fc-category/${id}?sectorId=${sector}`;

      const res = await this.axios.get(url);
      //console.log(res);

      return res?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getFeedProductsCateWithStock(id, sector) {
    try {
      const url = `${this.baseURL}/api/v2/pro/f-cate-category/${id}?sectorId=${sector}`;

      const res = await this.axios.get(url);
      //console.log(res);

      return res?.data || [];
    } catch (err) {
      throw err;
    }
  }
  async getFeedProductsByChildCategory(childCategoryId, sectorId) {
    try {
      // console.log(
      //   'Received parameters - childCategoryId:',
      //   childCategoryId,
      //   'sectorId:',
      //   sectorId
      // );

      if (!sectorId) {
        throw new Error("sectorId is required");
      }

      const url = `${this.baseURL}/api/v2/feed-products/child-category/${childCategoryId}?sectorId=${sectorId}`;
      console.log("Constructed URL:", url);
      const res = await this.axios.get(url);
      console.log("API Response:", res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  //
  async getFeedProductsByCategory(categoryId, sectorId) {
    try {
      // console.log(
      //   'Received parameters - childCategoryId:',
      //   childCategoryId,
      //   'sectorId:',
      //   sectorId
      // );

      if (!sectorId) {
        throw new Error("sectorId is required");
      }

      const url = `${this.baseURL}/api/v2/feed-products/category/${categoryId}?sectorId=${sectorId}`;
      console.log("Constructed URL:", url);
      const res = await this.axios.get(url);
      console.log("API Response:", res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  //

  async getApprovedFeedProducts() {
    try {
      const url = `${this.baseURL}/api/v2/approved-feed-products`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getApprovedFzProducts() {
    try {
      const url = `${this.baseURL}/api/v2/approved-fz-products`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getApprovedLbProducts() {
    try {
      const url = `${this.baseURL}/api/v2/approved-lb-products`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getApprovedWsProducts() {
    try {
      const url = `${this.baseURL}/api/v2/approved-ws-products`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getApproveChicksProducts() {
    try {
      const url = `${this.baseURL}/api/v2/approved-chicks-products`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getChicksProductsByChildCategory(childCategoryId, sectorId) {
    try {
      // console.log(
      //   'Received parameters - childCategoryId:',
      //   childCategoryId,
      //   'sectorId:',
      //   sectorId
      // );

      if (!sectorId) {
        throw new Error("sectorId is required");
      }

      const url = `${this.baseURL}/api/v2/chicks-products/child-category/${childCategoryId}?sectorId=${sectorId}`;
      console.log("Constructed URL:", url);
      const res = await this.axios.get(url);
      console.log("API Response:", res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  //Chicks sales
  async getChicksProductsWithStock(id, sector) {
    try {
      const url = `${this.baseURL}/api/v2/pro/chc-category/${id}?sectorId=${sector}`;

      const res = await this.axios.get(url);
      //console.log(res);

      return res?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getApproveChicksAllProducts() {
    try {
      const url = `${this.baseURL}/api/v2/all-chicks-products`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getAvailableChicksStocks(sectorId) {
    try {
      const url = `${this.baseURL}/api/v2/chicks-products-stock?sectorId=${sectorId}`;
      const res = await this.axios.get(url);
      return res?.data || []; // your controller returns array directly, not under `.data`
    } catch (err) {
      throw err;
    }
  }

  //lb bird sales
  async getLbProductsWithStock(id, sector) {
    try {
      const url = `${this.baseURL}/api/v2/pro/lc-category/${id}?sectorId=${sector}`;

      const res = await this.axios.get(url);
      //console.log(res);

      return res?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getLbProductsCateWithStock(id, sector) {
    try {
      const url = `${this.baseURL}/api/v2/pro/lb-cate-category/${id}?sectorId=${sector}`;

      const res = await this.axios.get(url);
      //console.log(res);

      return res?.data || [];
    } catch (err) {
      throw err;
    }
  }

  //
  async getProListEgg() {
    try {
      const url = `${this.baseURL}/api/v2/get-egg-pro-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getServiceProducts(categoryId, subCategoryId, childCategoryId) {
    const url = `${this.baseURL}/api/v2/products/service-products`;

    const res = await this.axios.get(url, {
      params: {
        category_id: categoryId,
        sub_category_id: subCategoryId,
        child_category_id: childCategoryId,
      },
    });

    return res.data?.data || [];
  }

  
// Live Bird Stock Adjustment
// Get products with KG + PCS stock
// Filter by Product Category and Sector

async getLbAdjustmentProducts(categoryId, sectorId) {
  try {
    const url = `${this.baseURL}/api/v2/lb-adjustment-products`;

    const res = await this.axios.get(url, {
      params: {
        categoryId,
        sectorId,
      },
    });

    return res?.data?.data || [];
  } catch (err) {
    throw err;
  }
}
}

export default ProductService;
