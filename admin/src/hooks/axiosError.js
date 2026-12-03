export const useAxiosError = () => {
  const handleAxiosError = (error) => {
    console.warn("API error (frontend-only mode):", error?.message || error);
  };

  return { handleAxiosError };
};
