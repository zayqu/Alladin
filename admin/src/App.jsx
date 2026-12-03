import React from "react";
import Spinner from "./components/Spinner.jsx";
import ConfirmDialog from "./components/ConfirmDialog.jsx";
import Router from "./router/index.jsx";

const App = () => {
  return (
    <>
      <Spinner />
      <ConfirmDialog />
      <Router />
    </>
  );
};

export default App;
