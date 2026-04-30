import { toast } from "react-toastify";

export const handleApiError = (e: any, defaultMessage: string = "Terjadi kesalahan pada server") => {
  console.error("API Error:", e);

  const errorData = e.response?.data;
  
  if (typeof errorData === "object" && errorData !== null && Object.keys(errorData).length > 0) {
    Object.entries(errorData).forEach(([key, value]) => {
      const prefix = key !== "detail" && key !== "non_field_errors" && key !== "message" 
        ? `${key}: ` 
        : "";
        
      if (Array.isArray(value)) {
        value.forEach((msg) => toast.error(`${prefix}${msg}`));
      } else if (typeof value === "string") {
        toast.error(`${prefix}${value}`);
      } else {
        toast.error(defaultMessage);
      }
    });
  } else {
    toast.error(defaultMessage);
  }
};
