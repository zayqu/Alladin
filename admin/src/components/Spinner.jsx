import React from "react";
import { useLoadingStore } from "@/stores/loading.js";

const Spinner = () => {
  const loading = useLoadingStore((state) => state.loading);

  if (!loading) return null;

  return (
    <div className="loading-overlay">
      <div className="spinner-container">
        <div className="spinner">
          <div className="spinner__circle" />
          <div className="spinner__circle spinner__circle--inner" />
        </div>
        <p className="loading-text">Best sururu</p>
      </div>
    </div>
  );
};

export default Spinner;
