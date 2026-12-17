import React from "react";
import Card from "./ui/Card";

const LoaderCircle = () => {
  return (
    <Card className="app_height flex flex-col items-center justify-center">
      <div className="h-12 w-12 animate-spin rounded-full border-2 border-solid border-slate-900 border-t-transparent dark:border-slate-200"></div>
    </Card>
  );
};

export default LoaderCircle;
