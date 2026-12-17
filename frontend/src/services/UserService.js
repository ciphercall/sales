import ServiceBase from "./ServiceBase";
import EmployeeService from "./EmployeeService";

class UserService extends ServiceBase {
  // async getAll(username, email, employeeId) {
  //   try {
  //     console.log('Fetching user data...');
  //     //const url = `${this.baseURL}/api/v2/user/list`;

  //     const userRes = await this.axios.get(url);
  //     const users = userRes?.data?.users || [];
  //     console.log('User data fetched:', users);

  //     console.log('Fetching employee data...');
  //     // Fetch employee data from EmployeeService
  //     const employeeService = new EmployeeService();
  //     const employeeList = await employeeService.getSalesEmpList();
  //     console.log('Employee data fetched:', employeeList);

  //     // Create a map for quick lookup
  //     const employeeMap = employeeList.reduce((acc, employee) => {
  //       acc[employee.employeeId] = employee.employeeName;
  //       return acc;
  //     }, {});
  //     console.log('Employee map created:', employeeMap);

  //     // Merge the employee name into the users data
  //     const mergedUsers = users.map((user) => ({
  //       ...user,
  //       employeeName: employeeMap[user.employeeId] || 'N/A',
  //     }));
  //     console.log('Merged user data with employee names:', mergedUsers);

  //     return mergedUsers;
  //   } catch (err) {
  //     console.error('Error in getAll method:', err);
  //     throw err;
  //   }
  // }

  //filter
  async getAll(username, email, employeeId) {
    try {
      console.log("Fetching user data...");

      const url = `${this.baseURL}/api/v2/user/list?username=${
        username || ""
      }&email=${email || ""}&employeeId=${employeeId || ""}`;
      const userRes = await this.axios.get(url);
      const users = userRes?.data?.data || [];
      console.log("User data fetched:", users);

      if (users.length === 0) {
        console.warn("No users found.");
        return [];
      }

      console.log("Fetching employee data...");
      const employeeService = new EmployeeService();
      const employeeList = await employeeService.getSalesEmpList();
      console.log("Employee data fetched:", employeeList);

      const employeeMap = employeeList.reduce((acc, employee) => {
        acc[employee.employeeId] = employee.employeeName;
        return acc;
      }, {});
      console.log("Employee map created:", employeeMap);

      // Merge the employee name into the users data
      const mergedUsers = users.map((user) => ({
        ...user,
        employeeName: employeeMap[user.employeeId] || "N/A",
      }));

      console.log("Merged user data with employee names:", mergedUsers);
      return mergedUsers;
    } catch (err) {
      console.error("Error in getAll method:", err);
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/user-single/${id}`;
      const res = await this.axios.get(url);

      console.log(res?.data);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/user/store`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v2/user/update/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/user/delete/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      // throw new Error('API not implemented!');
      const payload = { status };
      const url = `${this.baseURL}/api/v2/users/status/update/${id}`;
      const res = await this.axios.post(url, payload);
      console.log(res);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async options() {
    try {
      const list = await this.getAll();
      const optList = list?.map((item) => ({
        value: item?.id,
        label: item?.name,
      }));
      return optList;
    } catch (err) {
      throw err;
    }
  }
}

export default UserService;
