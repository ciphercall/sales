import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "simplebar-react/dist/simplebar.min.css";
import "flatpickr/dist/themes/light.css";
import "../src/assets/scss/app.scss";
import { BrowserRouter } from "react-router-dom";
import "react-toastify/dist/ReactToastify.css";
import { Provider } from "react-redux";
import store from "./store";
import "react-toastify/dist/ReactToastify.css";
import "./styles/global.css";
import { PrimeReactProvider } from "primereact/api";
// import "primereact/resources/primereact.css";
// import "primereact/resources/primereact.min.css";
// import "primereact/resources/themes/lara-light-indigo/theme.css";
// // import "primereact/resources/primeicons/primeicons.css"; // PrimeIcons

// import "primereact/resources/themes/saga-blue/theme.css"; // Light Theme
// import "primereact/resources/themes/arya-blue/theme.css"; // Dark Theme
// import "primeicons/primeicons.css"; // Icons

// import "primereact/resources/primereact.min.css"; // Core CSS
// import "primeicons/primeicons.css"; // Prime Icons
// import "primereact/resources/themes/saga-blue/theme.css"; // Light theme
// import "primereact/resources/themes/arya-blue/theme.css"; // Dark theme

// import "primereact/resources/themes/lara-light-cyan/theme.css";
import "primereact/resources/primereact.min.css";
import "primeicons/primeicons.css"; // Icons
import ErrorBoundary from "@/components/common/ErrorBoundary";
import { installGlobalErrorHandlers } from "@/lib/errorEnvelope";
import { notifyError } from "@/lib/toast";

installGlobalErrorHandlers((message) => notifyError(message, { id: "global-error" }));

ReactDOM.createRoot(document.getElementById("root")).render(
  <>
    <BrowserRouter>
      <PrimeReactProvider>
        <Provider store={store}>
          <ErrorBoundary>
            <App />
          </ErrorBoundary>
        </Provider>
      </PrimeReactProvider>
    </BrowserRouter>
  </>,
);
