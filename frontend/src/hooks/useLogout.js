// src/hooks/useLogout.js

import { useDispatch } from "react-redux";
import { logOut } from "@/store/api/auth/authSlice";

const useLogout = () => {
  const dispatch = useDispatch();

  const logoutHandler = () => {
    // Clear user data from local storage
    localStorage.removeItem("user");

    // Dispatch Redux logout action
    dispatch(logOut());
  };

  return logoutHandler;
};

export default useLogout;
